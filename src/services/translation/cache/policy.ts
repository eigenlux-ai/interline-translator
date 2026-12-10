/**
 * @module services/translation/cache/policy
 *
 * Feeds the user's cache policy (config.cache) into the cache layer (./db) and
 * keeps it current. A load is handed over as a promise, so reads and writes
 * issued while the config is still loading wait for it instead of following
 * the defaults.
 * BACKGROUND-ONLY.
 */

import type { CacheConfig } from '@/data/models';
import { defaultCacheConfig } from '@/services/config/cache-defaults';
import { cacheConfigSchema } from '@/services/config/schema';
import { getConfig, watchConfig } from '@/services/config/storage';
import { clearSubtitleCache } from '@/services/subtitles/cache';
import { clearPageCache, getCachePolicy, setCachePolicy, sweepExpired } from './db';

/** A stored config written before `cache` existed carries none: use the defaults. */
function policyOf(value: unknown): CacheConfig {
  const parsed = cacheConfigSchema.safeParse(value);
  return parsed.success ? parsed.data : defaultCacheConfig();
}

/** Re-read the policy from storage (the settings page's saved value is already there). */
export function reloadCachePolicy(): void {
  setCachePolicy(getConfig().then((config) => config.cache, defaultCacheConfig));
}

/**
 * Bring the stored entries in line with the current policy `config`: off drops
 * every entry (it would never be read again); otherwise the entries it expires.
 */
export async function applyCachePolicyToStore(config: CacheConfig): Promise<void> {
  if (!config.enabled) {
    await clearPageCache();
    await clearSubtitleCache(); // its epoch guard keeps in-flight subtitle writes out
    return;
  }
  await sweepExpired();
}

export function registerCachePolicy(): void {
  reloadCachePolicy();
  // Apply every change of the policy, whichever path saved it (settings page,
  // backup import, reset), not only the settings page's own request.
  let applied: string | undefined;
  void getCachePolicy().then((loaded) => (applied ??= JSON.stringify(loaded)));
  watchConfig((config) => {
    const next = policyOf(config.cache);
    setCachePolicy(next);
    const key = JSON.stringify(next);
    if (key === applied) return; // another section changed
    applied = key;
    applyCachePolicyToStore(next).catch(() => console.warn('[cache] the cache policy could not be applied'));
  });
}
