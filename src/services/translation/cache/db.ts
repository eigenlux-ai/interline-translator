/**
 * @module services/translation/cache/db
 *
 * Persistent translation cache (Dexie/IndexedDB). BACKGROUND-ONLY. The cache
 * key (see ./cache-key) is the primary key, so writes upsert naturally. A 24h
 * alarm sweeps entries older than the TTL (see background entrypoint).
 *
 * The user's cache policy (config.cache: on/off, lifetime, renew-on-hit) is
 * pushed in with `setCachePolicy` (./policy) and enforced here, so every
 * caller of `dexieCache` follows it without knowing about it.
 *
 * Exposes a small `TranslationCache` interface so the engine can be unit-tested
 * against an in-memory implementation without IndexedDB.
 */

import Dexie, { type Table } from 'dexie';
import type { CacheConfig, CacheStats, TranslateResult, TranslationCacheEntity } from '@/data/models';
import { defaultCacheConfig } from '@/services/config/cache-defaults';

/** Per-read options. */
export interface CacheReadOptions {
  /** Re-translate cutoff (epoch ms): entries written before it, or with no
   *  recorded write time, read as misses. Absent = every live entry hits. */
  notBefore?: number;
}

/** One key, or several that may each hold a usable entry: the one written last is read. */
export type CacheLookup = string | readonly string[];

export interface TranslationCache {
  get(key: CacheLookup, opts?: CacheReadOptions): Promise<string | undefined>;
  getResult?(
    key: CacheLookup,
    opts?: CacheReadOptions
  ): Promise<Pick<TranslateResult, 'text' | 'detectedSource'> | undefined>;
  set(key: string, value: string, detectedSource?: string): Promise<void>;
}

/**
 * Cached-value protocol version. Bump when the serialization semantics
 * of cached values change. A version mismatch is treated as a cache miss.
 */
export const CACHE_PROTOCOL = 2;

const DAY_MS = 24 * 60 * 60 * 1000;
/**
 * Renew-on-hit writes at most once per entry per day, and at least twice per
 * lifetime, so even a one-day entry can be renewed before it expires.
 */
function renewInterval(config: CacheConfig): number {
  return Math.min(DAY_MS, (config.ttlDays * DAY_MS) / 2);
}

let policy: CacheConfig | Promise<CacheConfig> = defaultCacheConfig();

/** Background-only: the policy every later read and write follows (a pending load is awaited). */
export function setCachePolicy(next: CacheConfig | Promise<CacheConfig>): void {
  policy = next;
}

export function getCachePolicy(): Promise<CacheConfig> {
  return Promise.resolve(policy);
}

/** Entries whose `createdAt` is below this are expired under `config`. */
export function expiryCutoff(config: CacheConfig, now = Date.now()): number {
  return now - config.ttlDays * DAY_MS;
}

class OmniDatabase extends Dexie {
  translationCache!: Table<TranslationCacheEntity, string>;

  constructor() {
    super('interline');
    // `key` is the primary key (string); `createdAt` indexed for TTL sweeps.
    this.version(1).stores({ translationCache: 'key, createdAt' });
  }
}

let _db: OmniDatabase | null = null;
function db(): OmniDatabase {
  return (_db ??= new OmniDatabase());
}

export async function getCached(key: CacheLookup, opts?: CacheReadOptions): Promise<string | undefined> {
  return (await getCachedResult(key, opts))?.text;
}

async function getCachedResult(
  lookup: CacheLookup,
  opts?: CacheReadOptions
): Promise<Pick<TranslateResult, 'text' | 'detectedSource'> | undefined> {
  const config = await getCachePolicy();
  if (!config.enabled) return undefined;
  const table = db().translationCache;
  const rows = await table.bulkGet(typeof lookup === 'string' ? [lookup] : [...lookup]);
  const now = Date.now();
  // Alarms may be delayed while the browser is closed. Expiry is enforced
  // at read time too; do not delete here, which could race a fresh upsert.
  const usable = rows.filter(
    (row) =>
      row?.protocol === CACHE_PROTOCOL &&
      Number.isFinite(row.createdAt) &&
      row.createdAt > expiryCutoff(config, now) &&
      typeof row.value === 'string' &&
      row.value.trim() &&
      // Before the cutoff (or of unknown age): a miss, and not renewed either.
      (opts?.notBefore === undefined || (row.writtenAt !== undefined && row.writtenAt >= opts.notBefore))
  ) as TranslationCacheEntity[];
  // The last write wins, so a re-translation is never hidden by an older entry.
  const [row] = usable.sort((a, b) => (b.writtenAt ?? 0) - (a.writtenAt ?? 0));
  if (!row) return undefined;
  // `update` never creates a row, so a renewal cannot resurrect an entry a
  // concurrent clear just deleted.
  if (config.renewOnHit && row.createdAt < now - renewInterval(config)) {
    void table.update(row.key, { createdAt: now }).catch(() => {});
  }
  return { text: row.value, detectedSource: row.detectedSource };
}

