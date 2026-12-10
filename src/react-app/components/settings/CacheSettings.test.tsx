// @vitest-environment happy-dom
import { MantineProvider } from '@mantine/core';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendMessage } from '@/core/messaging';
import { m } from '@/paraglide/messages';
import CacheSettings from './CacheSettings';

vi.mock('@/core/messaging', () => ({ sendMessage: vi.fn() }));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

async function renderPage() {
  let view!: ReturnType<typeof render>;
  await act(async () => {
    view = render(
      <MantineProvider>
        <CacheSettings />
      </MantineProvider>
    );
  });
  return view;
}

describe('cache settings', () => {
  it('shows counts and clears only the chosen namespace', async () => {
    const request = vi
      .mocked(sendMessage)
      .mockResolvedValueOnce({ page: 12, subtitle: 3 })
      .mockResolvedValueOnce({ page: 0, subtitle: 3 });
    const view = await renderPage();
    expect(request).toHaveBeenCalledWith('getCacheStats', undefined);
    expect(view.getByTestId('cache-count-page').textContent).toBe(m.cache_entries({ count: '12' }));
    expect(view.getByTestId('cache-count-subtitle').textContent).toBe(m.cache_entries({ count: '3' }));
    await act(async () => {
      fireEvent.click(view.getAllByRole('button', { name: m.cache_clear() })[0]);
    });
    expect(request).toHaveBeenLastCalledWith('clearTranslationCache', 'page');
    expect(view.getByTestId('cache-count-page').textContent).toBe(m.cache_entries({ count: '0' }));
    expect(view.getByRole('status').textContent).toBe(m.cache_cleared());
  });

  it('reports a failed clear', async () => {
    vi.mocked(sendMessage)
      .mockResolvedValueOnce({ page: 1, subtitle: 1 })
      .mockRejectedValueOnce(new Error('Unauthorized cache request'));
    const view = await renderPage();
    await act(async () => {
      fireEvent.click(view.getByRole('button', { name: m.cache_clear_all() }));
    });
    expect(sendMessage).toHaveBeenLastCalledWith('clearTranslationCache', 'all');
    expect(view.getByRole('status').textContent).toBe(m.cache_failed());
  });
});
