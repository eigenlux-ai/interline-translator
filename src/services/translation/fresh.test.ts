import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearCache, dexieCache } from './cache/db';
import { notBeforeOf } from './fresh';

afterEach(async () => {
  vi.restoreAllMocks();
  await clearCache();
});

describe('notBeforeOf', () => {
  it('keeps a positive, finite cutoff that is not ahead of the clock', () => {
    expect(notBeforeOf(100, 100)).toBe(100);
    expect(notBeforeOf(1, 100)).toBe(1);
  });

  it('drops anything else', () => {
    for (const value of [undefined, null, '100', 0, -5, Number.NaN, Number.POSITIVE_INFINITY, 101]) {
      expect(notBeforeOf(value, 100)).toBeUndefined();
    }
  });
});

describe('cutoff against the cache over time', () => {
  const now = (ms: number) => vi.spyOn(Date, 'now').mockReturnValue(ms);

  it('keeps hitting a re-translated entry with the same cutoff as the clock moves on', async () => {
    now(100);
    await dexieCache.set('k', 'fresh');
    for (const t of [100, 5_000, 60_000]) {
      now(t);
      expect(await dexieCache.get('k', { notBefore: notBeforeOf(100) })).toBe('fresh');
    }
  });

  it('treats a future cutoff as absent until the clock reaches it, then applies it', async () => {
    // Cutoff 105 arrives while the background clock reads 100: dropped, an ordinary read.
    now(100);
    expect(notBeforeOf(105)).toBeUndefined();
    now(101);
    await dexieCache.set('k', 'written at 101');
    expect(await dexieCache.get('k', { notBefore: notBeforeOf(105) })).toBe('written at 101');
    // Once the clock passes 105 the cutoff is valid, and the 101 write predates it.
    now(106);
    expect(await dexieCache.get('k', { notBefore: notBeforeOf(105) })).toBeUndefined();
  });
});
