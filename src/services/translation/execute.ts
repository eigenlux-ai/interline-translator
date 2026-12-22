/**
 * @module services/translation/execute
 *
 * The single completed-text translation entry point. Preflight (provider /
 * languages / mode / key) comes from `./preflight`, the cache key + prompt
 * from `cache/cache-key` — both shared with the streaming paths so the three
 * pipelines cannot drift. Dispatch: `google-mt` → free MT fetch; any LLM kind
 * → one ai-sdk completion. BACKGROUND-ONLY (imports ai-sdk + provider factories).
 *
 * Dependencies (model factory, MT fetcher, generate fn, cache) are injectable
 * so the dispatch logic is unit-testable with a stub generate + in-memory
 * cache — no real keys, no network, no IndexedDB.
 */

import { streamText, type LanguageModel } from 'ai';
import type { Config, ProviderConfig, TranslateRequest, TranslateResult } from '@/data/models';
import { makeWatchdog, shortStopError, textDeltas, watchdogError } from '@/services/stream/limiter';
import { sharedAdmission, type AdmissionMeta } from './admission';
import { readBatchReply } from './batch/protocol';
import { computeCacheKey, pageSegmentKey, singleTranslationKey } from './cache/cache-key';
import type { TranslationCache } from './cache/db';
import { notBeforeOf } from './fresh';
import { llmCallOptions, requireApiKey, resolveCallEnv, resolveProvider, type LlmCallOptions } from './preflight';
import type { BuiltPrompt } from './prompts';
import { createLlmModel } from './provider/llm';
import { googleFreeTranslate } from './provider/mt';
import { stripThink } from './reasoning';

export { resolveProvider };

type CompletionOptions = Pick<
  Parameters<typeof streamText>[0],
  'model' | 'system' | 'maxRetries' | 'abortSignal' | keyof LlmCallOptions
> & { prompt: string };

/**
 * One whole completion, read as a stream so that the watchdog can tell a slow
 * model from a wedged endpoint. Without a ceiling the latter would hold a
 * RequestQueue slot forever; a fixed time limit would fail long reasoning.
 * Unlike the stream it reads, this throws on provider errors, abort and timeout.
 */
async function completeText({
  abortSignal,
  ...options
}: CompletionOptions): Promise<{ text: string; finishReason?: string }> {
  let streamError: unknown = null;
  const watchdog = makeWatchdog(abortSignal ?? new AbortController().signal);
  try {
    const result = streamText({
      ...options,
      abortSignal: watchdog.signal,
      onError: ({ error }) => {
        streamError = error;
      },
    });
    // Attached at once: a failed stream rejects this promise too.
    const finishReason = Promise.resolve(result.finishReason).catch(() => undefined);
    let text = '';
    for await (const delta of textDeltas(result.fullStream, watchdog)) text += delta;
    if (streamError) throw streamError;
    abortSignal?.throwIfAborted();
    if (watchdog.timedOut()) throw watchdogError();
    return { text, finishReason: await finishReason };
  } finally {
    watchdog.done();
  }
}

export interface ExecuteDeps {
  /** Resolve an ai-sdk model for an LLM provider + key. Default: createLlmModel. */
  resolveModel?: (provider: ProviderConfig, apiKey: string) => Promise<LanguageModel> | LanguageModel;
  /** Free MT fetcher. Default: googleFreeTranslate. */
  mtFetch?: typeof googleFreeTranslate;
  /** Completion override (for tests). Default: `completeText`. */
  generate?: typeof completeText;
  /** Translation cache. When omitted, caching is skipped entirely. */
  cache?: TranslationCache;
  /** Caller's cancellation, propagated to both LLM and free MT requests. */
  signal?: AbortSignal;
  /** Recheck caller policy after queueing, before contacting a provider. */
  beforeRequest?: () => Promise<void>;
  admission?: Omit<AdmissionMeta, 'providerId'>;
  /** The text is a whole-page segment: prompt and cache key are the page pipeline's, not a selection's. */
  pageSegment?: boolean;
}

export async function executeTranslate(
  req: TranslateRequest,
  config: Config,
  deps: ExecuteDeps = {}
): Promise<TranslateResult> {
  const signal = deps.signal ?? deps.admission?.signal;
  signal?.throwIfAborted();
  const text = req.text.trim();
  if (!text) return { text: '', providerId: req.providerId ?? 'noop' };

  const { provider, target, source, useMt } = resolveCallEnv(config, req);

  // Build the LLM prompt + cache key up front (shared derivation with the
  // streaming/batch paths — see singleTranslationKey). MT uses no prompt but
  // still caches, keyed on empty prompts (its output depends on text+pair only).
  let cacheKey: string | undefined;
  let built: BuiltPrompt & { salt?: string } = { system: '', prompt: '' };
  if (useMt) {
    cacheKey = await computeCacheKey({
      preparedText: text,
      provider,
      source,
      target,
      systemPrompt: '',
      userPrompt: '',
    });
  } else {
    const prepare = deps.pageSegment ? pageSegmentKey : singleTranslationKey;
    ({ key: cacheKey, built } = await prepare(text, provider, source, target, config, req.context));
  }

  if (deps.cache && cacheKey) {
    // Cache read is best-effort: storage issues degrade to cache-miss rather than failure.
    // An empty hit is also treated as a miss — empty strings are never served as valid translations.
    const read = { notBefore: notBeforeOf(req.freshSince) };
    const hit = await (
      deps.cache.getResult
        ? deps.cache.getResult(cacheKey, read)
        : deps.cache.get(cacheKey, read).then((text) => (text === undefined ? undefined : { text }))
    ).catch(() => undefined);
    signal?.throwIfAborted();
    if (hit?.text) return { ...hit, providerId: provider.id, fromCache: true };
  }

  // Translate.
  const result = await sharedAdmission.run(
    { providerId: provider.id, ...deps.admission, signal },
    async (): Promise<TranslateResult> => {
      let result: TranslateResult;
      if (useMt) {
        const mt = deps.mtFetch ?? googleFreeTranslate;
        await deps.beforeRequest?.();
        signal?.throwIfAborted();
        const out = signal ? await mt(text, source, target, undefined, signal) : await mt(text, source, target);
        result = { text: out.text, detectedSource: out.detectedSource, providerId: provider.id };
      } else {
        const apiKey = requireApiKey(provider);
        const resolveModel = deps.resolveModel ?? createLlmModel;
        const generate = deps.generate ?? completeText;
        const model = await resolveModel(provider, apiKey);
        await deps.beforeRequest?.();
        signal?.throwIfAborted();
        const gen = await generate({
          model,
          system: built.system,
          prompt: built.prompt,
          abortSignal: signal,
          maxRetries: 0,
          ...llmCallOptions(provider),
        });
        // A capped or content-filtered completion is a HALF translation. Returning
        // it would render a broken sentence and (below) cache it for 30 days —
        // the streaming paths reject the same finishReason for the same reason.
        const shortStop = shortStopError(gen.finishReason);
        if (shortStop) throw shortStop;
        const reply = stripThink(gen.text);
        result = {
          text: (built.salt ? readBatchReply(reply, built.salt) : reply).trim(),
          providerId: provider.id,
        };
      }

      return result;
    }
  );

  // Store (best-effort; a cache write must never fail the translation).
  signal?.throwIfAborted();
  if (deps.cache && cacheKey && result.text) {
    await deps.cache.set(cacheKey, result.text, result.detectedSource).catch(() => {});
  }
  return result;
}
