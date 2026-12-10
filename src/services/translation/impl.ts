/**
 * @module services/translation/impl
 *
 * BACKGROUND-ONLY implementation of the translation engine. This file (and its
 * transitive deps — providers/queue/cache/prompts, ai-sdk, dexie) must be
 * imported ONLY from `entrypoints/background.ts` via `registerTranslationService()`.
 * Importing it from content/UI would drag ai-sdk into that bundle and break the
 * size red line — the eslint `import/no-restricted-paths` rule forbids it.
 *
 * Every PROXY-path call (popup panel, input translation) funnels through one
 * shared RequestQueue: concurrency cap, in-flight dedup, retry with backoff.
 * The STREAMING paths (selection / whole-page batch) deliberately do not — they need
 * incremental output, and their upstream pressure is bounded by the stream
 * shared actual-call admission + watchdog instead (services/stream/limiter).
 */

import { registerService } from '@webext-core/proxy-service';
import { generateText } from 'ai';
import { onMessage } from '@/core/messaging';
import {
  providerRunNeedsKey,
  type Config,
  type LangCode,
  type ProviderConfig,
  type TranslateRequest,
  type TranslateResult,
} from '@/data/models';
import { getConfig } from '@/services/config/storage';
import { sharedAdmission, type AdmissionMeta } from './admission';
import { stableProviderFingerprint, stableStringify } from './cache/cache-key';
import { dexieCache } from './cache/db';
import { TRANSLATION_SERVICE_KEY, type ProviderValidation, type TranslationService } from './contract';
import { executeTranslate } from './execute';
import { notBeforeOf } from './fresh';
import { llmCallOptions, requireApiKey, resolveProvider } from './preflight';
import { buildSummaryPrompt } from './prompts';
import { createLlmModel } from './provider/llm';
import { googleFreeTranslate } from './provider/mt';
import { RequestQueue } from './queue/request-queue';
import { stripThink } from './reasoning';

/** Shared across every request (page/selection/input) so the API is never blasted. */
const queue = new RequestQueue({ maxConcurrent: 6, maxRetries: 2, baseBackoffMs: 800 });

/**
 * Dedup/ordering key. Must cover every request field that changes the OUTPUT
 * (mirroring the persistent cache key), or two different requests share one
 * in-flight promise: an `mt`-mode and an LLM request for the same text would
 * hand the second caller the wrong engine's result. Provider is RESOLVED so
 * distinct ids that fall back to the same engine still dedup. `context` rides
 * in canonicalized: input translation sends `{ domain, title }`, and the domain
 * selects the per-site PromptStyle, so the same draft typed on two sites must
 * NOT collapse onto one job and inherit the other site's register.
 */
export function jobKey(config: Config, req: TranslateRequest): string {
  const provider = stableProviderFingerprint(resolveProvider(config, req.providerId));
  const target = req.target || config.translate.target;
  const source = req.source ?? config.translate.source;
  const context = stableStringify(req.context ?? {});
  return stableStringify([
    provider,
    source,
    req.mode ?? 'llm',
    target,
    context,
    config.prompt,
    config.glossary,
    req.text,
    // A re-translate must not join an ordinary request's in-flight job (it
    // would get the cached answer it asked to skip), nor one with another cutoff.
    req.freshSince ?? null,
  ]);
}

class TranslationServiceImpl implements TranslationService {
  async translate(input: TranslateRequest, admission?: Omit<AdmissionMeta, 'providerId'>): Promise<TranslateResult> {
    // The cutoff comes from a content script: keep only a valid one, so an
    // invalid value neither splits the job key nor reaches the cache.
    const { freshSince, ...rest } = input;
    const cutoff = notBeforeOf(freshSince);
    const req: TranslateRequest = cutoff === undefined ? rest : { ...rest, freshSince: cutoff };
    const config = await getConfig();
    return queue.enqueue(`${admission?.owner ?? 'proxy'}:${jobKey(config, req)}`, () =>
      executeTranslate(req, config, { cache: dexieCache, admission })
    );
  }

