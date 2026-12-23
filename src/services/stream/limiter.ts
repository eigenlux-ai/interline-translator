/** Shared admission adapter and stream watchdog. Background-only. */

import type { TextStreamPart, ToolSet } from 'ai';
import type { ProviderConfig } from '@/data/models';
import { sharedAdmission, type AdmissionMeta } from '@/services/translation/admission';
import { inferModelCapabilities } from '@/services/translation/model-capabilities';

/**
 * Watchdog ceilings for one upstream stream. A wedged endpoint (accepts the
 * connection, never emits, never closes) would otherwise hold its slot — and
 * its port + keep-alive — forever; four of those would freeze every tab's
 * translation with no reset (the keep-alive keeps the SW alive by design).
 *
 * The ceiling that matters is on SILENCE, not on duration: a local Ollama
 * grinding a 3000-char batch on CPU emits steadily for minutes and is in no
 * way wedged, while a wedged endpoint is recognisable within seconds. A total
 * wall-clock cap punished exactly the wrong one. The absolute cap survives
 * only as a backstop against a stream that dribbles forever, set far beyond
 * any real completion.
 *
 * Silence means different things. Before a successful HTTP response, or in the
 * middle of the text, it is a stuck endpoint. After the response has arrived but
 * before the model writes text, it may be thinking without showing it (many
 * engines send no event until the first token), so that phase gets minutes.
 * Providers' keep-alive pings never reach the stream and extend neither.
 */
const STREAM_IDLE_MS = 60_000;
const STREAM_THINKING_MS = 300_000;
const STREAM_TOTAL_MS = 900_000;

/**
 * The silence to allow before an engine's first sign of life, or undefined for
 * the usual limit. Firefox settles `fetch` (and XHR) only with the first body
 * byte, whatever the response headers, so an engine that answered and thinks
 * looks like one that never answered. There, an engine set to reason gets the
 * thinking window from the start; a dead endpoint then takes as long to fail,
 * and an engine that thinks without the setting is still cut off early.
 */
export function firstSilenceMs(provider: ProviderConfig): number | undefined {
  if (!import.meta.env.FIREFOX) return undefined;
  const reasons =
    provider.params?.reasoning === true ||
    inferModelCapabilities(provider.kind, provider.model).reasoning === 'mandatory';
  return reasons ? STREAM_THINKING_MS : undefined;
}

export interface Watchdog {
  /** Combined signal (caller's abort ∪ timeout) — pass to streamText/generateText. */
  signal: AbortSignal;
  /** True when a TIMEOUT fired (as opposed to the caller aborting). */
  timedOut(): boolean;
  /** Progress: restart the silence clock, for the idle ceiling or for `silenceMs`. `textDeltas` calls it for every upstream part. */
  beat(silenceMs?: number): void;
  /** The endpoint returned a successful response: silence may now be thinking. Hand it to `createLlmModel` for this call. */
  answered(): void;
  /** Release the timers. Call in a finally — an armed timer keeps the SW alive. */
  done(): void;
}

/**
 * Combine the caller's abort with the watchdog timeouts, keeping them
 * distinguishable. The distinction is load-bearing: ai-sdk 6 does NOT throw
 * out of its streams on abort — they just END cleanly — so after the
 * loop the caller must ask "did my user cancel (stay silent) or did the
 * watchdog fire (a truncated result that must surface as an ERROR, not as a
 * quietly-shortened success)?"
 *
 * `firstMs` is the silence allowed before anything has been heard, when it
 * differs from the ceiling that applies later.
 */
export function makeWatchdog(
  signal: AbortSignal,
  idleMs: number = STREAM_IDLE_MS,
  totalMs: number = STREAM_TOTAL_MS,
  firstMs: number = idleMs
): Watchdog {
  const ac = new AbortController();
  let fired = false;
  let closed = false;
  const trip = () => {
    fired = true;
    ac.abort();
  };
  const total = setTimeout(trip, totalMs);
  let idle = setTimeout(trip, firstMs);
  const clear = () => {
    closed = true;
    clearTimeout(idle);
    clearTimeout(total);
  };
  ac.signal.addEventListener('abort', clear, { once: true });
  // Ignored once closed: a response can still arrive after an abort, and must
  // not arm a timer that nobody releases.
  const beat = (silenceMs = idleMs) => {
    if (closed) return;
    clearTimeout(idle);
    idle = setTimeout(trip, silenceMs);
  };
  return {
    signal: AbortSignal.any([signal, ac.signal]),
    timedOut: () => fired,
    beat,
    answered: () => beat(STREAM_THINKING_MS),
    done: clear,
  };
}

/**
 * The text deltas of a `streamText` result's `fullStream`, beating the watchdog
 * on every part the upstream causes. `textStream` cannot feed the watchdog: it
 * drops reasoning parts, so a model that thinks for minutes looks silent.
 * Reasoning only beats; it is never yielded. Any part but text leaves the model
 * free to think silently next.
 *
 * `start` is the one part ai-sdk emits before the provider answers, so it is
 * not progress. Errors and aborts behave as on `textStream`: an error reaches
 * `onError`, and either way the iteration ends without throwing.
 */
export async function* textDeltas(
  fullStream: AsyncIterable<TextStreamPart<ToolSet>>,
  watchdog: Pick<Watchdog, 'beat'>
): AsyncGenerator<string, void, undefined> {
  for await (const part of fullStream) {
    if (part.type.startsWith('text-')) watchdog.beat();
    else if (part.type !== 'start') watchdog.beat(STREAM_THINKING_MS);
    if (part.type === 'text-delta') yield part.text;
  }
}

/** The canonical wedged-upstream error (client-visible message). */
export function watchdogError(): Error {
  return new Error('translation timed out — the provider stopped responding');
}

/**
 * A stream can also end SHORT with no error and no abort: the model ran out of
 * output budget (`length` — reachable straight from the user's own
 * maxOutputTokens knob) or a provider filter cut the response off. ai-sdk
 * reports both ONLY through `finishReason`, so without this check the last
 * half-written sentence flushes as a finished segment, renders as final and
 * lands in the 30-day cache — the same "quietly-shortened success" the
 * watchdog branch exists to prevent, arriving through a different door.
 */
const SHORT_STOP_REASON: Record<string, string> = {
  length: 'the model hit its output token limit — raise the max output tokens setting',
  'content-filter': 'the provider stopped the response (content filter)',
};

/**
 * The canonical stopped-short error for a finishReason, or null when the model
 * really did finish. Callers must read `finishReason` through a
 * `.catch(() => undefined)` attached right after `streamText` — a failed
 * stream rejects that promise too, and the captured `onError` value is
 * re-thrown long before anyone awaits it.
 */
export function shortStopError(finishReason: string | undefined): Error | null {
  const why = finishReason === undefined ? undefined : SHORT_STOP_REASON[finishReason];
  return why ? new Error(`translation stopped early — ${why}`) : null;
}

/** Compatibility adapter: one actual stream call, one shared admission lease. */
export async function withStreamSlot<T>(
  fn: () => Promise<T>,
  meta: AdmissionMeta = { providerId: 'default', kind: 'page' }
): Promise<T> {
  return sharedAdmission.run(meta, fn);
}
