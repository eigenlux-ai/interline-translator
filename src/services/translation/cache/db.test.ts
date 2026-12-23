import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultCacheConfig } from '@/services/config/cache-defaults';
import {
  CACHE_PROTOCOL,
  cacheStats,
  capEntryCount,
  clearCache,
  clearCacheNamespace,
  clearPageCache,
  countRemovedBy,
  dexieCache,
  getCached,
  putCached,
  setCachePolicy,
  sweepExpired,
  sweepOlderThan,
} from './db';

const DAY = 24 * 60 * 60 * 1000;

beforeEach(() => {
  vi.spyOn(Date, 'now').mockReturnValue(10_000);
});

afterEach(async () => {
  vi.restoreAllMocks();
  setCachePolicy(defaultCacheConfig());
  await clearCache();
});

describe('translation cache (Dexie)', () => {
  it('upserts by key and reads back the latest value', async () => {
    await putCached({ key: 'k1', value: 'v1', createdAt: 1000, protocol: CACHE_PROTOCOL });
    expect(await getCached('k1')).toBe('v1');
    await putCached({ key: 'k1', value: 'v2', createdAt: 2000, protocol: CACHE_PROTOCOL });
    expect(await getCached('k1')).toBe('v2');
  });

  it('returns undefined for a missing key', async () => {
    expect(await getCached('nope')).toBeUndefined();
  });

  it('dexieCache.set stamps createdAt + protocol and round-trips', async () => {
    await dexieCache.set('k2', 'hello', 'en');
    expect(await dexieCache.get('k2')).toBe('hello');
    expect(await dexieCache.getResult!('k2')).toEqual({ text: 'hello', detectedSource: 'en' });
  });

  it('reads the entry written last among several keys', async () => {
    const write = async (key: string, at: number) => {
      vi.mocked(Date.now).mockReturnValue(at);
      await dexieCache.set(key, `${key} at ${at}`);
    };
    await write('a', 100);
    await write('b', 200);
    vi.mocked(Date.now).mockReturnValue(400);
    expect(await dexieCache.get(['a', 'b'])).toBe('b at 200');
    expect(await dexieCache.get(['b', 'a'])).toBe('b at 200');
    expect(await dexieCache.get(['missing', 'a'])).toBe('a at 100');
    expect(await dexieCache.get(['a', 'b'], { notBefore: 300 })).toBeUndefined();
    await write('a', 300); // re-translated
    expect(await dexieCache.get(['b', 'a'])).toBe('a at 300');
    expect(await dexieCache.get(['a', 'b'], { notBefore: 300 })).toBe('a at 300');
  });

  it('a pre-protocol (or older-protocol) entry reads as a MISS — poison is never served', async () => {
    // The truncation-poisoned entries written before the ~n token hardening
    // carry no protocol field at all; a future bump must also invalidate.
    await putCached({ key: 'poison', value: 'half a translation', createdAt: 1000 });
    await putCached({ key: 'stale', value: 'old semantics', createdAt: 1000, protocol: CACHE_PROTOCOL - 1 });
    expect(await getCached('poison')).toBeUndefined();
    expect(await getCached('stale')).toBeUndefined();
    expect(await dexieCache.get('poison')).toBeUndefined();
  });

  it('sweepOlderThan deletes entries below the cutoff only', async () => {
    await putCached({ key: 'old', value: 'o', createdAt: 100, protocol: CACHE_PROTOCOL });
    await putCached({ key: 'new', value: 'n', createdAt: 10_000, protocol: CACHE_PROTOCOL });
    const removed = await sweepOlderThan(5000);
    expect(removed).toBe(1);
    expect(await getCached('old')).toBeUndefined();
    expect(await getCached('new')).toBe('n');
  });
});

it('rejects expired entries even before the scheduled sweep runs', async () => {
  vi.mocked(Date.now).mockReturnValue(30 * DAY + 10_000);
  await putCached({ key: 'expired', value: 'old', createdAt: 10_000, protocol: CACHE_PROTOCOL });
  await putCached({ key: 'fresh', value: 'new', createdAt: 10_001, protocol: CACHE_PROTOCOL });
  expect(await getCached('expired')).toBeUndefined();
  expect(await getCached('fresh')).toBe('new');
});

