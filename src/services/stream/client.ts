/**
 * @module services/stream/client
 *
 * CLIENT side of token streaming — usable from any surface (selection UI etc.).
 * Opens the named Port, sends a start message, and exposes the server's chunks
 * as a plain async iterable of string deltas. Import-safe: only browser APIs +
 * `import type` (no ai-sdk).
 *
 *   for await (const delta of streamTranslate(req)) appendToBubble(delta);
 *
 * Two starters share the machinery: `streamTranslate` (a selection's translation) and
 * `streamAnnotate` (the selection card's annotation notes — LLM-only; the server errors on MT).
 */

import { randomId } from '@/core/uid';
import type { AnnotateStart, InputStreamStart, TranslateRequest } from '@/data/models';
import { connectKeepAlive } from '@/services/keep-alive';
import {
  INPUT_TRANSLATION_TIMEOUT_MS,
  SelectionProviderError,
  STREAM_PORT_NAME,
  type StreamServerMessage,
} from './index';

/** Open the port, post `start`, and yield chunk deltas until done/error. */
async function* streamOverPort(
  start: { type: string; requestId: string } & Record<string, unknown>,
  abortSignal?: AbortSignal
): AsyncGenerator<string, void, unknown> {
  if (abortSignal?.aborted) return;
  const { requestId } = start;
  const port = browser.runtime.connect({ name: STREAM_PORT_NAME });
  // Keep the SW awake through silent spans (time-to-first-token, think-stripped
  // reasoning) — its idle timer only resets on port messages, not fetches.
  const keepAlive = connectKeepAlive();
  const queue: string[] = [];
  let done = false;
  let error: Error | null = null;
  let wake: (() => void) | null = null;
  const signal = () => {
    wake?.();
    wake = null;
  };

  port.onMessage.addListener((raw) => {
    const msg = raw as StreamServerMessage;
    if (msg.requestId !== requestId) return;
    if (msg.type === 'chunk') queue.push(msg.delta);
    else if (msg.type === 'done') done = true;
    else if (msg.type === 'error') {
      error = msg.providerNotice ? new SelectionProviderError(msg.message, msg.providerNotice) : new Error(msg.message);
      done = true;
    }
    signal();
  });
  port.onDisconnect.addListener(() => {
    void browser.runtime.lastError; // read = checked (bfcache closes ports with it set)
    // Background gone mid-stream: surface it — ending quietly would present a
    // truncated result as complete.
    if (!done) error = new Error('translation stream disconnected before it finished');
    done = true;
    signal();
  });

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    keepAlive.stop();
    try {
      port.postMessage({ type: 'cancel', requestId });
    } catch {
      /* already closed */
    }
    try {
      port.disconnect();
    } catch {
      /* already closed */
    }
  };
  const abort = () => {
    done = true;
    error = null;
    queue.length = 0;
    close();
    signal(); // wake a generator waiting for the first token
  };
  abortSignal?.addEventListener('abort', abort, { once: true });
  try {
    // Inside the try: if this throws (port died in the connect→post window),
    // the finally still releases the keep-alive — otherwise its 20s pings
    // would wake the SW forever.
    if (abortSignal?.aborted) {
      abort();
      return;
    }
    port.postMessage(start);
    for (;;) {
      while (queue.length) yield queue.shift()!;
      if (done) break;
      await new Promise<void>((resolve) => {
        wake = resolve;
      });
    }
    if (error) throw error;
  } finally {
    abortSignal?.removeEventListener('abort', abort);
    close();
  }
}

/** Stream a translation token-by-token. Throws if the server reports an error. */
export function streamTranslate(
  request: TranslateRequest,
  requestId: string = randomId(),
  signal?: AbortSignal
): AsyncGenerator<string, void, unknown> {
  return streamOverPort({ type: 'start', requestId, request }, signal);
}

/** Use the port's cancellation lifecycle while keeping editor translations atomic. */
/**
 * `deadline` is the absolute end of the gesture's budget, fixed when the
 * gesture started (before any wait in the content script). The background
 * gets the same instant, so it never starts a provider call the content side
 * has already given up on.
 */
export async function translateInput(
  request: TranslateRequest,
  signal: AbortSignal,
  deadline: number = Date.now() + INPUT_TRANSLATION_TIMEOUT_MS
): Promise<string> {
  const start: InputStreamStart = { type: 'inputStart', requestId: randomId(), request, deadline };
  const remaining = Math.max(0, deadline - Date.now());
  const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(remaining)]);
  let text = '';
  for await (const chunk of streamOverPort({ ...start }, requestSignal)) text += chunk;
  requestSignal.throwIfAborted();
  return text;
}

/** Stream annotation notes for a translated selection. Throws on server error (incl. MT engines). */
export function streamAnnotate(
  input: Omit<AnnotateStart, 'type' | 'requestId'>,
  requestId: string = randomId(),
  signal?: AbortSignal
): AsyncGenerator<string, void, unknown> {
  return streamOverPort({ type: 'annotate', requestId, ...input }, signal);
}
