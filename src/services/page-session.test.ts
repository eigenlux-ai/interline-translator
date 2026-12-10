import { fakeBrowser } from 'wxt/testing/fake-browser';
import { beforeEach, expect, it, vi } from 'vitest';
import { onMessage, sendMessage } from '@/core/messaging';
import { registerPageSession } from './page-session';

vi.mock('@/core/messaging', () => ({ onMessage: vi.fn(), sendMessage: vi.fn(async () => undefined) }));

type Handler = (message: { data: unknown; sender: unknown }) => unknown;
let handlers: Record<string, Handler>;

beforeEach(() => {
  fakeBrowser.reset();
  vi.clearAllMocks();
  handlers = {};
  vi.mocked(onMessage).mockImplementation(((type: string, handler: Handler) => {
    handlers[type] = handler;
    return () => {};
  }) as never);
  registerPageSession();
});

const top = { tab: { id: 7, url: 'https://stitch.example/loop' }, frameId: 0 };
const frame = { tab: { id: 7, url: 'https://stitch.example/loop' }, frameId: 3 };
const origin = 'https://stitch.example';

it('tells every frame of the tab when the top document changes', async () => {
  await handlers.setTabPageTranslation({ data: { enabled: true, origin }, sender: top });
  expect(sendMessage).toHaveBeenCalledWith('pageTranslationChanged', undefined, 7);
  expect(await handlers.getTabPageTranslation({ data: undefined, sender: top })).toEqual({ enabled: true, origin });
});

it('a quiet write updates the record without telling the frames', async () => {
  await handlers.setTabPageTranslation({ data: { enabled: false, origin, quiet: true }, sender: top });
  expect(sendMessage).not.toHaveBeenCalled();
  expect(await handlers.getTabPageTranslation({ data: undefined, sender: top })).toEqual({ enabled: false, origin });
});

it('ignores state writes from sub-frames', async () => {
  await handlers.setTabPageTranslation({ data: { enabled: true, origin: 'https://forms.example' }, sender: frame });
  expect(sendMessage).not.toHaveBeenCalled();
  expect(await handlers.getTabPageTranslation({ data: undefined, sender: top })).toBeNull();
});

it("answers a sub-frame with the top frame's live state, not the remembered one", async () => {
  // Remembered as on (a restore intent), but the top declined to restore it.
  await handlers.setTabPageTranslation({ data: { enabled: true, origin }, sender: top });
  vi.mocked(sendMessage).mockResolvedValueOnce({ enabled: false, freshSince: 42 } as never);
  expect(await handlers.getFramePageTranslation({ data: undefined, sender: frame })).toEqual({
    enabled: false,
    freshSince: 42,
  });
  expect(sendMessage).toHaveBeenLastCalledWith('getPageTranslationState', undefined, { tabId: 7, frameId: 0 });
});

it('keeps sub-frames idle while the top frame cannot answer', async () => {
  vi.mocked(sendMessage).mockRejectedValueOnce(new Error('Receiving end does not exist.'));
  expect(await handlers.getFramePageTranslation({ data: undefined, sender: frame })).toEqual({ enabled: false });
});

it('answers a sender without a tab as off', async () => {
  expect(await handlers.getFramePageTranslation({ data: undefined, sender: {} })).toEqual({ enabled: false });
  expect(sendMessage).not.toHaveBeenCalled();
});