it('overlapping capacity sweeps preserve the newest entries', async () => {
  for (let i = 0; i < 8; i++) {
    await putCached({ key: String(i), value: String(i), createdAt: i + 1, protocol: CACHE_PROTOCOL });
  }
  const removed = await Promise.all([capEntryCount(3), capEntryCount(3)]);
  expect(removed.reduce((a, b) => a + b, 0)).toBe(5);
  expect(await getCached('4')).toBeUndefined();
  expect(await getCached('5')).toBe('5');
  expect(await getCached('7')).toBe('7');
});

it('counts and clears page entries without touching the subtitle range', async () => {
  const put = (key: string) => putCached({ key, value: key, createdAt: 10_000, protocol: CACHE_PROTOCOL });
  // Keys on both sides of the subtitle range, plus prefix look-alikes.
  await Promise.all(['0abc', 'ffff', 'subtitle', 'subtitle;x', 'subtitle:1', 'subtitle:2'].map(put));
  expect(await cacheStats()).toEqual({ page: 4, subtitle: 2 });
  await clearPageCache();
  expect(await cacheStats()).toEqual({ page: 0, subtitle: 2 });
  expect(await getCached('subtitle:1')).toBe('subtitle:1');
  await clearCacheNamespace('subtitle:');
  expect(await cacheStats()).toEqual({ page: 0, subtitle: 0 });
});

describe('cache policy', () => {
  const at = (ms: number) => vi.mocked(Date.now).mockReturnValue(ms);

  it('neither reads nor writes while the cache is off', async () => {
    await dexieCache.set('kept', 'cached');
    setCachePolicy({ ...defaultCacheConfig(), enabled: false });
    expect(await dexieCache.get('kept')).toBeUndefined();
    await dexieCache.set('skipped', 'value');
    setCachePolicy(defaultCacheConfig());
    expect(await dexieCache.get('kept')).toBe('cached');
    expect(await dexieCache.get('skipped')).toBeUndefined();
  });

  it('waits for a policy that is still loading', async () => {
    let resolve!: (value: ReturnType<typeof defaultCacheConfig>) => void;
    setCachePolicy(new Promise((r) => (resolve = r)));
    await putCached({ key: 'k', value: 'v', createdAt: 10_000, protocol: CACHE_PROTOCOL });
    const read = dexieCache.get('k');
    resolve({ ...defaultCacheConfig(), enabled: false });
    expect(await read).toBeUndefined();
  });

  it('expires entries after the configured number of days', async () => {
    setCachePolicy({ enabled: true, ttlDays: 7, renewOnHit: false });
    await putCached({ key: 'k', value: 'v', createdAt: 0, protocol: CACHE_PROTOCOL });
    at(7 * DAY - 1);
    expect(await getCached('k')).toBe('v');
    at(7 * DAY + 1);
    expect(await getCached('k')).toBeUndefined();
    expect(await sweepExpired()).toBe(1);
  });

  it('renews an entry on use, at most once a day', async () => {
    setCachePolicy({ enabled: true, ttlDays: 7, renewOnHit: true });
    await putCached({ key: 'k', value: 'v', createdAt: 0, protocol: CACHE_PROTOCOL });
    at(DAY / 2);
    expect(await getCached('k')).toBe('v'); // within a day: no write
    expect(await sweepOlderThan(1)).toBe(1);
    await putCached({ key: 'k', value: 'v', createdAt: 0, protocol: CACHE_PROTOCOL });
    at(6 * DAY);
    expect(await getCached('k')).toBe('v'); // renews the lifetime from day 6
    at(12 * DAY);
    await vi.waitFor(async () => expect(await getCached('k')).toBe('v'));
  });

  it('a hit in the first 12 hours does not extend a one-day entry', async () => {
    setCachePolicy({ enabled: true, ttlDays: 1, renewOnHit: true });
    await putCached({ key: 'k', value: 'v', createdAt: 0, protocol: CACHE_PROTOCOL });
    at((11 * DAY) / 24);
    expect(await getCached('k')).toBe('v');
    at((25 * DAY) / 24);
    expect(await getCached('k')).toBeUndefined();
  });

  it('a one-day entry still gets renewed before it expires', async () => {
    setCachePolicy({ enabled: true, ttlDays: 1, renewOnHit: true });
    await putCached({ key: 'k', value: 'v', createdAt: 0, protocol: CACHE_PROTOCOL });
    at(DAY / 2 - 1);
    expect(await getCached('k')).toBe('v'); // under half a lifetime: no write
    at(DAY * 0.75);
    expect(await getCached('k')).toBe('v'); // renews the lifetime from here
    at(DAY * 1.5);
    await vi.waitFor(async () => expect(await getCached('k')).toBe('v'));
  });

  it('counts what a policy would delete without deleting it', async () => {
    await putCached({ key: 'old', value: 'o', createdAt: 0, protocol: CACHE_PROTOCOL });
    await putCached({ key: 'new', value: 'n', createdAt: 10 * DAY, protocol: CACHE_PROTOCOL });
    at(12 * DAY);
    expect(await countRemovedBy({ enabled: true, ttlDays: 7, renewOnHit: true })).toBe(1);
    expect(await countRemovedBy({ enabled: true, ttlDays: 30, renewOnHit: true })).toBe(0);
    expect(await countRemovedBy({ enabled: false, ttlDays: 30, renewOnHit: true })).toBe(2);
    expect(await cacheStats()).toEqual({ page: 2, subtitle: 0 });
  });

  it('keeps a fixed lifetime when renewal is off', async () => {
    setCachePolicy({ enabled: true, ttlDays: 7, renewOnHit: false });
    await putCached({ key: 'k', value: 'v', createdAt: 0, protocol: CACHE_PROTOCOL });
    at(6 * DAY);
    expect(await getCached('k')).toBe('v');
    at(12 * DAY);
    expect(await getCached('k')).toBeUndefined();
  });
});

