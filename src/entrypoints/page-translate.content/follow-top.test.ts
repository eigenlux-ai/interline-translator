import { expect, it, vi } from 'vitest';
import { followTopFrame } from './follow-top';

function deferred() {
  let resolve!: (value: boolean) => void;
  const promise = new Promise<boolean>((r) => (resolve = r));
  return { promise, resolve };
}

it('applies only the newest answer when replies arrive out of order', async () => {
  const replies = [deferred(), deferred()];
  let call = 0;
  const apply = vi.fn();
  const refresh = followTopFrame(() => replies[call++].promise, apply);
  const stale = refresh(); // asked on load: the top is still on
  const fresh = refresh(); // the top turned off meanwhile
  replies[1].resolve(false);
  await fresh;
  replies[0].resolve(true);
  await stale;
  expect(apply.mock.calls).toEqual([[false]]);
});

it('treats an unreachable top frame as off', async () => {
  const apply = vi.fn();
  await followTopFrame(() => Promise.reject(new Error('no listener')), apply)();
  expect(apply).toHaveBeenCalledWith(false);
});