  async detectLang(text: string): Promise<LangCode> {
    // Reuse the free MT endpoint's language detection (no key needed).
    const signal = AbortSignal.timeout(10_000);
    const out = await sharedAdmission.run({ providerId: 'google-mt', kind: 'interactive', signal }, () =>
      googleFreeTranslate(text.slice(0, 200), 'auto', 'en', undefined, signal)
    );
    return out.detectedSource ?? 'und';
  }

  async summarizePage(pageText: string, target: LangCode): Promise<string> {
    try {
      const config = await getConfig();
      const provider = resolveProvider(config);
      if (provider.kind === 'google-mt') return ''; // MT can't reason — feature is inert
      const apiKey = requireApiKey(provider);
      const model = await createLlmModel(provider, apiKey);
      const { system, prompt } = buildSummaryPrompt(pageText.slice(0, 8000), target);
      // One-off per page and best-effort: a hung/failed summary must never
      // block or fail the translation flow it serves.
      // One deadline covers admission wait and execution; an expired waiter
      // must leave the queue rather than start a stale summary later.
      const signal = AbortSignal.timeout(30_000);
      const gen = await sharedAdmission.run({ providerId: provider.id, kind: 'page', signal }, () =>
        generateText({
          model,
          system,
          prompt,
          abortSignal: signal,
          maxRetries: 0,
          ...llmCallOptions(provider),
        })
      );
      return stripThink(gen.text).trim().slice(0, 800);
    } catch {
      return '';
    }
  }

  async validateProvider(provider: ProviderConfig): Promise<ProviderValidation> {
    if (provider.kind === 'google-mt') return { ok: true }; // keyless free MT — always usable
    const apiKey = provider.apiKeys[0];
    if (!apiKey && providerRunNeedsKey(provider.kind))
      return { ok: false, errorCode: 'missing-api-key', error: 'An API key is required.' };
    if (!provider.model.trim()) return { ok: false, errorCode: 'missing-model', error: 'A model is required.' };
    try {
      const model = await createLlmModel(provider, apiKey ?? '');
      // One tiny completion proves the key + model + endpoint all resolve.
      // Hard timeout: a stalled endpoint left the settings' Validate button
      // spinning forever (nothing upstream ever aborted this call).
      // Engine settings ride along on purpose: the OpenAI reasoning line rejects
      // a temperature other than 1, so a knob the model refuses must fail HERE,
      // at the button the user just pressed — not later, on every translation.
      const signal = AbortSignal.timeout(15_000);
      const gen = await sharedAdmission.run({ providerId: provider.id, kind: 'interactive', signal }, () =>
        generateText({
          model,
          prompt: 'Reply with the single word: ok',
          abortSignal: signal,
          maxRetries: 0,
          ...llmCallOptions(provider),
        })
      );
      return { ok: true, sample: gen.text.trim().slice(0, 40) };
    } catch (e) {
      if (e instanceof DOMException && e.name === 'TimeoutError') {
        return { ok: false, errorCode: 'timeout', error: 'Validation timed out after 15 seconds.' };
      }
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  }
}

/**
 * The messaging transport serializes every own property, the stack and the
 * cause chain of a rejection. Provider errors carry the request body (prompt,
 * glossary), response body and endpoint URL; a content script gets the name
 * and message only.
 */
function replyError(error: unknown): Error {
  const reply = new Error(error instanceof Error ? error.message : String(error));
  if (error instanceof Error) reply.name = error.name;
  reply.stack = '';
  return reply;
}

/** Call exactly once from the background entrypoint. */
export function registerTranslationService() {
  const service = new TranslationServiceImpl();
  onMessage('translate', ({ data: req, sender }) => {
    if (sender.id !== browser.runtime.id) throw new Error('Unauthorized translation request');
    if (!req || typeof req.text !== 'string' || req.text.length > 100_000 || typeof req.source !== 'string')
      throw new Error('Invalid translation request');
    const owner = `${sender.tab?.id ?? 'extension'}:${sender.documentId ?? sender.url ?? ''}`;
    return service.translate(req, { owner, kind: 'interactive' }).catch((error: unknown) => {
      throw replyError(error);
    });
  });
  return registerService(TRANSLATION_SERVICE_KEY, service);
}