describe('re-translate cutoff (notBefore)', () => {
  const at = (ms: number) => vi.mocked(Date.now).mockReturnValue(ms);

  it('misses entries written before the cutoff and hits those at or after it', async () => {
    at(1_000);
    await dexieCache.set('old', 'o');
    at(2_000);
    await dexieCache.set('edge', 'e');
    at(3_000);
    await dexieCache.set('new', 'n');
    expect(await dexieCache.get('old', { notBefore: 2_000 })).toBeUndefined();
    expect(await dexieCache.get('edge', { notBefore: 2_000 })).toBe('e'); // inclusive
    expect(await dexieCache.getResult!('new', { notBefore: 2_000 })).toEqual({ text: 'n', detectedSource: undefined });
    expect(await dexieCache.get('old')).toBe('o'); // no cutoff: an ordinary hit
  });

  it('treats a legacy row without writtenAt as old only when a cutoff is given', async () => {
    await putCached({ key: 'legacy', value: 'l', createdAt: 9_000, protocol: CACHE_PROTOCOL });
    expect(await getCached('legacy')).toBe('l');
    expect(await getCached('legacy', { notBefore: 1 })).toBeUndefined();
  });

  it('renewal moves createdAt but never writtenAt, so an old entry stays old', async () => {
    setCachePolicy({ enabled: true, ttlDays: 7, renewOnHit: true });
    at(0);
    await dexieCache.set('k', 'v');
    at(2 * DAY); // a use from another page renews it
    expect(await getCached('k')).toBe('v');
    await vi.waitFor(async () => {
      at(8 * DAY); // alive only because of the renewal...
      expect(await getCached('k')).toBe('v');
    });
    // ...yet a cutoff after the write still rejects it.
    expect(await getCached('k', { notBefore: DAY })).toBeUndefined();
  });

  it('does not renew an entry it rejects for the cutoff', async () => {
    setCachePolicy({ enabled: true, ttlDays: 7, renewOnHit: true });
    at(0);
    await dexieCache.set('k', 'v');
    at(6 * DAY);
    expect(await getCached('k', { notBefore: DAY })).toBeUndefined();
    at(7 * DAY + 1);
    expect(await getCached('k')).toBeUndefined(); // expired on its original schedule
  });
});