export async function putCached(entry: TranslationCacheEntity): Promise<void> {
  await db().translationCache.put(entry);
}

/** Delete entries older than `cutoff` (epoch ms). Returns the count removed. */
export async function sweepOlderThan(cutoff: number): Promise<number> {
  return db().translationCache.where('createdAt').below(cutoff).delete();
}

/** How many entries saving `config` would delete (all of them when it turns the cache off). */
export async function countRemovedBy(config: CacheConfig): Promise<number> {
  const table = db().translationCache;
  return config.enabled ? table.where('createdAt').below(expiryCutoff(config)).count() : table.count();
}

/** Delete every entry expired under the current policy. Returns the count removed. */
export async function sweepExpired(): Promise<number> {
  return sweepOlderThan(expiryCutoff(await getCachePolicy()));
}

/**
 * Bound the cache by ENTRY COUNT as well as age: a heavy reader can write
 * hundreds of thousands of segments inside the TTL window (hundreds of MB of
 * IndexedDB). Deletes the entries with the oldest `createdAt` beyond `max`
 * (least recently used when renew-on-hit is on). Returns count removed.
 */
export async function capEntryCount(max: number): Promise<number> {
  if (!Number.isSafeInteger(max) || max < 0) throw new RangeError('Invalid cache entry limit');
  const database = db();
  const table = database.translationCache;
  // Keep selection and deletion atomic: another request may refresh a key
  // between them, and overlapping sweeps must not over-evict.
  return database.transaction('rw', table, async () => {
    const total = await table.count();
    if (total <= max) return 0;
    const keys = await table
      .orderBy('createdAt')
      .limit(total - max)
      .primaryKeys();
    await table.bulkDelete(keys);
    return keys.length;
  });
}

export async function clearCache(): Promise<void> {
  await db().translationCache.clear();
}

/** The Dexie-backed cache the engine uses in production. */
export const dexieCache: TranslationCache = {
  get: getCached,
  getResult: getCachedResult,
  async set(key, value, detectedSource) {
    if (!(await getCachePolicy()).enabled) return;
    const now = Date.now();
    await putCached({ key, value, detectedSource, createdAt: now, writtenAt: now, protocol: CACHE_PROTOCOL });
  },
};

/** Delete one namespace without disturbing page translations. */
export async function clearCacheNamespace(prefix: string): Promise<void> {
  await db().translationCache.where(':id').startsWith(prefix).delete();
}

/**
 * Subtitle entries share this table under `subtitle:`-prefixed keys
 * (services/subtitles/cache); every other key is a page/selection/input
 * translation. `;` is the code point after `:`, so
 * [SUBTITLE_START, SUBTITLE_END) is exactly the subtitle key range.
 */
const SUBTITLE_START = 'subtitle:';
const SUBTITLE_END = 'subtitle;';

export async function cacheStats(): Promise<CacheStats> {
  const database = db();
  const table = database.translationCache;
  // One read transaction: a write or sweep landing between the two counts
  // would skew the derived page count.
  return database.transaction('r', table, async () => {
    const [total, subtitle] = await Promise.all([
      table.count(),
      table.where(':id').between(SUBTITLE_START, SUBTITLE_END, true, false).count(),
    ]);
    return { page: total - subtitle, subtitle };
  });
}

/** Delete every non-subtitle entry; the subtitle range is left intact. */
export async function clearPageCache(): Promise<void> {
  await db().translationCache.where(':id').below(SUBTITLE_START).or(':id').aboveOrEqual(SUBTITLE_END).delete();
}
