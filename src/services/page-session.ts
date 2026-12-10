/**
 * @module services/page-session
 *
 * Per-tab whole-page-translation memory, so a FULL navigation (traditional
 * forum pagination, `?page=2` → a brand-new document → a fresh content script
 * with no in-memory state) can restore the translation the user turned on a
 * page ago — without making it a persistent "always translate this site" rule.
 *
 * Why the background owns this: a content script can't see its own `tabId` and
 * dies on every navigation, and an MV3 service worker's memory is evicted on
 * idle. `browser.storage.session` is the one store that (a) the background can
 * key by `sender.tab.id`, (b) survives SW eviction, and (c) is cleared when the
 * browser session ends — matching the session lifetime of per-tab translation.
 * Origin scoping: the remembered state carries the origin it was set on; the
 * content script only restores when it still matches `location.origin`, so a
 * cross-origin navigation in the same tab won't wrongly re-translate.
 *
 * Sub-frames follow the top document: page content often lives in a
 * cross-origin iframe (embedded forms, app shells), and only the top frame owns
 * the on/off state. The background tells every frame of the tab when it
 * changes, and a frame asks the top frame itself (through here) for its live
 * state, on load and after each change. The remembered state above is a
 * restore intent, not the live state, so frames never read it.
 */

import { onMessage, sendMessage } from '@/core/messaging';
import { PROJECT_PREFIX } from '@/constants';

interface TabPageState {
  enabled: boolean;
  origin: string;
}

const key = (tabId: number) => `${PROJECT_PREFIX}:pt-session:${tabId}`;

export function registerPageSession(): void {
  onMessage('setTabPageTranslation', async ({ data, sender }) => {
    const tabId = sender.tab?.id;
    // Only the top document owns the tab's state (frameId 0; absent where a
    // browser doesn't report it).
    if (tabId == null || (sender.frameId ?? 0) !== 0) return;
    const { enabled, origin, quiet } = data;
    // The top frame has no listener for this; a tab without sub-frames rejects.
    if (!quiet) void sendMessage('pageTranslationChanged', undefined, tabId).catch(() => {});
    await browser.storage.session.set({ [key(tabId)]: { enabled, origin } satisfies TabPageState });
  });

  onMessage('getTabPageTranslation', async ({ sender }) => {
    const tabId = sender.tab?.id;
    if (tabId == null) return null;
    const k = key(tabId);
    const got = await browser.storage.session.get(k);
    return (got[k] as TabPageState | undefined) ?? null;
  });

  onMessage('getFramePageTranslation', async ({ sender }) => {
    const tabId = sender.tab?.id;
    if (tabId == null) return { enabled: false };
    return sendMessage('getPageTranslationState', undefined, { tabId, frameId: 0 }).catch(() => ({ enabled: false }));
  });

  // Reclaim the entry when the tab closes (session storage would otherwise hold
  // it for the rest of the browser session).
  browser.tabs.onRemoved.addListener((tabId) => {
    void browser.storage.session.remove(key(tabId));
  });
}
