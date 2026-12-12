// @vitest-environment happy-dom
import { MantineProvider, Popover } from '@mantine/core';
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { sendMessage } from '@/core/messaging';
import { m } from '@/paraglide/messages.js';
import { defaultConfig } from '@/services/config/schema';
import BackupSettings from './BackupSettings';

vi.mock('@/core/messaging', () => ({ sendMessage: vi.fn() }));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

it.each(['disable', 'shorten', 'reset'])('confirms cache deletions before saving (%s)', async (action) => {
  const config = defaultConfig();
  config.cache.ttlDays = 90;
  const incoming = defaultConfig();
  if (action === 'disable') incoming.cache.enabled = false;
  const onSave = vi.fn();
  vi.mocked(sendMessage).mockResolvedValue(42);
  const view = render(
    <MantineProvider env="test">
      <BackupSettings config={config} onSave={onSave} />
    </MantineProvider>
  );
  if (action !== 'reset') {
    const file = new File([JSON.stringify(incoming)], 'backup.json');
    fireEvent.change(view.container.querySelector('input[type=file]')!, { target: { files: [file] } });
    await view.findByText(m.backup_apply_import());
  }
  const apply = async () => {
    if (action === 'reset') fireEvent.click(view.getByText(m.backup_reset()));
    await act(async () => {
      fireEvent.click(view.getByText(action === 'reset' ? m.backup_reset_confirm() : m.backup_apply_import()));
    });
  };
  await apply();
  expect(sendMessage).toHaveBeenCalledWith('previewCachePolicy', incoming.cache);
  expect(onSave).not.toHaveBeenCalled();
  expect(view.getByText(action === 'disable' ? m.cache_confirm_off() : m.cache_confirm_shorten())).toBeTruthy();
  expect(view.getByText(m.cache_confirm_count({ count: '42' }))).toBeTruthy();
  fireEvent.click(view.getByText(m.common_cancel()));
  expect(onSave).not.toHaveBeenCalled();
  await apply();
  await act(async () => {
    fireEvent.click(view.getByText(m.cache_confirm_action()));
  });
  expect(onSave).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ cache: incoming.cache }));
  expect(sendMessage).toHaveBeenCalledTimes(2);
});

it('keeps the saved policy if preview fails and proceeds without another prompt for zero deletions', async () => {
  const config = defaultConfig();
  config.cache.ttlDays = 90;
  const onSave = vi.fn();
  vi.mocked(sendMessage).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(0);
  const view = render(
    <MantineProvider env="test">
      <BackupSettings config={config} onSave={onSave} />
    </MantineProvider>
  );
  fireEvent.click(view.getByText(m.backup_reset()));
  const confirm = view.getByText(m.backup_reset_confirm());
  await act(async () => {
    fireEvent.click(confirm);
  });
  expect(onSave).not.toHaveBeenCalled();
  expect(view.getByText(m.backup_save_failed({ error: 'offline' }))).toBeTruthy();
  await act(async () => {
    fireEvent.click(confirm);
  });
  expect(onSave).toHaveBeenCalledOnce();
});
it('import does not claim success before storage accepts the configuration', async () => {
  let finish!: () => void;
  const onSave = vi.fn(
    () =>
      new Promise<void>((r) => {
        finish = r;
      })
  );
  const view = render(
    <MantineProvider>
      <BackupSettings config={defaultConfig()} onSave={onSave} />
    </MantineProvider>
  );
  const input = view.container.querySelector('input[type=file]')!;
  const file = new File([JSON.stringify(defaultConfig())], 'test.json', { type: 'application/json' });
  await act(async () => {
    fireEvent.change(input, { target: { files: [file] } });
    await new Promise((r) => setTimeout(r, 30));
  });
  await act(async () => {
    fireEvent.click(view.getByText(m.backup_apply_import()));
  });
  expect(onSave).toHaveBeenCalledOnce();
  const premature = view.queryByText(m.backup_imported()) !== null;
  await act(async () => {
    finish();
  });
  expect(premature).toBe(false);
});

