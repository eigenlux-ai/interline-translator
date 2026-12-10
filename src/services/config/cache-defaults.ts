/** Shared, content-safe translation cache defaults; no storage or SDK. */
import type { CacheConfig } from '@/data/models';

export const CACHE_TTL_DAYS = { min: 1, max: 365 } as const;
export const CACHE_TTL_PRESETS = [7, 15, 30, 90] as const;

export function defaultCacheConfig(): CacheConfig {
  return { enabled: true, ttlDays: 30, renewOnHit: true };
}
