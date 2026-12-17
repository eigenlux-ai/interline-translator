// @vitest-environment happy-dom
/**
 * After an import, the backup page names the engines that need validation.
 * "Validate now" is offered only for engines that came with what a check needs
 * (a default export strips keys); each result restores the backup's switch.
 */
import { MantineProvider } from '@mantine/core';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Config } from '@/data/models';
import { m } from '@/paraglide/messages.js';
import { defaultConfig } from '@/services/config/schema';
import BackupSettings from './BackupSettings';

const validateProvider = vi.hoisted(() => vi.fn());
vi.mock('@/services/translation/contract', () => ({ getTranslationService: () => ({ validateProvider }) }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function backup(): Config {
  const cfg = defaultConfig();
  cfg.providers.push(
    { id: 'on', kind: 'openai', apiKeys: ['k1'], model: 'm', enabled: true },
    { id: 'off', kind: 'anthropic', apiKeys: ['k2'], model: 'm', enabled: false },
    { id: 'keyless', kind: 'openai', apiKeys: [], model: 'm', enabled: true }
  );
  return cfg;
}

/** Imports a backup, then feeds every save back in as the live config. */
async function importBackup(onOpenProviders = vi.fn(), incoming = backup()) {
  let live = defaultConfig();
  const onSave = vi.fn(async (next: Config) => {
    live = next;
    view.rerender(ui());
  });
  const ui = () => (
    <MantineProvider env="test">
      <BackupSettings config={live} onSave={onSave} onOpenProviders={onOpenProviders} />
    </MantineProvider>
  );
  const view = render(ui());
  const file = new File([JSON.stringify(incoming)], 'b.json', { type: 'application/json' });
  await act(async () => {
    fireEvent.change(view.container.querySelector('input[type=file]')!, { target: { files: [file] } });
    await new Promise((r) => setTimeout(r, 30));
  });
  await act(async () => {
    fireEvent.click(view.getByText(m.backup_apply_import()));
  });
  return { view, onSave, live: () => live };
}

it('offers "validate now" only for engines that carry what a check needs', async () => {
  const onOpenProviders = vi.fn();
  const { view } = await importBackup(onOpenProviders);
  expect(view.getByText(m.backup_drafts_pending({ count: 3 }))).toBeTruthy();
  expect(view.getByText(m.backup_drafts_validate({ count: 2 }))).toBeTruthy();
  fireEvent.click(view.getByText(m.backup_drafts_open_providers()));
  expect(onOpenProviders).toHaveBeenCalledOnce();
});

it('confirms remote HTTP origins before checking any engine in a mixed batch', async () => {
  const incoming = backup();
  const remote = incoming.providers.find((p) => p.id === 'off')!;
  remote.baseURL = 'http://gateway.example:8080/private-path?key=private-query';
  const { view } = await importBackup(undefined, incoming);
  const start = () => fireEvent.click(view.getByText(m.backup_drafts_validate({ count: 2 })));
  start();
  expect(view.getByText(m.backup_http_warning())).toBeTruthy();
  expect(view.getByText('http://gateway.example:8080')).toBeTruthy();
  expect(view.baseElement.textContent).not.toMatch(/private-path|private-query/);
  fireEvent.click(view.getByText(m.common_cancel()));
  expect(view.queryByText(m.backup_http_warning())).toBeNull();
  expect(validateProvider).not.toHaveBeenCalled();
  start();
  expect(validateProvider).not.toHaveBeenCalled();
  validateProvider.mockResolvedValue({ ok: true });
  await act(async () => {
    fireEvent.click(view.getByText(m.provider_validate()));
  });
  expect(validateProvider.mock.calls.map(([p]) => p.id)).toEqual(['on', 'off']);
});

it('does not prompt for HTTPS, loopback or an HTTP draft excluded from validation', async () => {
  const incoming = backup();
  incoming.providers.find((p) => p.id === 'on')!.baseURL = 'http://127.0.0.1:11434/v1';
  incoming.providers.find((p) => p.id === 'off')!.baseURL = 'https://gateway.example/v1';
  incoming.providers.find((p) => p.id === 'keyless')!.baseURL = 'http://gateway.example/v1';
  const { view } = await importBackup(undefined, incoming);
  validateProvider.mockResolvedValue({ ok: true });
  await act(async () => {
    fireEvent.click(view.getByText(m.backup_drafts_validate({ count: 2 })));
  });
  expect(view.queryByText(m.backup_http_warning())).toBeNull();
  expect(validateProvider.mock.calls.map(([p]) => p.id)).toEqual(['on', 'off']);
});

it('validates them, restores each backup switch, and records failures', async () => {
  validateProvider.mockImplementation(async (p: { id: string }) =>
    p.id === 'on' ? { ok: true } : { ok: false, errorCode: 'timeout', error: 'slow' }
  );
  const { view, live } = await importBackup();
  await act(async () => {
    fireEvent.click(view.getByText(m.backup_drafts_validate({ count: 2 })));
  });
  expect(validateProvider.mock.calls.map(([p]) => p.id)).toEqual(['on', 'off']);
  const byId = Object.fromEntries(live().providers.map((p) => [p.id, p]));
  expect(byId.on).toMatchObject({ draft: false, enabled: true });
  expect(byId.off).toMatchObject({ draft: true, enabled: false, validationError: 'timeout' });
  expect(byId.keyless).toMatchObject({ draft: true });
  expect(view.getByText(m.backup_drafts_checked({ passed: 1, failed: 1 }))).toBeTruthy();
  expect(view.getByText(m.backup_drafts_pending({ count: 2 }))).toBeTruthy();
});

it('a backup without keys only points to the engine page', async () => {
  const cfg = backup();
  cfg.providers = cfg.providers.map((p) => ({ ...p, apiKeys: [] }));
  let live = defaultConfig();
  const onSave = vi.fn(async (next: Config) => {
    live = next;
  });
  const view = render(
    <MantineProvider>
      <BackupSettings config={live} onSave={onSave} onOpenProviders={vi.fn()} />
    </MantineProvider>
  );
  const file = new File([JSON.stringify(cfg)], 'b.json', { type: 'application/json' });
  await act(async () => {
    fireEvent.change(view.container.querySelector('input[type=file]')!, { target: { files: [file] } });
    await new Promise((r) => setTimeout(r, 30));
  });
  await act(async () => {
    fireEvent.click(view.getByText(m.backup_apply_import()));
  });
  view.rerender(
    <MantineProvider>
      <BackupSettings config={live} onSave={onSave} onOpenProviders={vi.fn()} />
    </MantineProvider>
  );
  expect(view.getByText(m.backup_drafts_open_providers())).toBeTruthy();
  expect(view.queryByText(/\(\d+\)|（\d+/)).toBeNull();
});

it('leaving the page mid-batch retires it: no stale config is written', async () => {
  let release!: (r: { ok: boolean }) => void;
  validateProvider.mockImplementation(() => new Promise((r) => (release = r)));
  const { view, onSave } = await importBackup();
  await act(async () => {
    fireEvent.click(view.getByText(m.backup_drafts_validate({ count: 2 })));
  });
  const writes = onSave.mock.calls.length;
  view.unmount();
  await act(async () => release({ ok: true }));
  expect(onSave.mock.calls.length).toBe(writes);
  expect(validateProvider).toHaveBeenCalledOnce();
});

it('a check that never ran changes no engine and says so', async () => {
  validateProvider.mockRejectedValue(new Error('Could not establish connection'));
  const { view, live } = await importBackup();
  await act(async () => {
    fireEvent.click(view.getByText(m.backup_drafts_validate({ count: 2 })));
  });
  expect(validateProvider).toHaveBeenCalledOnce();
  expect(live().providers.filter((p) => p.validationError)).toHaveLength(0);
  expect(view.getByText(m.backup_drafts_check_interrupted())).toBeTruthy();
  // A later successful run clears the stale alert.
  validateProvider.mockReset();
  validateProvider.mockResolvedValue({ ok: true });
  await act(async () => {
    fireEvent.click(view.getByText(m.backup_drafts_validate({ count: 2 })));
  });
  expect(view.queryByText(m.backup_drafts_check_interrupted())).toBeNull();
  // Two engines validate and save in sequence; let the batch settle.
  await act(async () => new Promise((r) => setTimeout(r, 20)));
  expect(view.getByText(m.backup_drafts_checked({ passed: 2, failed: 0 }))).toBeTruthy();
});

it('a busy queue stops the batch without touching any engine', async () => {
  validateProvider.mockResolvedValue({ ok: false, errorCode: 'busy', error: 'busy' });
  const { view, live } = await importBackup();
  await act(async () => {
    fireEvent.click(view.getByText(m.backup_drafts_validate({ count: 2 })));
  });
  expect(validateProvider).toHaveBeenCalledOnce();
  expect(live().providers.filter((p) => p.validationError)).toHaveLength(0);
  expect(view.getByText(m.backup_drafts_check_interrupted())).toBeTruthy();
});
