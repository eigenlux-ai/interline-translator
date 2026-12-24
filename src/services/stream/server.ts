/**
 * @module services/stream/server
 *
 * BACKGROUND side of token streaming. proxy-service can't return an async
 * iterable, so streaming translations run over the named Port: a client sends
 * `StreamStart`, we stream `chunk`s then `done` (or `error`). Cancellation is
 * by `requestId` (`StreamCancel`) → AbortController. BACKGROUND-ONLY (ai-sdk).
 *
 * MT providers have no streaming endpoint, so they emit the whole result as a
 * single chunk — the client code path is identical either way. Single LLM
 * streams share the persistent cache with executeTranslate and the batch path
 * (same key derivation — see cache-key.singleTranslationKey): a repeat
 * selection replays instantly instead of paying a second LLM call.
 */

import { streamText } from 'ai';
import { dropInventedPlaceholders } from '@/core/placeholders';
import type {
  AnnotateStart,
  InputStreamStart,
  ProviderConfig,
  StreamClientMessage,
  TranslateRequest,
} from '@/data/models';
import { getConfig } from '@/services/config/storage';
import { sharedAdmission } from '@/services/translation/admission';
import { singleTranslationKey } from '@/services/translation/cache/cache-key';
import { dexieCache } from '@/services/translation/cache/db';
import { executeTranslate } from '@/services/translation/execute';
import { notBeforeOf } from '@/services/translation/fresh';
import { translateInputForSender } from '@/services/translation/impl';
import { llmCallOptions, requireApiKey, resolveCallEnv, resolveProvider } from '@/services/translation/preflight';
import { buildAnnotatePrompt } from '@/services/translation/prompts';
import { createLlmModel } from '@/services/translation/provider/llm';
import { createThinkStripper } from '@/services/translation/reasoning';
import { handleBatchStart } from './batch-server';
import { runStreamHandler } from './handler';
import { INPUT_TRANSLATION_TIMEOUT_MS, STREAM_PORT_NAME, type StreamServerMessage } from './index';
import { firstSilenceMs, makeWatchdog, shortStopError, textDeltas, watchdogError } from './limiter';

/** The runtime Port type, extracted from the onConnect listener signature. */
type RuntimePort = Parameters<Parameters<typeof browser.runtime.onConnect.addListener>[0]>[0];

/**
 * Stream an LLM completion into the Port as `chunk`s then `done`, returning
 * the full (think-stripped) text — or null when the caller aborted.
 *
 * Two ai-sdk 6 semantics are load-bearing here:
 *   - the stream does NOT throw on provider-side errors (bad key, 4xx/5xx,
 *     rate limits) — they arrive via `onError` while the stream simply ENDS.
 *     We capture and re-throw after the loop, else a failed call posts `done`
 *     with zero chunks and the UI renders a silent empty "success".
 *   - the stream does NOT throw on ABORT either — it just ends cleanly.
 *     So after the loop we must distinguish: user cancel → silent stop;
 *     watchdog timeout → a TRUNCATED result that must surface as an error,
 *     never as a quietly-shortened success.
 */
async function pumpModelStream(
  post: (m: StreamServerMessage) => void,
  requestId: string,
  signal: AbortSignal,
  { provider, apiKey, system, prompt }: { provider: ProviderConfig; apiKey: string; system: string; prompt: string }
): Promise<string | null> {
  let streamError: unknown = null;
  // Suppress a leading inline <think>…</think> block (DeepSeek-R1 etc.).
  const strip = createThinkStripper();
  const chunks: string[] = [];
  const emit = (delta: string) => {
    if (!delta) return;
    chunks.push(delta);
    post({ type: 'chunk', requestId, delta });
  };
  let finishReason: Promise<string | undefined>;
  const watchdog = makeWatchdog(signal, undefined, undefined, firstSilenceMs(provider));
  try {
    const result = streamText({
      model: await createLlmModel(provider, apiKey, watchdog.answered),
      system,
      prompt,
      ...llmCallOptions(provider),
      maxRetries: 0,
      abortSignal: watchdog.signal,
      onError: ({ error }) => {
        streamError = error;
      },
    });
    // Attach catch handler immediately to prevent unhandled rejections if the stream fails.
    finishReason = Promise.resolve(result.finishReason).catch(() => undefined);
    for await (const delta of textDeltas(result.fullStream, watchdog)) {
      emit(strip.push(delta));
    }
  } finally {
    watchdog.done();
  }
  if (streamError) throw streamError;
  if (signal.aborted) return null; // user cancelled — the client is gone
  if (watchdog.timedOut()) throw watchdogError();
  // Ended short with no error and no abort: the model hit its output cap or a
  // content filter cut it. Same rule as the watchdog — a truncated completion
  // must surface as an error, never as a quietly-shortened success that the
  // caller then caches.
  const shortStop = shortStopError(await finishReason);
  if (shortStop) throw shortStop;
  emit(strip.flush()); // an unclosed <think> was literal content — recover it
  post({ type: 'done', requestId });
  return chunks.join('');
}

