import { fakeBrowser } from 'wxt/testing/fake-browser';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ProviderConfig } from '@/data/models';
import { getTranslationService } from './contract';

const send = vi.hoisted(() => vi.fn());
vi.mock('@/core/messaging', () => ({ sendMessage: send }));

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it.each([
  ['validateProvider', () => getTranslationService().validateProvider({} as ProviderConfig)],
  ['summarizePage', () => getTranslationService().summarizePage('Text', 'en')],
])('%s keeps the background awake until it is answered', async (_name, call) => {
  const port = { postMessage: vi.fn(), disconnect: vi.fn(), onDisconnect: { addListener: vi.fn() } };
  vi.spyOn(fakeBrowser.runtime, 'connect').mockReturnValue(port as never);
  let answer!: (value: string) => void;
  send.mockReturnValue(new Promise((resolve) => (answer = resolve)));
  const result = call();
  await vi.advanceTimersByTimeAsync(50_000);
  expect(port.postMessage).toHaveBeenCalledTimes(2);
  answer('done');
  await expect(result).resolves.toBe('done');
  expect(port.disconnect).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
});
