import { beforeEach, expect, it, vi } from 'vitest';
import { runStreamHandler } from '@/services/stream/handler';
import { ProviderUnusableError } from './preflight';
import { noticeProviderUnusable } from './provider-notice';

const sendMessage = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock('@/core/messaging', () => ({ sendMessage }));
beforeEach(() => sendMessage.mockClear());

it('an upstream error that merely mentions a marker never sends the user to settings', () => {
  noticeProviderUnusable(new Error('HTTP 503: provider-unavailable'), { tab: { id: 7 } });
  noticeProviderUnusable(new Error(new ProviderUnusableError('unavailable', 'x').message), { tab: { id: 7 } });
  expect(sendMessage).not.toHaveBeenCalled();
});

it('tells the sender tab’s top frame, and nothing else', () => {
  noticeProviderUnusable(new ProviderUnusableError('unvalidated', 'x'), { tab: { id: 7 } });
  expect(sendMessage).toHaveBeenCalledExactlyOnceWith(
    'showProviderNotice',
    { reason: 'unvalidated', providerId: 'x' },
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
  expect(sendMessage).toHaveBeenCalledWith(
    'showProviderNotice',
    { reason: 'unavailable', providerId: 'x' },
    { tabId: 3, frameId: 0 }
  );
  expect(onError).toHaveBeenCalledWith(expect.stringContaining('provider-unavailable'));
});