export function registerStreamServer(): void {
  browser.runtime.onConnect.addListener((port) => {
    if (port.name !== STREAM_PORT_NAME) return;
    if (port.sender?.id !== browser.runtime.id) {
      port.disconnect();
      return;
    }
    const controllers = new Map<string, AbortController>();

    port.onMessage.addListener((raw) => {
      const msg = raw as StreamClientMessage;
      if (msg.type === 'cancel') {
        controllers.get(msg.requestId)?.abort();
        controllers.delete(msg.requestId);
      } else if (msg.type === 'start') {
        void handleStart(port, msg.requestId, msg.request, controllers);
      } else if (msg.type === 'inputStart') {
        void handleInputStart(port, msg, controllers);
      } else if (msg.type === 'batchStart') {
        void handleBatchStart(port, msg, controllers);
      } else if (msg.type === 'annotate') {
        void handleAnnotate(port, msg, controllers);
      }
    });

    port.onDisconnect.addListener(() => {
      // A page navigating into the back/forward cache closes its ports with
      // runtime.lastError SET; leaving it unread logs "Unchecked
      // runtime.lastError" to the extension's Errors page. Reading it is the
      // whole fix — the disconnect itself is handled below.
      void browser.runtime.lastError;
      controllers.forEach((c) => c.abort());
      controllers.clear();
    });
  });
}

async function handleInputStart(
  port: RuntimePort,
  { requestId, request, deadline }: InputStreamStart,
  controllers: Map<string, AbortController>
): Promise<void> {
  const post = makePost(port);
  await runStreamHandler(
    requestId,
    controllers,
    (message) => post({ type: 'error', requestId, message }),
    async (ac) => {
      const remaining = Math.min(INPUT_TRANSLATION_TIMEOUT_MS, deadline - Date.now());
      if (!Number.isInteger(remaining) || remaining <= 0) throw new Error('Input translation timed out');
      const signal = AbortSignal.any([ac.signal, AbortSignal.timeout(remaining)]);
      const out = await translateInputForSender(request, port.sender, signal);
      signal.throwIfAborted();
      post({ type: 'chunk', requestId, delta: out.text });
      post({ type: 'done', requestId });
    },
    port.sender
  );
}

/** try/catch-safe post factory for one port. */
function makePost(port: RuntimePort): (m: StreamServerMessage) => void {
  return (m) => {
    try {
      port.postMessage(m);
    } catch {
      /* port closed */
    }
  };
}

/** Exported for behavioural tests (fake port + controllers map). */
export async function handleStart(
  port: RuntimePort,
  requestId: string,
  request: TranslateRequest,
  controllers: Map<string, AbortController>
): Promise<void> {
  const post = makePost(port);
  await runStreamHandler(
    requestId,
    controllers,
    (message, providerNotice) => post({ type: 'error', requestId, message, providerNotice }),
    async (ac) => {
      const text = request.text.trim();
      if (!text) {
        post({ type: 'done', requestId });
        return;
      }
      const config = await getConfig();
      const { provider, target, source, useMt } = resolveCallEnv(config, request);

      if (useMt) {
        // No streaming endpoint — reuse the non-streaming engine (incl. its cache)
        // and emit the result as one chunk.
        const out = await executeTranslate({ ...request, mode: 'mt' }, config, {
          cache: dexieCache,
          signal: ac.signal,
          admission: {
            kind: 'interactive',
            owner: `${port.sender?.tab?.id ?? 'extension'}:${port.sender?.documentId ?? port.sender?.url ?? ''}`,
          },
        });
        post({ type: 'chunk', requestId, delta: out.text });
        post({ type: 'done', requestId, detectedSource: out.detectedSource });
        return;
      }

      const apiKey = requireApiKey(provider);
      const { key, built } = await singleTranslationKey(text, provider, source, target, config, request.context);
      const stored = await dexieCache.get(key, { notBefore: notBeforeOf(request.freshSince) }).catch(() => undefined); // broken IndexedDB → miss
      const hit = stored && dropInventedPlaceholders(stored, text);
      if (hit) {
        post({ type: 'chunk', requestId, delta: hit });
        post({ type: 'done', requestId });
        return;
      }

      const full = await sharedAdmission.run(
        {
          providerId: provider.id,
          kind: 'interactive',
          signal: ac.signal,
          owner: `${port.sender?.tab?.id ?? 'extension'}:${port.sender?.documentId ?? port.sender?.url ?? ''}`,
        },
        () =>
          pumpModelStream(post, requestId, ac.signal, {
            provider,
            apiKey,
            system: built.system,
            prompt: built.prompt,
          })
      );
      const reply = full && dropInventedPlaceholders(full, text);
      if (reply) void dexieCache.set(key, reply).catch(() => {});
    },
    'selection'
  );
}

/**
 * Annotation — reader's-companion notes for a translated selection. LLM-only by
 * nature (the free MT can't reason about nuance); the client hides the
 * affordance for MT engines, so an error here is a config drift, not a normal
 * path. Not behind the batch limiter: one user click, one stream — same
 * standing as a selection translation. Uncached: notes are one-off,
 * low-repeat, and cheap next to page translation.
 */
async function handleAnnotate(
  port: RuntimePort,
  msg: AnnotateStart,
  controllers: Map<string, AbortController>
): Promise<void> {
  const { requestId } = msg;
  const post = makePost(port);
  await runStreamHandler(
    requestId,
    controllers,
    (message, providerNotice) => post({ type: 'error', requestId, message, providerNotice }),
    async (ac) => {
      const config = await getConfig();
      const provider = resolveProvider(config, msg.providerId);
      if (provider.kind === 'google-mt') throw new Error('annotation needs an LLM engine');
      const apiKey = requireApiKey(provider);
      const { system, prompt } = buildAnnotatePrompt(msg.text, msg.translation, msg.target || config.translate.target);
      await sharedAdmission.run(
        {
          providerId: provider.id,
          kind: 'interactive',
          signal: ac.signal,
          owner: `${port.sender?.tab?.id ?? 'extension'}:${port.sender?.documentId ?? port.sender?.url ?? ''}`,
        },
        () =>
          pumpModelStream(post, requestId, ac.signal, {
            provider,
            apiKey,
            system,
            prompt,
          })
      );
    },
    'selection'
  );
}
