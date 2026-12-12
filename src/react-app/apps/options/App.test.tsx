// @vitest-environment happy-dom
import { MantineProvider } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { m } from '@/paraglide/messages.js';
import { defaultConfig } from '@/services/config/schema';
import OptionsApp from './App';

vi.mock('@/react-app/hooks/useConfig', () => ({ useConfig: () => ({ config: defaultConfig() }) }));
vi.mock('@/core/messaging', () => ({ sendMessage: vi.fn(async () => ({ page: 1, subtitle: 1 })) }));
vi.mock('@mantine/notifications', () => ({ notifications: { show: vi.fn() } }));
vi.mock('@/react-app/components/settings/GeneralSettings', () => ({ default: () => null }));
afterEach(cleanup);

it('distinguishes cache drafts from autosaved settings and reports discarded edits', async () => {
  const view = render(
    <MantineProvider env="test">
      <OptionsApp />
    </MantineProvider>
  );
  expect(view.getByText(m.options_footer_autosave())).toBeTruthy();
  await act(async () => {
    fireEvent.click(view.getByText(m.options_nav_cache()));
  });
  expect(view.queryByText(m.options_footer_autosave())).toBeNull();
  fireEvent.click(view.getByRole('switch', { name: m.cache_enabled() }));
  expect(view.getByText(m.cache_edit_pending())).toBeTruthy();
  fireEvent.click(view.getByText(m.cache_discard()));
  expect(view.queryByText(m.cache_edit_pending())).toBeNull();
  fireEvent.click(view.getByRole('switch', { name: m.cache_enabled() }));
  fireEvent.click(view.getByText(m.options_nav_general()));
  expect(notifications.show).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ message: m.provider_edits_discarded({ name: m.cache_title() }) })
  );
});
