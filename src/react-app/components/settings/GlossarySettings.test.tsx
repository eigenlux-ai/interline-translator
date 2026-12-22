// @vitest-environment happy-dom
import { MantineProvider, Popover } from '@mantine/core';
import { act, cleanup, fireEvent, render, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Config } from '@/data/models';
import { m } from '@/paraglide/messages.js';
import { defaultConfig } from '@/services/config/schema';
import GlossarySettings from './GlossarySettings';

afterEach(cleanup);

it('keeps search editable below the threshold and separates enabling, opening and deleting a set', async () => {
  const config = defaultConfig();
  const entries = Array.from({ length: 6 }, (_, i) => ({ source: 'Item ' + i, target: String(i) }));
  config.glossary = [{ id: 'one', name: 'My glossary', enabled: true, entries }];
  const save = vi.fn();
  const page = (value: Config) => (
    <MantineProvider
      env="test"
      theme={{ components: { Popover: Popover.extend({ defaultProps: { hideDetached: false } }) } }}
    >
      <GlossarySettings config={value} onSave={save} />
    </MantineProvider>
  );
  const view = render(page(config));
  const toggle = view.getByRole('switch', { name: m.glossary_set_enabled_aria({ name: 'My glossary' }) });
  expect(toggle.closest('button')).toBeNull();
  fireEvent.click(toggle);
  expect(save.mock.calls[0][0].glossary[0].enabled).toBe(false);
  const header = view.getByRole('button', { name: /My glossary/ });
  expect(header.getAttribute('aria-expanded')).toBe('false');
  fireEvent.click(header);
  const search = await view.findByRole('searchbox', { name: m.glossary_search_label() });
  const status = view.getByRole('status');
  expect(status.textContent).toBe('');
  fireEvent.change(search, { target: { value: 'Item 5' } });
  fireEvent.click(view.getByRole('button', { name: m.glossary_remove_aria({ term: 'Item 5' }) }));
  const next = save.mock.calls[1][0];
  view.rerender(page(next));
  expect(view.getByRole('cell', { name: m.glossary_search_empty({ query: 'Item 5' }) })).toBeTruthy();
  for (const query of ['xyz', 'xyza', 'xyzab']) {
    fireEvent.change(search, { target: { value: query } });
    expect(view.getByRole('status')).toBe(status);
    expect(status.textContent).toBe('');
  }
  await waitFor(() => expect(status.textContent).toBe(m.glossary_search_empty({ query: 'xyzab' })));
  fireEvent.change(search, { target: { value: '' } });
  expect(status.textContent).toBe('');
  expect(view.getByRole('button', { name: m.glossary_remove_aria({ term: 'Item 4' }) })).toBeTruthy();

  fireEvent.click(view.getByRole('button', { name: m.glossary_set_delete() }));
  const dialog = within(view.getByRole('dialog'));
  expect(dialog.getByText(m.glossary_set_delete_confirm({ name: 'My glossary', count: 5 }))).toBeTruthy();
  expect(save).toHaveBeenCalledTimes(2);
  await act(async () => fireEvent.click(dialog.getByRole('button', { name: m.glossary_set_delete() })));
  expect(save.mock.calls[2][0].glossary).toEqual([]);
});

it('adds sets and entries on Enter, but not on the Enter that commits an IME composition', () => {
  const config = defaultConfig();
  config.glossary = [{ id: 'one', name: 'My glossary', enabled: true, entries: [] }];
  const save = vi.fn();
  const view = render(
    <MantineProvider env="test">
      <GlossarySettings config={config} onSave={save} />
    </MantineProvider>
  );
  fireEvent.click(view.getByRole('button', { name: /My glossary/ }));
  const field = (name: string) => view.getAllByRole('textbox', { name, hidden: true })[0];
  const type = (name: string, value: string) => fireEvent.change(field(name), { target: { value } });
  /** Safari ends the composition first, leaving only keyCode 229 on the Enter. */
  const composing = [{ isComposing: true }, { keyCode: 229 }];
  const enter = (name: string, init = {}) => fireEvent.keyDown(field(name), { key: 'Enter', ...init });

  type(m.glossary_set_name_label(), '术语');
  type(m.glossary_source_label(), 'Pod');
  type(m.glossary_target_label(), '容器');
  type(m.glossary_note_label(), '组');
  for (const name of [m.glossary_set_name_label(), m.glossary_target_label(), m.glossary_note_label()])
    for (const init of composing) enter(name, init);
  expect(save).not.toHaveBeenCalled();

  enter(m.glossary_note_label());
  expect(save.mock.calls[0][0].glossary[0].entries).toEqual([{ source: 'Pod', target: '容器', note: '组' }]);
  enter(m.glossary_set_name_label());
  expect(save.mock.calls[1][0].glossary[1].name).toBe('术语');
});
