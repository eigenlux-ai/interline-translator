/**
 * @module services/stream
 *
 * Named-Port protocol for token-by-token streaming. proxy-service can't return
 * an async iterable across RPC, so streaming translations (selection) open
 * this Port instead: content posts a `StreamStart`, background streams back
 * `chunk`/`done`/`error`. Cancellation is by `requestId` (`StreamCancel`) — no
 * AbortSignal crosses the boundary.
 *
 * Import-safe everywhere: no engine or background dependencies.
 */

import { PROJECT_PREFIX } from '@/constants';
import type { StreamServerMessage as LifecycleMessage, StreamClientMessage } from '@/data/models';
import type { ProviderUnusableReason } from '@/services/config/video-subtitles';

export interface ProviderNotice {
  providerId: string;
  reason: ProviderUnusableReason;
}

/** Selection errors carry the notice in the same reply so the card can decide who announces it. */
export type StreamServerMessage =
  | Exclude<LifecycleMessage, { type: 'error' }>
  | (Extract<LifecycleMessage, { type: 'error' }> & { providerNotice?: ProviderNotice });
export class SelectionProviderError extends Error {
  constructor(
    message: string,
    readonly notice: ProviderNotice
  ) {
    super(message);
  }
}

/** `browser.runtime.connect({ name })` channel name for streaming translations. */
export const STREAM_PORT_NAME = `${PROJECT_PREFIX}-stream`;
export const INPUT_TRANSLATION_TIMEOUT_MS = 30_000;

export type { StreamClientMessage };
