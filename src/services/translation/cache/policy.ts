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
import { setCachePolicy } from './db';

/** A stored config written before `cache` existed carries none: use the defaults. */
function policyOf(value: unknown): CacheConfig {
  const parsed = cacheConfigSchema.safeParse(value);
  return parsed.success ? parsed.data : defaultCacheConfig();
}

/** Re-read the policy from storage (the settings page's saved value is already there). */
export function reloadCachePolicy(): void {
  setCachePolicy(getConfig().then((config) => config.cache, defaultCacheConfig));
}

export function registerCachePolicy(): void {
  reloadCachePolicy();
  watchConfig((config) => setCachePolicy(policyOf(config.cache)));
}
