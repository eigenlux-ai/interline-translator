// @vitest-environment happy-dom
/** Settings that save on change say so when the write is refused, instead of silently snapping back. */
import type { ReactElement } from 'react';
import { MantineProvider } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { act, cleanup, fireEvent, render, within, type RenderResult } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { interlineTheme } from '@/react-app/managers/VisualManager/theme';
import type { Config } from '@/data/models';
import { m } from '@/paraglide/messages.js';
import { defaultConfig } from '@/services/config/schema';
import GeneralSettings from './GeneralSettings';
import GlossarySettings from './GlossarySettings';
import PromptStyleSettings from './PromptStyleSettings';
import SiteSettings from './SiteSettings';

vi.mock('@mantine/notifications', () => ({ notifications: { show: vi.fn() } }));
vi.mock('@/react-app/managers/VisualManager/context', () => ({
  useVisual: () => ({ colorScheme: 'auto', setColorScheme: refuse }),
}));
vi.mock('@/services/detect/model', () => ({ detectorStatus: async () => 'available', downloadDetectorModel: vi.fn() }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const refuse = vi.fn(() => Promise.reject(new Error('storage full')));
function config(): Config {
  const value = defaultConfig();
  value.glossary = [{ id: 'one', name: 'Terms', enabled: true, entries: [] }];
  return value;
}
const click = (role: string, name: string) => (view: RenderResult) => fireEvent.click(view.getByRole(role, { name }));

it.each<[string, () => ReactElement, (view: RenderResult) => void]>([
  [
    'General',
    () => <GeneralSettings config={config()} onPatch={refuse} />,
    click('switch', m.settings_rich_text_label()),
  ],
  [
    'Color scheme',
    () => <GeneralSettings config={config()} onPatch={vi.fn()} />,
    click('radio', m.settings_appearance_dark()),
  ],
  ['Sites', () => <SiteSettings config={config()} onSave={refuse} />, click('radio', m.site_mode_never())],
  [
    'Glossary',
    () => <GlossarySettings config={config()} onSave={refuse} />,
    click('switch', m.glossary_set_enabled_aria({ name: 'Terms' })),
  ],
  [
    'style selection',
    () => (
      <PromptStyleSettings
        config={{ ...config(), prompt: { ...config().prompt, activeStyleId: 'x' } }}
        onSave={refuse}
      />
    ),
    (view) => fireEvent.click(view.getAllByRole('radio')[1]),
  ],
])('%s reports a refused save once', async (_, page, change) => {
  const view = render(
    <MantineProvider env="test" theme={interlineTheme}>
      {page()}
    </MantineProvider>
  );
  await act(async () => change(view));
  expect(refuse).toHaveBeenCalledOnce();
  expect(notifications.show).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      id: 'save-failed',
      color: 'danger',
      message: m.backup_save_failed({ error: 'storage full' }),
    })
  );
});

it('keeps a style whose save was refused open for another try', async () => {
  const view = render(
    <MantineProvider env="test" theme={interlineTheme}>
      <PromptStyleSettings config={config()} onSave={refuse} />
    </MantineProvider>
  );
  fireEvent.click(view.getByRole('button', { name: m.styles_new() }));
  const editor = () => within(view.getByRole('dialog'));
  const type = (name: string, value: string) =>
    fireEvent.change(editor().getByRole('textbox', { name }), { target: { value } });
  type(m.styles_name_label(), 'Mine');
  type(m.styles_directives_label(), 'Be brief.');
  await act(async () => fireEvent.click(editor().getByRole('button', { name: m.styles_save() })));
  expect(notifications.show).toHaveBeenCalledOnce();
  expect(editor().getByDisplayValue('Be brief.')).toBeTruthy();
});
