/**
 * @module services/translation/provider-notice
 *
 * When a request fails because the user's chosen engine is a draft or switched
 * off, the in-page surfaces only show their generic failure. Tell the sender
 * tab's TOP frame instead, which hosts the notification surface, so an input in
 * a sub-frame still explains itself where the user can see it.
 */

import { sendMessage } from '@/core/messaging';
import { ProviderUnusableError } from './preflight';

/**
 * Best effort: a tab without the surface (non-http page) simply shows nothing.
 * Only the background's own unusable-engine error qualifies — an upstream
 * error whose text happens to contain a marker never sends the user to
 * settings. Both entry points hold the original error before serializing.
 */
export function noticeProviderUnusable(error: unknown, sender: { tab?: { id?: number } } | undefined): void {
  const tabId = sender?.tab?.id;
  if (!(error instanceof ProviderUnusableError) || tabId === undefined) return;
  sendMessage(
    'showProviderNotice',
    { reason: error.reason, providerId: error.providerId },
    { tabId, frameId: 0 }
  ).catch(() => {});
}
