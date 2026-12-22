/**
 * @module services/translation/cache/server
 *
 * Background endpoints for the settings "Cache" page: entry counts and scoped
 * clearing. Only the extension's own pages may call them; a content script on
 * a web page must never be able to wipe the cache. Subtitle clearing goes
 * through `clearSubtitleCache` so its epoch guard keeps in-flight subtitle
 * writes from restoring cleared entries.
 * BACKGROUND-ONLY.
 */

import { onMessage } from '@/core/messaging';
import type { CacheClearScope, CacheStats } from '@/data/models';
import { cacheConfigSchema } from '@/services/config/schema';
import { assertExtensionPage } from '@/services/extension-page';
import { clearSubtitleCache } from '@/services/subtitles/cache';
import { cacheStats, clearPageCache, countRemovedBy, getCachePolicy, sweepExpired } from './db';
import { applyCachePolicyToStore, reloadCachePolicy } from './policy';

const SCOPES: readonly CacheClearScope[] = ['page', 'subtitle', 'all'];

async function clear(scope: CacheClearScope): Promise<CacheStats> {
  if (scope !== 'subtitle') await clearPageCache();
  if (scope !== 'page') await clearSubtitleCache();
  return cacheStats();
}

export function registerCacheServer(): void {
  onMessage('getCacheStats', ({ sender }) => {
    assertExtensionPage(sender);
    // Count only live entries under the saved policy: expired ones would
    // otherwise linger until the daily sweep (e.g. right after shortening it).
    reloadCachePolicy();
    return sweepExpired().then(cacheStats);
  });
  onMessage('clearTranslationCache', ({ data, sender }) => {
    assertExtensionPage(sender);
    if (!SCOPES.includes(data)) throw new Error('Invalid cache scope');
    return clear(data);
  });
  onMessage('previewCachePolicy', ({ data, sender }) => {
    assertExtensionPage(sender);
    return countRemovedBy(cacheConfigSchema.parse(data));
  });
  // Called after the settings page saved config.cache, so its counts reflect
  // the applied policy. (The config watcher applies it too; doing it twice is harmless.)
  onMessage('applyCachePolicy', async ({ sender }) => {
    assertExtensionPage(sender);
    reloadCachePolicy();
    await applyCachePolicyToStore(await getCachePolicy());
    return cacheStats();
  });
}
