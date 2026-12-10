/**
 * @module data/models/cache
 *
 * Persisted translation-cache entity (Dexie). Index plan: `key, createdAt`
 * — `key` is the primary key (lookup), `createdAt` drives the daily sweep.
 */

export interface TranslationCacheEntity {
  /** Deterministic cache key (primary key) — see `services/translation/cache/cache-key`. */
  key: string;
  /** The translated text. */
  value: string;
  /** Resolved source language, if detected. */
  detectedSource?: string;
  /** Epoch ms the lifetime counts from: the write, or the last use when
   *  renew-on-hit is on (config.cache). Drives TTL expiry and cleanup. */
  createdAt: number;
  /** Epoch ms the value was written. Unlike `createdAt`, renew-on-hit never
   *  moves it, so a re-translate cutoff (`notBefore`) can tell a translation
   *  produced after the cutoff from an old one that was merely used. Rows
   *  written before this field existed have none. */
  writtenAt?: number;
  /** Cached-value protocol version (see CACHE_PROTOCOL in cache/db). Entries
   *  written under an older protocol — or before the field existed — read as
   *  misses, never served. */
  protocol?: number;
}

/** Entry counts per cache namespace (settings "Cache" page). */
export interface CacheStats {
  /** Web-page translations (page, selection, input). */
  page: number;
  /** Video subtitle translations. */
  subtitle: number;
}

export type CacheClearScope = 'page' | 'subtitle' | 'all';
