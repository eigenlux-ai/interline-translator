import { fakeBrowser } from 'wxt/testing/fake-browser';
import { MantineProvider } from '@mantine/core';
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { m } from '@/paraglide/messages';
import { defaultConfig } from '@/services/config/schema';
import GeneralSettings from './GeneralSettings';

vi.mock('@/react-app/managers/VisualManager/context', () => ({
  useVisual: () => ({ colorScheme: 'light', setColorScheme: vi.fn() }),
}));
vi.mock('@/services/detect/model', () => ({
  detectorStatus: async () => 'unavailable',
  downloadDetectorModel: vi.fn(),
}));
vi.mock('./StylePreview', () => ({ default: () => null, FontPreview: () => null }));
afterEach(cleanup);

it('lets a Dutch browser switch away from Dutch and select it again', async () => {
  vi.mocked(fakeBrowser.i18n.getUILanguage).mockReturnValue('nl-NL');
  const onPatch = vi.fn();
  const renderSettings = (target: string) => (
    <MantineProvider env="test">
      <GeneralSettings config={defaultConfig(target)} onPatch={onPatch} />
    </MantineProvider>
  );
  const view = render(renderSettings('nl'));
  await act(async () => fireEvent.click(view.getByRole('combobox', { name: m.settings_target_label() })));
  await act(async () =>
    fireEvent.click(
      within(view.getByRole('listbox', { name: m.settings_target_label() })).getByRole('option', {
        name: 'English',
      })
    )
  );
  expect(onPatch).toHaveBeenLastCalledWith({ translate: { ...defaultConfig('nl').translate, target: 'en' } });
  view.rerender(renderSettings('en'));
  await act(async () => fireEvent.click(view.getByRole('combobox', { name: m.settings_target_label() })));
  await act(async () =>
    fireEvent.click(
      within(view.getByRole('listbox', { name: m.settings_target_label() })).getByRole('option', {
        name: 'Nederlands',
      })
    )
  );
  expect(onPatch).toHaveBeenLastCalledWith({ translate: { ...defaultConfig('en').translate, target: 'nl' } });
});

it('keeps an unusable default engine visible, labelled with why', () => {
  const config = defaultConfig('en');
  config.providers.push({
    id: 'oai',
    kind: 'openai',
    label: 'My OpenAI',
    apiKeys: [],
    model: 'm',
    enabled: false,
    draft: true,
  });
  config.translate.defaultProviderId = 'oai';
  const view = render(
    <MantineProvider env="test">
      <GeneralSettings config={config} onPatch={vi.fn()} />
    </MantineProvider>
  );
  const picker = view.getByRole('combobox', { name: m.settings_default_provider() }) as HTMLInputElement;
  expect(picker.value).toBe(`My OpenAI (${m.provider_badge_draft()})`);
});

it('links the visible switch labels and names the display and appearance groups', () => {
  const config = defaultConfig();
  const onPatch = vi.fn();
  const view = render(
    <MantineProvider env="test">
      <GeneralSettings config={config} onPatch={onPatch} />
    </MantineProvider>
  );
  const control = view.getByRole('switch', { name: m.settings_page_context_label() });
  expect(document.getElementById(control.getAttribute('aria-describedby')!)?.textContent).toBe(
    m.settings_page_context_desc()
  );
  fireEvent.click(view.getByText(m.settings_page_context_label()));
  expect(onPatch).toHaveBeenLastCalledWith({
    translate: { ...config.translate, pageContext: !config.translate.pageContext },
  });
  expect(view.getByRole('radiogroup', { name: m.display_label() })).toBeTruthy();
  expect(view.getByRole('radiogroup', { name: m.settings_appearance_title() })).toBeTruthy();
});
