import { expect, it, vi } from 'vitest';
import type { PageTranslationState } from '@/core/messaging';
import { followTopFrame } from './follow-top';

const OFF: PageTranslationState = { enabled: false };

function deferred() {
  let resolve!: (value: PageTranslationState) => void;
  const promise = new Promise<PageTranslationState>((r) => (resolve = r));
  return { promise, resolve };
}

it('applies only the newest answer when replies arrive out of order', async () => {
  const replies = [deferred(), deferred()];
  let call = 0;
  const apply = vi.fn();
  const refresh = followTopFrame(() => replies[call++].promise, apply, OFF);
  const stale = refresh(); // asked on load: the top is still on
  const fresh = refresh(); // the top re-translated meanwhile
  replies[1].resolve({ enabled: true, freshSince: 200 });
  await fresh;
  replies[0].resolve({ enabled: true, freshSince: 100 });
  await stale;
  expect(apply.mock.calls).toEqual([[{ enabled: true, freshSince: 200 }]]);
});

it('applies the newest answer even when the older one arrives first', async () => {
  const replies = [deferred(), deferred()];
  let call = 0;
  const apply = vi.fn();
  const refresh = followTopFrame(() => replies[call++].promise, apply, OFF);
  const stale = refresh();
  const fresh = refresh();
  replies[0].resolve({ enabled: false });
  await stale;
  expect(apply).not.toHaveBeenCalled();
  replies[1].resolve({ enabled: true, freshSince: 5 });
  await fresh;
  expect(apply.mock.calls).toEqual([[{ enabled: true, freshSince: 5 }]]);
});

it('applies the fallback when the top frame is unreachable', async () => {
  const apply = vi.fn();
  await followTopFrame(() => Promise.reject(new Error('no listener')), apply, OFF)();
  expect(apply).toHaveBeenCalledWith(OFF);
});
