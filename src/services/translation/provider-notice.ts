/**
 * @module services/translation/provider-notice
 *
 * When a request fails because the user's chosen engine is a draft or switched
 * off, the in-page surfaces only show their generic failure. Tell the sender
 * tab's TOP frame instead, which hosts the notification surface, so an input in
 * a sub-frame still explains itself where the user can see it.
 */

import { sendMessage } from '@/core/messaging';
import { PROVIDER_UNUSABLE_MARKERS, type ProviderUnusableReason } from '@/services/config/video-subtitles';

/** The unusable-engine reason an error carries, matched on its message marker. */
export function providerUnusableReason(error: unknown): ProviderUnusableReason | undefined {
  const message = error instanceof Error ? error.message : String(error);
  for (const reason of Object.keys(PROVIDER_UNUSABLE_MARKERS) as ProviderUnusableReason[]) {
    if (message.includes(PROVIDER_UNUSABLE_MARKERS[reason])) return reason;
  }
  return undefined;
}

/** Best effort: a tab without the surface (non-http page) simply shows nothing. */
export function noticeProviderUnusable(error: unknown, sender: { tab?: { id?: number } } | undefined): void {
  const reason = providerUnusableReason(error);
  const tabId = sender?.tab?.id;
  if (!reason || tabId === undefined) return;
  sendMessage('showProviderNotice', { reason }, { tabId, frameId: 0 }).catch(() => {});
}