it('retains the import preview on save failure and permits a successful retry', async () => {
  const onSave = vi.fn().mockRejectedValueOnce(new Error('Storage full')).mockResolvedValueOnce(undefined);
  const view = render(
    <MantineProvider>
      <BackupSettings config={defaultConfig()} onSave={onSave} />
    </MantineProvider>
  );
  const file = new File([JSON.stringify(defaultConfig())], 'test.json', { type: 'application/json' });
  await act(async () => {
    fireEvent.change(view.container.querySelector('input[type=file]')!, { target: { files: [file] } });
    await new Promise((r) => setTimeout(r, 30));
  });
  await act(async () => {
    fireEvent.click(view.getByText(m.backup_apply_import()));
  });
  expect(view.queryByText(m.backup_imported())).toBeNull();
  expect(view.getByText(m.backup_save_failed({ error: 'Storage full' }))).toBeTruthy();
  await act(async () => {
    fireEvent.click(view.getByText(m.backup_apply_import()));
  });
  expect(view.getByText(m.backup_imported())).toBeTruthy();
  expect(onSave).toHaveBeenCalledTimes(2);
});
it('reports reset failure without claiming defaults were restored', async () => {
  const onSave = vi.fn().mockRejectedValue(new Error('Storage unavailable'));
  const view = render(
    <MantineProvider>
      <BackupSettings config={defaultConfig()} onSave={onSave} />
    </MantineProvider>
  );
  await act(async () => {
    fireEvent.click(view.getByText(m.backup_reset()));
  });
  await act(async () => {
    fireEvent.click(view.getByText(m.backup_reset_confirm()));
  });
  expect(view.queryByText(m.backup_reset_done())).toBeNull();
  expect(view.getByText(m.backup_save_failed({ error: 'Storage unavailable' }))).toBeTruthy();
});

it('keeps the most recently chosen file when earlier file reading finishes late', async () => {
  const onSave = vi.fn();
  const view = render(
    <MantineProvider>
      <BackupSettings config={defaultConfig()} onSave={onSave} />
    </MantineProvider>
  );
  let finish!: (text: string) => void;
  const old = new File([''], 'old.json');
  vi.spyOn(old, 'text').mockImplementation(
    () =>
      new Promise<string>((r) => {
        finish = r;
      })
  );
  const latest = { ...defaultConfig(), language: { ui: 'fr' as const } };
  const next = new File([JSON.stringify(latest)], 'latest.json');
  const input = view.container.querySelector('input[type=file]')!;
  await act(async () => {
    fireEvent.change(input, { target: { files: [old] } });
  });
  await act(async () => {
    fireEvent.change(input, { target: { files: [next] } });
    await new Promise((r) => setTimeout(r, 20));
  });
  await act(async () => {
    finish(JSON.stringify(defaultConfig()));
  });
  await act(async () => {
    fireEvent.click(view.getByText(m.backup_apply_import()));
  });
  expect(onSave.mock.calls[0][0].language.ui).toBe('fr');
});

function renderConfirmations(onSave = vi.fn()) {
  return render(
    <MantineProvider
      env="test"
      theme={{ components: { Popover: Popover.extend({ defaultProps: { hideDetached: false } }) } }}
    >
      <BackupSettings config={defaultConfig()} onSave={onSave} />
    </MantineProvider>
  );
}

it.each([
  [m.backup_export_keys(), m.backup_export_keys_confirm_text()],
  [m.backup_reset(), m.backup_reset_confirm_text()],
])('describes the consequences of %s when its confirmation opens', (name, description) => {
  const view = renderConfirmations();
  const trigger = view.getByRole('button', { name });
  fireEvent.click(trigger);
  expect(view.getByRole('dialog', { description })).toBeTruthy();
  fireEvent.click(trigger);
  expect(view.queryByRole('dialog')).toBeNull();
});

it('keeps a pending reset open until storage settles', async () => {
  const write = Promise.withResolvers<void>();
  const onSave = vi.fn(() => write.promise);
  const view = renderConfirmations(onSave);
  fireEvent.click(view.getByRole('button', { name: m.backup_reset() }));
  const dialog = view.getByRole('dialog');
  fireEvent.click(within(dialog).getByRole('button', { name: m.backup_reset_confirm() }));
  expect(onSave).toHaveBeenCalledOnce();
  fireEvent.keyDown(dialog, { key: 'Escape' });
  fireEvent.mouseDown(view.container);
  expect(view.getByRole('dialog')).toBe(dialog);
  expect(within(dialog).getByRole('button', { name: m.common_cancel() })).toHaveProperty('disabled', true);
  await act(async () => write.resolve());
  expect(view.queryByRole('dialog')).toBeNull();
  expect(view.getByText(m.backup_reset_done())).toBeTruthy();
});
