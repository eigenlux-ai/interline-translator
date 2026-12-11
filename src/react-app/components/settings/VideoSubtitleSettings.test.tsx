// @vitest-environment happy-dom
import { MantineProvider } from '@mantine/core';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendMessage } from '@/core/messaging';
import { m } from '@/paraglide/messages';
import { defaultConfig } from '@/services/config/schema';
import VideoSubtitleSettings from './VideoSubtitleSettings';

const gateway = vi.hoisted(() => ({
  patchVideoSubtitles: vi.fn(async () => {}),
  resetVideoSubtitles: vi.fn(async () => {}),
}));
vi.mock('@/services/config/public', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/config/public')>()),
  getConfigService: () => gateway,
}));
vi.mock('@/core/messaging', () => ({ sendMessage: vi.fn() }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('video subtitle settings', () => {
  it('writes only the edited appearance field and resets only subtitle preferences', async () => {
    const view = render(
      <MantineProvider>
        <VideoSubtitleSettings config={defaultConfig()} onOpenCache={() => {}} />
      </MantineProvider>
    );
    await act(async () => {
      fireEvent.change(view.getByLabelText(m.video_subtitles_font()), { target: { value: '30' } });
    });
    expect(view.getByRole('status').textContent).toBe(m.video_subtitles_preferences_saved());
    expect(gateway.patchVideoSubtitles).toHaveBeenLastCalledWith({ appearance: { fontSize: 30 } });
    await act(async () => {
      fireEvent.click(view.getByRole('button', { name: m.video_subtitles_reset() }));
    });
    expect(gateway.resetVideoSubtitles).toHaveBeenCalledOnce();
    expect(view.getByRole('status').textContent).toBe(m.video_subtitles_saved());
  });
  it('opens the cache page instead of clearing in place', async () => {
    const onOpenCache = vi.fn();
    const view = render(
      <MantineProvider>
        <VideoSubtitleSettings config={defaultConfig()} onOpenCache={onOpenCache} />
      </MantineProvider>
    );
    fireEvent.click(view.getByRole('button', { name: m.video_subtitles_manage_cache() }));
    expect(onOpenCache).toHaveBeenCalledOnce();
    expect(sendMessage).not.toHaveBeenCalled();
  });
});
