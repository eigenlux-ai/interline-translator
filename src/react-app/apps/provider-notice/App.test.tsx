// @vitest-environment happy-dom
import { MantineProvider } from '@mantine/core';
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AlertCircleIcon } from '@/react-app/components/icons';
import ProviderNoticeApp from './App';

const hooks = vi.hoisted(() => ({
  onNotice: undefined as
    | undefined
    | ((message: { data: { reason: 'unvalidated' | 'unavailable'; providerId: string } }) => void),
  onConfig: undefined as undefined | (() => void),
  show: vi.fn(),
  hide: vi.fn(),
}));
vi.mock('@/core/messaging', () => ({
  onMessage: (_type: string, cb: typeof hooks.onNotice) => {
    hooks.onNotice = cb;
    return () => {};
  },
  sendMessage: vi.fn(),
}));
vi.mock('@/services/config/public', () => ({
  watchPublicConfig: (cb: () => void) => {
    hooks.onConfig = cb;
    return () => {};
  },
}));
vi.mock('@mantine/notifications', () => ({ notifications: { show: hooks.show, hide: hooks.hide } }));
afterEach(cleanup);

it('shows each reason once per page load, and again after a config change', () => {
  render(
    <MantineProvider>
      <ProviderNoticeApp />
    </MantineProvider>
  );
  // Page translation keeps failing batch after batch as the reader scrolls.
  for (let i = 0; i < 5; i++) hooks.onNotice!({ data: { reason: 'unvalidated', providerId: 'a' } });
  expect(hooks.show).toHaveBeenCalledOnce();
  hooks.onNotice!({ data: { reason: 'unavailable', providerId: 'a' } });
  expect(hooks.show).toHaveBeenCalledTimes(2);
  expect(hooks.show).toHaveBeenCalledWith(
    expect.objectContaining({
      autoClose: false,
      radius: 'lg',
      icon: expect.objectContaining({ type: AlertCircleIcon }),
    })
  );
  hooks.onConfig!();
  expect(hooks.hide.mock.calls).toEqual([['provider-a:unvalidated'], ['provider-a:unavailable']]);
  hooks.onNotice!({ data: { reason: 'unvalidated', providerId: 'a' } });
  expect(hooks.show).toHaveBeenCalledTimes(3);
});

it('two engines failing on one page each get their notice', () => {
  hooks.show.mockClear();
  render(
    <MantineProvider>
      <ProviderNoticeApp />
    </MantineProvider>
  );
  hooks.onNotice!({ data: { reason: 'unvalidated', providerId: 'a' } });
  hooks.onNotice!({ data: { reason: 'unvalidated', providerId: 'b' } });
  hooks.onNotice!({ data: { reason: 'unvalidated', providerId: 'a' } });
  expect(hooks.show).toHaveBeenCalledTimes(2);
});
