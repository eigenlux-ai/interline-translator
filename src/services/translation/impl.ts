/**
 * @module services/translation/impl
 *
 * BACKGROUND-ONLY implementation of the translation engine. This file (and its
 * transitive deps — providers/queue/cache/prompts, ai-sdk, dexie) stay in
 * the background (including the input-translation port handler).
 * Importing it from content/UI would drag ai-sdk into that bundle and break the
 * size red line — the eslint `import/no-restricted-paths` rule forbids it.
 *
 * Completed-text translation calls funnel through one
 * shared RequestQueue: concurrency cap, in-flight dedup, retry with backoff.
 * The STREAMING paths (selection / whole-page batch) deliberately do not — they need
 * incremental output, and their upstream pressure is bounded by the stream
 * shared actual-call admission + watchdog instead (services/stream/limiter).
 */

import { registerService } from '@webext-core/proxy-service';
import type { Browser } from '#imports';
import { onMessage, sendMessage } from '@/core/messaging';
import {
  effectiveApiKey,
  providerRunNeedsKey,
  type Config,
  type LangCode,
  type ProviderConfig,
  type TranslateRequest,
  type TranslateResult,
} from '@/data/models';
import { isInputTranslationAllowed, isSiteEnabled } from '@/services/config/site-control';
import { getConfig } from '@/services/config/storage';
import { assertExtensionPage, isExtensionPage } from '@/services/extension-page';
import { INPUT_TRANSLATION_TIMEOUT_MS } from '@/services/stream';
import { firstSilenceMs, makeWatchdog, shortStopError } from '@/services/stream/limiter';
import { sharedAdmission, type AdmissionMeta } from './admission';
import { computeCacheKey, stableProviderFingerprint, stableStringify } from './cache/cache-key';
import { dexieCache } from './cache/db';
import { TRANSLATION_SERVICE_KEY, type ProviderValidation, type TranslationService } from './contract';
import { completeText, executeTranslate } from './execute';
import { notBeforeOf } from './fresh';
import { inputSenderContext } from './input-sender';
import { llmCallOptions, requireApiKey, resolveProvider } from './preflight';
import { buildSummaryPrompt, isValidBatchSystemTemplate } from './prompts';
import { noticeProviderUnusable } from './provider-notice';
import { createLlmModel } from './provider/llm';
import { googleFreeTranslate } from './provider/mt';
import { RequestQueue } from './queue/request-queue';
import { stripThink } from './reasoning';

/** Shared by the completed-text translation entry points. */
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
    // Decides which cached replies count.
    req.exactLayout === true,
  ]);
}

function assertInputPolicy(config: Config, hosts: readonly string[]): void {
  if (!isInputTranslationAllowed(config, hosts)) {
    throw Object.assign(new Error('Input translation is unavailable for this site'), { isRetryable: false });
  }
}

async function translateQueued(
  input: TranslateRequest,
  admission: Omit<AdmissionMeta, 'providerId'>,
  inputHosts?: readonly string[]
): Promise<TranslateResult> {
  // The cutoff comes from a content script: keep only a valid one, so an
  // invalid value neither splits the job key nor reaches the cache.
  const { freshSince, ...rest } = input;
  const cutoff = notBeforeOf(freshSince);
  const req: TranslateRequest = cutoff === undefined ? rest : { ...rest, freshSince: cutoff };
  const signal = admission.signal;
  signal?.throwIfAborted();
  const config = await getConfig();
  if (inputHosts) assertInputPolicy(config, inputHosts);
  const beforeRequest = inputHosts ? async () => assertInputPolicy(await getConfig(), inputHosts) : undefined;
  return queue.enqueue(
    signal ? '' : `${admission.owner}:${jobKey(config, req)}`,
    () => executeTranslate(req, config, { cache: dexieCache, admission, signal, beforeRequest }),
    0,
    signal
  );
}

const isBoundedText = (text: unknown): text is string => typeof text === 'string' && text.length <= 100_000;

function assertTranslationRequest(req: TranslateRequest): void {
  if (!req || !isBoundedText(req.text) || typeof req.source !== 'string') {
    throw new Error('Invalid translation request');
  }
}

/**
 * Our own content script in the tab's top frame names the site it belongs to.
 * A stalled top frame (a modal dialog) must not hold the request past `signal`.
 */
