import { beforeEach, expect, it, vi } from 'vitest';
import { runStreamHandler } from '@/services/stream/handler';
import { ProviderUnusableError } from './preflight';
import { noticeProviderUnusable, providerUnusableReason } from './provider-notice';

const sendMessage = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock('@/core/messaging', () => ({ sendMessage }));
beforeEach(() => sendMessage.mockClear());

it('reads the reason from the message, even after the error was re-wrapped', () => {
  expect(providerUnusableReason(new ProviderUnusableError('unvalidated', 'x'))).toBe('unvalidated');
  expect(providerUnusableReason(new Error(new ProviderUnusableError('unavailable', 'x').message))).toBe('unavailable');
  expect(providerUnusableReason(new Error('HTTP 401'))).toBeUndefined();
});

it('tells the sender tab’s top frame, and nothing else', () => {
  noticeProviderUnusable(new ProviderUnusableError('unvalidated', 'x'), { tab: { id: 7 } });
  expect(sendMessage).toHaveBeenCalledExactlyOnceWith(
    'showProviderNotice',
    { reason: 'unvalidated' },
    { tabId: 7, frameId: 0 }
  );
  noticeProviderUnusable(new Error('HTTP 500'), { tab: { id: 7 } });
  noticeProviderUnusable(new ProviderUnusableError('unvalidated', 'x'), undefined);
  expect(sendMessage).toHaveBeenCalledOnce();
});

it('every stream request that fails on the engine notifies, then reports its error as before', async () => {
  const onError = vi.fn();
  await runStreamHandler(
    'r1',
    new Map(),
    onError,
    async () => {
      throw new ProviderUnusableError('unavailable', 'x');
    },
    { tab: { id: 3 } }
  );
  expect(sendMessage).toHaveBeenCalledWith('showProviderNotice', { reason: 'unavailable' }, { tabId: 3, frameId: 0 });
  expect(onError).toHaveBeenCalledWith(expect.stringContaining('provider-unavailable'));
});
