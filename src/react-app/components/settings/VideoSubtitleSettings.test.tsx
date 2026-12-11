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
  it.each([true, false])(
    'keeps all pending writes busy and only reports the newest (oldest first: %s)',
    async (oldestFirst) => {
      const older = Promise.withResolvers<void>();
      const newer = Promise.withResolvers<void>();
      gateway.patchVideoSubtitles.mockReturnValueOnce(older.promise).mockReturnValueOnce(newer.promise);
      const view = render(
        <MantineProvider>
          <VideoSubtitleSettings config={defaultConfig()} onOpenCache={() => {}} />
        </MantineProvider>
      );
      const reset = view.getByRole('button', { name: m.video_subtitles_reset() });
      fireEvent.click(view.getByRole('switch', { name: m.video_subtitles_enabled() }));
      fireEvent.click(view.getByRole('switch', { name: 'YouTube' }));
      const failNewer = () => newer.reject(new Error('storage full'));
      const expected = m.video_subtitles_action_failed({
        action: m.video_subtitles_save_settings(),
        error: 'storage full',
      });

      await act(async () => (oldestFirst ? older.resolve() : failNewer()));
      expect(reset).toHaveProperty('disabled', true);
      expect(view.queryByRole('status')?.textContent).toBe(oldestFirst ? undefined : expected);
      await act(async () => (oldestFirst ? failNewer() : older.resolve()));
      expect(reset).toHaveProperty('disabled', false);
      expect(view.getByRole('status').textContent).toBe(expected);
    }
  );

  it('compiles only the action-specific subtitle failure messages', () => {
    expect(m).not.toHaveProperty('video_subtitles_operation_failed');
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
