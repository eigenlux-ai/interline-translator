// @vitest-environment happy-dom
import { MantineProvider, Popover } from '@mantine/core';
import { act, cleanup, fireEvent, render, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Config } from '@/data/models';
import { m } from '@/paraglide/messages.js';
import { defaultConfig } from '@/services/config/schema';
import PromptStyleSettings from './PromptStyleSettings';

afterEach(cleanup);

function page(config: Config, onSave: (next: Config) => void | Promise<void>) {
  return (
    <MantineProvider
      env="test"
      theme={{ components: { Popover: Popover.extend({ defaultProps: { hideDetached: false } }) } }}
    >
      <PromptStyleSettings config={config} onSave={onSave} />
    </MantineProvider>
  );
}

it('focuses the invalid template and acknowledges only the stored revision', async () => {
  const config = defaultConfig();
  config.prompt.expert = { single: { user: '{text}' } };
  let finish!: () => void;
  const save = vi.fn(
    (_next: Config) =>
      new Promise<void>((resolve) => {
        finish = resolve;
      })
  );
  const view = render(page(config, save));
  const field = () => view.getByRole('textbox', { name: m.expert_single_user_label({ text: '{text}' }) });
  fireEvent.change(field(), { target: { value: 'missing marker' } });
  fireEvent.click(view.getByRole('button', { name: m.expert_save() }));
  await waitFor(() => expect(document.activeElement).toBe(field()));
  expect(field().getAttribute('aria-invalid')).toBe('true');
  expect(document.getElementById(field().getAttribute('aria-describedby')!)?.textContent).toBe(
    m.expert_error_single_text({ text: '{text}' })
  );
  expect(save).not.toHaveBeenCalled();

  fireEvent.change(field(), { target: { value: 'Translate {text}' } });
  fireEvent.click(view.getByRole('button', { name: m.expert_save() }));
  view.rerender(page(save.mock.calls[0][0], save));
  expect(view.queryByText(m.expert_saved())).toBeNull();
  await act(async () => finish());
  expect(view.getByRole('status').textContent).toBe(m.expert_saved());
  fireEvent.change(field(), { target: { value: 'Updated {text}' } });
  expect(view.queryByText(m.expert_saved())).toBeNull();
});

it('keeps templates on cancel and clears them only after confirmation', async () => {
  const config = defaultConfig();
  config.prompt.expert = { single: { system: 'My prompt' } };
  const save = vi.fn();
  const view = render(page(config, save));
  const open = () => fireEvent.click(view.getByRole('button', { name: m.expert_reset() }));
  open();
  fireEvent.click(within(view.getByRole('dialog')).getByRole('button', { name: m.common_cancel() }));
  expect(save).not.toHaveBeenCalled();
  expect(view.getByDisplayValue('My prompt')).toBeTruthy();
  open();
  await act(async () =>
    fireEvent.click(within(view.getByRole('dialog')).getByRole('button', { name: m.expert_reset() }))
  );
  expect(save.mock.calls[0][0].prompt.expert).toBeUndefined();
});

it('returns focus to the section when a confirmed style deletion removes its trigger', async () => {
  const config = defaultConfig();
  config.prompt.styles = [{ id: 'my-style', name: 'Travel', directives: 'Write clearly.' }];
  config.prompt.activeStyleId = 'my-style';
  const save = vi.fn();
  const view = render(page(config, save));
  expect(view.getByRole('radiogroup', { name: m.styles_section_title() })).toBeTruthy();
  fireEvent.click(view.getByRole('button', { name: m.styles_delete() }));
  const message = m.styles_delete_confirm({ name: 'Travel' });
  const dialog = within(view.getByRole('dialog', { description: message }));
  expect(dialog.getByText(message)).toBeTruthy();
  expect(save).not.toHaveBeenCalled();
  await act(async () => fireEvent.click(dialog.getByRole('button', { name: m.styles_delete() })));
  const next = save.mock.calls[0][0];
  expect(next.prompt.styles).toEqual([]);
  expect(next.prompt.activeStyleId).toBeUndefined();
  view.rerender(page(next, save));
  await waitFor(() =>
    expect(document.activeElement).toBe(view.getByRole('heading', { name: m.styles_section_title() }))
  );
});

it('offers no variables in the style editor, whose text is sent as written', () => {
  const view = render(page(defaultConfig(), vi.fn()));
  fireEvent.click(view.getByRole('button', { name: m.styles_new() }));
  const editor = within(view.getByRole('dialog'));
  expect(editor.getByRole('textbox', { name: m.styles_directives_label() })).toBeTruthy();
  expect(editor.queryByRole('button', { name: /\{\w+\}/ })).toBeNull();
});

it('shows and hides the expert templates without changing the saved ones', () => {
  const config = defaultConfig();
  config.prompt.expert = { single: { system: 'My prompt' } };
  const save = vi.fn();
  const view = render(page(config, save));
  expect(view.queryByRole('switch')).toBeNull();
  const toggle = view.getByRole('button', { name: m.expert_toggle() });
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  fireEvent.click(toggle);
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(save).not.toHaveBeenCalled();
});

it('keeps the expert templates folded until there are saved ones', () => {
  const view = render(page(defaultConfig(), vi.fn()));
  expect(view.getByRole('button', { name: m.expert_toggle() }).getAttribute('aria-expanded')).toBe('false');
});
