/**
 * @module services/stream/handler
 *
 * Shared lifecycle scaffolding for stream-port handlers (single translate,
 * batch translation, word notes). Manages AbortController registration,
 * cancellation handling, and error-to-message projection.
 */

import { noticeProviderUnusable } from '@/services/translation/provider-notice';

/**
 * Run one port request under a registered AbortController.
 *
 * - user cancellation (`ac.signal.aborted`) ends SILENTLY — the client already
 *   tore down its listeners, an error message would be noise at best;
 * - any other throw is projected to `onError` (the handler posts its own
 *   error/batchError shape); an unusable chosen engine also notifies the
 *   sender tab's top frame;
 * - the controller is always deregistered.
 */
export async function runStreamHandler(
  requestId: string,
  controllers: Map<string, AbortController>,
  onError: (message: string) => void,
  fn: (ac: AbortController) => Promise<void>,
  sender?: { tab?: { id?: number } }
): Promise<void> {
  const ac = new AbortController();
  controllers.set(requestId, ac);
  try {
    await fn(ac);
  } catch (e) {
    if (ac.signal.aborted) return;
    noticeProviderUnusable(e, sender);
    onError(e instanceof Error ? e.message : String(e));
  } finally {
    controllers.delete(requestId);
  }
}