function topSiteAsker(signal: AbortSignal) {
  return (tabId: number) =>
    new Promise<string | null>((resolve, reject) => {
      const abort = () => reject(signal.reason);
      signal.throwIfAborted();
      signal.addEventListener('abort', abort, { once: true });
      sendMessage('getTopSite', undefined, { tabId, frameId: 0 })
        .then(resolve, reject)
        .finally(() => signal.removeEventListener('abort', abort));
    });
}

export async function translateInputForSender(
  req: TranslateRequest,
  sender: Browser.runtime.MessageSender | undefined,
  signal: AbortSignal = AbortSignal.timeout(INPUT_TRANSLATION_TIMEOUT_MS)
): Promise<TranslateResult> {
  assertTranslationRequest(req);
  const scope = await inputSenderContext(sender, browser.runtime.id, topSiteAsker(signal));
  if (!scope) throw new Error('Input translation site could not be verified');
  // Asking the top frame takes a round trip: the request may be gone by now.
  signal.throwIfAborted();
  return translateQueued(
    { ...req, context: { ...req.context, domain: scope.hostname } },
    { owner: scope.owner, kind: 'interactive', signal },
    scope.hosts
  );
}

/** The validation never got a translation slot, so it says nothing about the engine. */
class ValidationNotRun extends Error {}

const translationService: TranslationService = {
  async detectLang(text: string): Promise<LangCode> {
    // Reuse the free MT endpoint's language detection (no key needed).
    const signal = AbortSignal.timeout(10_000);
    const out = await sharedAdmission.run({ providerId: 'google-mt', kind: 'interactive', signal }, () =>
      googleFreeTranslate(text.slice(0, 200), 'auto', 'en', undefined, signal)
    );
    return out.detectedSource ?? 'und';
  },
};

const SUMMARY_TOTAL_MS = 120_000;

/**
 * The page overview, for a page whose site allows translation: the rules of
 * both the requesting frame and the top document apply, as for page translation.
 */
export async function summarizePageForSender(
  { text, target, freshSince }: { text: string; target: LangCode; freshSince?: number },
  sender: Browser.runtime.MessageSender
): Promise<string> {
  // The total covers the site check, admission wait and execution; an expired
  // waiter must leave the queue rather than start a stale overview later.
  const watchdog = makeWatchdog(new AbortController().signal, undefined, SUMMARY_TOTAL_MS, SUMMARY_TOTAL_MS);
  const { signal } = watchdog;
  try {
    if (!isBoundedText(text) || typeof target !== 'string' || target.length > 100) return '';
    const scope = await inputSenderContext(sender, browser.runtime.id, topSiteAsker(signal));
    const config = await getConfig();
    if (!scope?.hosts.every((host) => isSiteEnabled(config.siteControl, host))) return '';
    const provider = resolveProvider(config);
    if (provider.kind === 'google-mt') return ''; // MT can't reason — feature is inert
    // A batch template takes the page prompt over: no overview would ever be used.
    if (isValidBatchSystemTemplate(config.prompt.expert?.batch?.system)) return '';
    const { system, prompt } = buildSummaryPrompt(text.slice(0, 8000), target);
    // Kept like a translation, under a hash of the text it describes.
    const key = await computeCacheKey({
      preparedText: prompt,
      provider,
      source: 'auto',
      target,
      systemPrompt: system,
      userPrompt: prompt,
    });
    const cached = await dexieCache.get(key, { notBefore: notBeforeOf(freshSince) }).catch(() => undefined);
    if (cached) return cached;
    const apiKey = requireApiKey(provider);
    const model = await createLlmModel(provider, apiKey, watchdog.answered);
    // One-off per page and best-effort: a hung/failed summary must never
    // block or fail the translation flow it serves. A late one still helps the
    // texts that have not been sent yet.
    const gen = await sharedAdmission.run({ providerId: provider.id, kind: 'overview', signal }, () => {
      watchdog.beat(firstSilenceMs(provider)); // the usual silence limits apply from the request on
      return completeText({ model, system, prompt, maxRetries: 0, ...llmCallOptions(provider) }, watchdog);
    });
    const overview = stripThink(gen.text).trim().slice(0, 800);
    if (overview && !shortStopError(gen.finishReason)) void dexieCache.set(key, overview).catch(() => {});
    return overview;
  } catch {
    return '';
  } finally {
    watchdog.done();
  }
}

