// @vitest-environment happy-dom
/**
 * Importing replaces the whole config. When that would erase saved API keys,
 * custom headers or address query strings, the preview counts the engines and
 * the import waits for a confirmation that names them.
 */
import { MantineProvider, Popover } from '@mantine/core';
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { sendMessage } from '@/core/messaging';
import type { Config, ProviderConfig } from '@/data/models';
import { m } from '@/paraglide/messages.js';
import { defaultConfig } from '@/services/config/schema';
import BackupSettings, { exportableConfig } from './BackupSettings';

vi.mock('@/core/messaging', () => ({ sendMessage: vi.fn() }));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

const engine = (id: string, patch: Partial<ProviderConfig> = {}): ProviderConfig => ({
  id,
  label: `Engine ${id}`,
  kind: 'openai-compatible',
  apiKeys: [],
  model: 'm',
  enabled: true,
  ...patch,
});
const withEngines = (...providers: ProviderConfig[]): Config => {
  const config = defaultConfig();
  return { ...config, providers: [...config.providers, ...providers] };
};

async function preview(local: Config, incoming: Config) {
  const onSave = vi.fn<(next: Config) => Promise<void>>().mockResolvedValue(undefined);
  const ui = (config: Config) => (
    <MantineProvider
      env="test"
      theme={{ components: { Popover: Popover.extend({ defaultProps: { hideDetached: false } }) } }}
    >
      <BackupSettings config={config} onSave={onSave} />
    </MantineProvider>
  );
  const view = render(ui(local));
  const file = new File([JSON.stringify(incoming)], 'backup.json');
  fireEvent.change(view.container.querySelector('input[type=file]')!, { target: { files: [file] } });
  await view.findByText(m.backup_apply_import());
  const click = (name: string) => act(async () => void fireEvent.click(view.getByRole('button', { name })));
  return {
    view,
    onSave,
    click,
    setLocal: (config: Config) => view.rerender(ui(config)),
    dialog: () => view.queryByRole('dialog', { description: new RegExp(m.backup_import_loss_confirm_text()) }),
  };
}

it.each<[string, Partial<ProviderConfig>]>([
  ['API key', { apiKeys: ['sk-1'] }],
  ['custom header', { extraHeaders: { Authorization: 'Bearer 1' } }],
  ['address query', { baseURL: 'https://gw.example/v1?token=1' }],
])('a default export warns before erasing a saved %s', async (_, secret) => {
  const local = withEngines(engine('a', secret), engine('plain'));
  const { view, onSave, click, dialog } = await preview(local, exportableConfig(local));
  expect(view.getByText(m.backup_import_replaces())).toBeTruthy();
  expect(view.getByText(m.backup_import_loss_count({ count: 1 }))).toBeTruthy();

  await click(m.backup_apply_import());
  expect(onSave).not.toHaveBeenCalled();
  expect(within(dialog()!).getByText('Engine a')).toBeTruthy();
  expect(within(dialog()!).queryByText('Engine plain')).toBeNull();

  await click(m.common_cancel());
  expect(dialog()).toBeNull();
  expect(onSave).not.toHaveBeenCalled();

  await click(m.backup_apply_import());
  await click(m.backup_import_loss_confirm());
  expect(onSave).toHaveBeenCalledOnce();
  // Nothing local is carried over into the imported engine.
  expect(onSave.mock.calls[0][0].providers[1]).toMatchObject({ id: 'a', apiKeys: [], draft: true });
  expect(view.getByText(m.backup_imported())).toBeTruthy();
});

it('warns when the file lacks the engine or holds another key', async () => {
  const local = withEngines(engine('rotated', { apiKeys: ['new'] }), engine('gone', { apiKeys: ['k'] }));
  const { view, click, dialog } = await preview(local, withEngines(engine('rotated', { apiKeys: ['old'] })));
  expect(view.getByText(m.backup_import_loss_count({ count: 2 }))).toBeTruthy();
  await click(m.backup_apply_import());
  expect(within(dialog()!).getByText('Engine rotated')).toBeTruthy();
  expect(within(dialog()!).getByText('Engine gone')).toBeTruthy();
});

const secrets = { apiKeys: ['k'], extraHeaders: { 'X-Auth': 'h' }, baseURL: 'https://gw.example/v1?token=1' };
it.each<[string, Config, Config]>([
  ['the backup includes them', withEngines(engine('a', secrets)), withEngines(engine('a', secrets))],
  ['the backup holds them under another id', withEngines(engine('a', secrets)), withEngines(engine('b', secrets))],
  ['nothing is saved yet', defaultConfig(), withEngines(engine('a'))],
  ['the key field is blank', withEngines(engine('a', { apiKeys: [''] })), withEngines(engine('a'))],
])('imports without a credential warning when %s', async (_, local, incoming) => {
  const { view, onSave, click, dialog } = await preview(local, incoming);
  expect(view.getByText(m.backup_import_replaces())).toBeTruthy();
  expect(view.queryByText(m.backup_import_loss_count({ count: 1 }))).toBeNull();
  await click(m.backup_apply_import());
  expect(dialog()).toBeNull();
  expect(onSave).toHaveBeenCalledOnce();
});

it('judges the loss against the settings at confirm time', async () => {
  const { onSave, click, setLocal, dialog } = await preview(defaultConfig(), withEngines(engine('a')));
  setLocal(withEngines(engine('a', { apiKeys: ['added-later'] })));
  await click(m.backup_apply_import());
  expect(onSave).not.toHaveBeenCalled();
  expect(within(dialog()!).getByText('Engine a')).toBeTruthy();

  // The key is removed elsewhere: nothing is left to confirm.
  setLocal(defaultConfig());
  expect(dialog()).toBeNull();
  await click(m.backup_apply_import());
  expect(onSave).toHaveBeenCalledOnce();
});

it('asks again when another engine gains credentials during the cache confirmation', async () => {
  const local = withEngines(engine('a', { apiKeys: ['k'] }), engine('b'));
  local.cache.ttlDays = 90;
  const incoming = exportableConfig(local);
  incoming.cache = { ...local.cache, ttlDays: 7 };
  vi.mocked(sendMessage).mockResolvedValue(42);
  const { onSave, click, setLocal, dialog } = await preview(local, incoming);
  await click(m.backup_apply_import());
  await click(m.backup_import_loss_confirm());
  expect(dialog()).toBeNull();

  setLocal({ ...local, providers: withEngines(local.providers[1], engine('b', { apiKeys: ['new'] })).providers });
  await click(m.cache_confirm_action());
  expect(onSave).not.toHaveBeenCalled();
  expect(within(dialog()!).getByText('Engine b')).toBeTruthy();

  await click(m.backup_import_loss_confirm());
  await click(m.cache_confirm_action());
  expect(onSave).toHaveBeenCalledOnce();
});

it('asks again when an engine gains credentials while the cache preview loads', async () => {
  const local = defaultConfig();
  local.cache.ttlDays = 90;
  const incoming = withEngines(engine('a'));
  incoming.cache = { ...local.cache, ttlDays: 7 };
  const count = Promise.withResolvers<number>();
  vi.mocked(sendMessage).mockReturnValue(count.promise as never);
  const { onSave, click, setLocal, dialog } = await preview(local, incoming);
  await click(m.backup_apply_import());
  setLocal({ ...local, providers: withEngines(engine('a', { apiKeys: ['k'] })).providers });
  await act(async () => count.resolve(0));
  expect(onSave).not.toHaveBeenCalled();
  expect(dialog()).toBeTruthy();
});
