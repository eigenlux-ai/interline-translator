/** Trust check for settings-only requests. Background-only. */

import type { Browser } from '#imports';

/**
 * Did one of our own pages (options) send this? The browser-asserted URL
 * decides, not the absence of a tab: an options page opened in a tab carries
 * `sender.tab` too. One of our pages framed by a website is not trusted.
 */
export function isExtensionPage(sender: Browser.runtime.MessageSender): boolean {
  return (
    sender.id === browser.runtime.id &&
    !!sender.url?.startsWith(browser.runtime.getURL('')) &&
    !/^https?:/.test(sender.tab?.url ?? '')
  );
}

export function assertExtensionPage(sender: Browser.runtime.MessageSender): void {
  if (!isExtensionPage(sender)) throw new Error('Unauthorized request: settings page only');
}
