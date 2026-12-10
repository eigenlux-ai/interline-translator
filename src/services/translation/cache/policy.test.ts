import { beforeEach, expect, it, vi } from 'vitest';
import type { CacheConfig } from '@/data/models';
import { clearSubtitleCache } from '@/services/subtitles/cache';
import { clearPageCache, setCachePolicy, sweepExpired } from './db';
import { registerCachePolicy } from './policy';

const saved: CacheConfig = { enabled: true, ttlDays: 30, renewOnHit: true };
const watchers: Array<(config: unknown) => void> = [];
vi.mock('@/services/config/storage', () => ({
  getConfig: async () => ({ cache: saved }),
  watchConfig: (cb: (config: unknown) => void) => watchers.push(cb),
}));
vi.mock('./db', () => {
  let current: unknown;
  return {
    setCachePolicy: vi.fn((next: unknown) => (current = next)),
    getCachePolicy: vi.fn(async () => current),
    clearPageCache: vi.fn(async () => {}),
    sweepExpired: vi.fn(async () => 0),
  };
});
vi.mock('@/services/subtitles/cache', () => ({ clearSubtitleCache: vi.fn(async () => {}) }));

const flush = () => new Promise((r) => setTimeout(r, 0));
const save = async (cache: CacheConfig, other = {}) => {
  watchers.forEach((cb) => cb({ cache, ...other }));
  await flush();
};

beforeEach(async () => {
  watchers.length = 0;
  vi.clearAllMocks();
  registerCachePolicy();
  await flush();
});

it('applies a policy change whichever path saved it (e.g. a backup import)', async () => {
  await save({ ...saved, enabled: false });
  expect(setCachePolicy).toHaveBeenLastCalledWith({ ...saved, enabled: false });
  expect(clearPageCache).toHaveBeenCalledOnce();
  expect(clearSubtitleCache).toHaveBeenCalledOnce();

  await save({ ...saved, ttlDays: 7 });
  expect(sweepExpired).toHaveBeenCalledOnce();
  expect(clearPageCache).toHaveBeenCalledOnce(); // on again: nothing cleared wholesale
});

it('does nothing to stored entries when another section of the config changes', async () => {
  await save(saved, { translate: { target: 'ja' } });
  expect(clearPageCache).not.toHaveBeenCalled();
  expect(sweepExpired).not.toHaveBeenCalled();
});
