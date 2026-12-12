// @vitest-environment happy-dom
import { MantineProvider, Popover } from '@mantine/core';
import { act, cleanup, fireEvent, render, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendMessage } from '@/core/messaging';
import type { CacheConfig, Config } from '@/data/models';
import { m } from '@/paraglide/messages';
import { getLocale, locales } from '@/paraglide/runtime';
import { defaultConfig } from '@/services/config/schema';
import CacheSettings from './CacheSettings';

vi.mock('@/core/messaging', () => ({ sendMessage: vi.fn() }));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

async function renderPage(cache?: Partial<CacheConfig>) {
  const config: Config = { ...defaultConfig(), cache: { ...defaultConfig().cache, ...cache } };
  const onPatch = vi.fn(async () => {});
  let view!: ReturnType<typeof render>;
  await act(async () => {
    view = render(
      <MantineProvider
        env="test"
        theme={{ components: { Popover: Popover.extend({ defaultProps: { hideDetached: false } }) } }}
      >
        <CacheSettings config={config} onPatch={onPatch} />
      </MantineProvider>
    );
  });
  return { view, onPatch };
}

describe('cache settings', () => {
  it('shows counts and clears only the chosen namespace', async () => {
    const request = vi
      .mocked(sendMessage)
      .mockResolvedValueOnce({ page: 12, subtitle: 3 })
      .mockResolvedValueOnce({ page: 0, subtitle: 3 });
    const { view } = await renderPage();
    expect(request).toHaveBeenCalledWith('getCacheStats', undefined);
    expect(view.getByTestId('cache-count-page').textContent).toBe(m.cache_entries({ count: '12' }));
    expect(view.getByTestId('cache-count-subtitle').textContent).toBe(m.cache_entries({ count: '3' }));
    expect(view.getByRole('button', { name: `${m.cache_clear()} ${m.cache_subtitle_title()}` })).toBeTruthy();
    await act(async () => {
      fireEvent.click(view.getByRole('button', { name: `${m.cache_clear()} ${m.cache_page_title()}` }));
    });
    expect(request).toHaveBeenLastCalledWith('clearTranslationCache', 'page');
    expect(view.getByTestId('cache-count-page').textContent).toBe(m.cache_entries({ count: '0' }));
    expect(view.getByRole('status').textContent).toBe(m.cache_cleared());
  });

  it('toggles clear-all confirmation and keeps it open through a pending clear', async () => {
    const clear = Promise.withResolvers<{ page: number; subtitle: number }>();
    vi.mocked(sendMessage).mockResolvedValueOnce({ page: 2, subtitle: 3 }).mockReturnValueOnce(clear.promise);
    const { view } = await renderPage();
    const trigger = view.getByRole('button', { name: m.cache_clear_all() });
    fireEvent.click(trigger);
    expect(view.getByRole('dialog')).toBeTruthy();
    fireEvent.click(trigger);
    expect(view.queryByRole('dialog')).toBeNull();
    fireEvent.click(trigger);
    const dialog = view.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: m.cache_clear_all() }));
    fireEvent.keyDown(dialog, { key: 'Escape' });
    fireEvent.mouseDown(view.container);
    expect(view.getByRole('dialog')).toBe(dialog);
    expect(within(dialog).getByRole('button', { name: m.common_cancel() })).toHaveProperty('disabled', true);
    await act(async () => clear.resolve({ page: 0, subtitle: 0 }));
    expect(view.queryByRole('dialog')).toBeNull();
  });

  it('reports a failed clear', async () => {
    vi.mocked(sendMessage)
      .mockResolvedValueOnce({ page: 1, subtitle: 1 })
      .mockRejectedValueOnce(new Error('Unauthorized cache request'));
    const { view } = await renderPage();
    const trigger = view.getByRole('button', { name: m.cache_clear_all() });
    fireEvent.click(trigger);
    const cancel = within(await view.findByRole('dialog')).getByRole('button', { name: m.common_cancel() });
    await waitFor(() => expect(document.activeElement).toBe(cancel));
    fireEvent.click(cancel);
    await waitFor(() => expect(document.activeElement).toBe(trigger));
    expect(sendMessage).not.toHaveBeenCalledWith('clearTranslationCache', 'all');
    fireEvent.click(trigger);
    const confirm = within(await view.findByRole('dialog')).getByRole('button', { name: m.cache_clear_all() });
    await act(async () => {
      fireEvent.click(confirm);
      fireEvent.click(confirm);
    });
    expect(vi.mocked(sendMessage).mock.calls.filter(([type]) => type === 'clearTranslationCache')).toHaveLength(1);
    expect(sendMessage).toHaveBeenLastCalledWith('clearTranslationCache', 'all');
    expect(view.getByRole('status').textContent).toBe(m.cache_failed({ error: 'Unauthorized cache request' }));
  });

  it('documents both renewal intervals in every locale', () => {
    for (const locale of locales) {
      const note = m.cache_note_renew({}, { locale });
      expect(note).toContain('24');
      expect(note).toContain('12');
    }
  });

  it('describes the active expiry rule and greys out the policy when the cache is off', async () => {
    vi.mocked(sendMessage).mockResolvedValue({ page: 0, subtitle: 0 });
    const renew = await renderPage();
    expect(renew.view.getByTestId('cache-policy-note').textContent).toBe(m.cache_note_renew());
    cleanup();
    const fixed = await renderPage({ renewOnHit: false });
    expect(fixed.view.getByTestId('cache-policy-note').textContent).toBe(m.cache_note_fixed());
    cleanup();
    const off = await renderPage({ enabled: false });
    expect(off.view.getByTestId('cache-policy-note').textContent).toBe(m.cache_note_off());
    expect(off.view.getByLabelText(m.cache_fixed())).toHaveProperty('disabled', true);
    expect(off.view.getByLabelText(m.cache_duration_days({ days: 7 }))).toHaveProperty('disabled', true);
  });

  it('offers save and discard only while the policy form has unsaved edits', async () => {
    vi.mocked(sendMessage).mockResolvedValue({ page: 0, subtitle: 0 });
    const { view, onPatch } = await renderPage();
    expect(view.queryByRole('button', { name: m.cache_save() })).toBeNull();
    fireEvent.click(view.getByLabelText(m.cache_fixed()));
    expect(view.getByTestId('cache-policy-note').textContent).toBe(m.cache_note_fixed());
    fireEvent.click(view.getByRole('button', { name: m.cache_discard() }));
    expect(view.queryByRole('button', { name: m.cache_save() })).toBeNull();
    expect(view.getByTestId('cache-policy-note').textContent).toBe(m.cache_note_renew());
    expect(onPatch).not.toHaveBeenCalled();
  });

  it('saves a change that deletes nothing without asking, then applies it', async () => {
    vi.mocked(sendMessage).mockResolvedValue({ page: 4, subtitle: 1 });
    const { view, onPatch } = await renderPage();
    fireEvent.click(view.getByLabelText(m.cache_fixed()));
    fireEvent.click(view.getByLabelText(m.cache_duration_days({ days: 90 })));
    await act(async () => {
      fireEvent.click(view.getByRole('button', { name: m.cache_save() }));
    });
    expect(onPatch).toHaveBeenCalledWith({ cache: { enabled: true, ttlDays: 90, renewOnHit: false } });
    expect(sendMessage).not.toHaveBeenCalledWith('previewCachePolicy', expect.anything());
    expect(sendMessage).toHaveBeenLastCalledWith('applyCachePolicy', undefined);
    expect(view.getByRole('status').textContent).toBe(m.cache_saved());
  });

  it('names how many entries turning the cache off deletes before saving', async () => {
    vi.mocked(sendMessage).mockImplementation((async (type: string) =>
      type === 'previewCachePolicy' ? 1234 : { page: 0, subtitle: 0 }) as never);
    const { view, onPatch } = await renderPage();
    fireEvent.click(view.getByRole('switch', { name: m.cache_enabled() }));
    await act(async () => {
      fireEvent.click(view.getByRole('button', { name: m.cache_save() }));
    });
    expect(sendMessage).toHaveBeenCalledWith('previewCachePolicy', { enabled: false, ttlDays: 30, renewOnHit: true });
    expect(view.getByText(m.cache_confirm_off())).toBeTruthy();
    expect(view.getByTestId('cache-confirm-count').textContent).toBe(
      m.cache_confirm_count({ count: (1234).toLocaleString(getLocale()) })
    );
    expect(onPatch).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(view.getByRole('button', { name: m.cache_confirm_action() }));
    });
    expect(onPatch).toHaveBeenCalledWith({ cache: { enabled: false, ttlDays: 30, renewOnHit: true } });
    expect(sendMessage).toHaveBeenLastCalledWith('applyCachePolicy', undefined);
  });

  it('keeps the saved policy when the deletion is cancelled', async () => {
    vi.mocked(sendMessage).mockImplementation((async (type: string) =>
      type === 'previewCachePolicy' ? 5 : { page: 5, subtitle: 0 }) as never);
    const { view, onPatch } = await renderPage();
    fireEvent.click(view.getByLabelText(m.cache_duration_days({ days: 7 })));
    await act(async () => {
      fireEvent.click(view.getByRole('button', { name: m.cache_save() }));
    });
    expect(view.getByText(m.cache_confirm_shorten())).toBeTruthy();
    await act(async () => {
      fireEvent.click(view.getByRole('button', { name: m.common_cancel() }));
    });
    expect(onPatch).not.toHaveBeenCalled();
    expect(view.getByRole('button', { name: m.cache_save() })).toBeTruthy();
  });

  it('validates a custom day count before it can be saved', async () => {
    vi.mocked(sendMessage).mockResolvedValue({ page: 0, subtitle: 0 });
    const { view, onPatch } = await renderPage();
    expect(view.queryByLabelText(m.cache_custom_days())).toBeNull();
    fireEvent.click(view.getByLabelText(m.cache_duration_custom()));
    const input = view.getByLabelText(m.cache_custom_days());
    fireEvent.change(input, { target: { value: '400' } });
    expect(view.getByText(m.cache_days_error())).toBeTruthy();
    expect(view.getByRole('button', { name: m.cache_save() })).toHaveProperty('disabled', true);
    fireEvent.change(input, { target: { value: '120' } });
    await act(async () => {
      fireEvent.click(view.getByRole('button', { name: m.cache_save() }));
    });
    expect(onPatch).toHaveBeenCalledWith({ cache: { enabled: true, ttlDays: 120, renewOnHit: true } });
  });
});