/** Silence allowed until the endpoint answers, and the whole check once it has. */
const VALIDATION_ANSWER_MS = 15_000;
const VALIDATION_TOTAL_MS = 60_000;

export async function validateProvider(provider: ProviderConfig): Promise<ProviderValidation> {
  if (provider.kind === 'google-mt') return { ok: true }; // keyless free MT — always usable
  const apiKey = effectiveApiKey(provider);
  if (!apiKey && providerRunNeedsKey(provider.kind))
    return { ok: false, errorCode: 'missing-api-key', error: 'An API key is required.' };
  if (!provider.model.trim()) return { ok: false, errorCode: 'missing-model', error: 'A model is required.' };
  // Someone is watching a spinner: a stalled endpoint fails soon, while a model
  // that answered may think for a while. Waiting for a free slot counts too.
  const watchdog = makeWatchdog(
    new AbortController().signal,
    VALIDATION_TOTAL_MS,
    VALIDATION_TOTAL_MS,
    VALIDATION_ANSWER_MS
  );
  const { signal } = watchdog;
  try {
    const model = await createLlmModel(provider, apiKey ?? '', watchdog.answered);
    // One tiny completion proves the key + model + endpoint all resolve. It is
    // streamed because translations are: an endpoint that cannot stream fails both.
    // Engine settings ride along on purpose: the OpenAI reasoning line rejects
    // a temperature other than 1, so a knob the model refuses must fail HERE,
    // at the button the user just pressed — not later, on every translation.
    // Whether the check got past the shared queue. A wait that expires, or a
    // full queue, means nothing reached the engine: "busy", never a verdict.
    let started = false;
    const gen = await sharedAdmission
      .run({ providerId: provider.id, kind: 'interactive', signal }, () => {
        started = true;
        const firstSilence = firstSilenceMs(provider);
        if (firstSilence) watchdog.beat(firstSilence); // within the total
        return completeText(
          { model, prompt: 'Reply with the single word: ok', maxRetries: 0, ...llmCallOptions(provider) },
          watchdog
        );
      })
      .catch((e: unknown) => {
        if (!started) throw new ValidationNotRun();
        throw e;
      });
    // A reply cut short (output cap too low, content filter) is exactly how
    // real translations with these settings would fail: not a pass.
    const shortStop = shortStopError(gen.finishReason);
    if (shortStop) {
      const errorCode = gen.finishReason === 'length' ? 'output-limit' : 'content-filter';
      return { ok: false, errorCode, error: shortStop.message };
    }
    // Asked for one word, a working engine always says something; an empty
    // reply (after reasoning is stripped) would fail every translation.
    const reply = stripThink(gen.text).trim();
    if (!reply) return { ok: false, errorCode: 'empty-reply', error: 'The engine returned an empty reply.' };
    return { ok: true, sample: reply.slice(0, 40) };
  } catch (e) {
    if (e instanceof ValidationNotRun) {
      return { ok: false, errorCode: 'busy', error: 'Translation is busy; the check did not run.' };
    }
    if (watchdog.timedOut()) {
      return { ok: false, errorCode: 'timeout', error: 'The engine took too long to respond.' };
    }
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  } finally {
    watchdog.done();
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
  onMessage('getInputContext', async ({ sender }) => {
    const input = await inputSenderContext(
      sender,
      browser.runtime.id,
      topSiteAsker(AbortSignal.timeout(INPUT_TRANSLATION_TIMEOUT_MS))
    );
    return input ? { hosts: input.hosts } : null;
  });
  onMessage('translate', ({ data: req, sender }) => {
    if (sender.id !== browser.runtime.id) throw new Error('Unauthorized translation request');
    assertTranslationRequest(req);
    const owner = `${sender.tab?.id ?? 'extension'}:${sender.documentId ?? sender.url ?? ''}`;
    const result = isExtensionPage(sender)
      ? translateQueued(req, { owner, kind: 'interactive' })
      : translateInputForSender(req, sender);
    return result.catch((error: unknown) => {
      noticeProviderUnusable(error, sender);
      throw replyError(error);
    });
  });
  onMessage('summarizePage', ({ data, sender }) => summarizePageForSender(data, sender));
  onMessage('validateProvider', ({ data, sender }) => {
    assertExtensionPage(sender);
    return validateProvider(data);
  });
  return registerService(TRANSLATION_SERVICE_KEY, translationService);
}
