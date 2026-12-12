// @vitest-environment happy-dom
/**
 * Engines in use cannot be switched off or deleted; a validated engine's
 * connection edits stay in a local form until validation passes; a draft's
 * edits write through; the model list reads the form, never the saved engine.
 */
import { readFileSync } from 'node:fs';
import { DEFAULT_THEME, luminance, MantineProvider } from '@mantine/core';
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Config, ProviderConfig } from '@/data/models';
import { syncUiLocale } from '@/i18n';
import { m } from '@/paraglide/messages.js';
import { defaultConfig } from '@/services/config/schema';
import ProviderSettings, { providerInUse, withFirstKey } from './ProviderSettings';
import cls from './SettingsControls.module.css';

// happy-dom does not implement the FontFaceSet used by Mantine Autosize.
Object.defineProperty(document, 'fonts', { configurable: true, value: new EventTarget() });

const validateProvider = vi.hoisted(() => vi.fn());
const listModels = vi.hoisted(() => vi.fn());
vi.mock('@/services/translation/contract', () => ({ getTranslationService: () => ({ validateProvider }) }));
vi.mock('@/core/rpc/provider-models', () => ({ getModelsService: () => ({ list: listModels }) }));
vi.mock('@mantine/notifications', () => ({ notifications: { show: vi.fn() } }));
const controlsCss = readFileSync('src/react-app/components/settings/SettingsControls.module.css', 'utf8');

afterEach(() => {
  cleanup();
  syncUiLocale('en', 'en');
  vi.clearAllMocks();
});

const llm = (patch: Partial<ProviderConfig> = {}): ProviderConfig => ({
  id: 'oai',
  kind: 'openai',
  label: 'My OpenAI',
  apiKeys: ['old-key'],
  baseURL: 'https://old.example.test/v1',
  extraHeaders: { 'X-Gateway': 'old-secret' },
  model: 'gpt-old',
  enabled: true,
  ...patch,
});

function setup(provider: ProviderConfig, edit: (c: Config) => void = () => {}) {
  const config = defaultConfig();
  config.providers.push(provider);
  edit(config);
  const onSave = vi.fn(async (_next: Config) => {});
  const ui = (value: Config) => (
    <MantineProvider>
      <ProviderSettings config={value} onSave={onSave} />
    </MantineProvider>
  );
  const view = render(ui(config));
  // Validated engines start collapsed.
  if (!provider.draft) fireEvent.click(view.getByText(provider.label!));
  const card = () => within(view.getByText(provider.label!).closest('.mantine-Card-root') as HTMLElement);
  return { config, onSave, view, card, rerender: (c: Config) => view.rerender(ui(c)) };
}

const saved = (onSave: ReturnType<typeof setup>['onSave']) =>
  onSave.mock.calls.at(-1)![0].providers.find((p) => p.id === 'oai')!;

it.each(['fr', 'de'])('wraps the edit actions and their row in narrow layouts (%s)', (locale) => {
  syncUiLocale(locale, 'en');
  const { card } = setup(llm());
  fireEvent.change(card().getByLabelText(m.provider_model()), { target: { value: 'new' } });
  const actions = card().getByText(m.provider_validate_and_save()).closest('button')!.parentElement!;
  expect(actions.style.getPropertyValue('--group-wrap')).toBe('wrap');
  expect(actions.style.maxWidth).toBe('100%');
  expect(actions.parentElement!.style.getPropertyValue('--group-wrap')).toBe('wrap');
});

it('exposes a localized keyboard toggle for API key visibility', async () => {
  syncUiLocale('de', 'en');
  const { card } = setup(llm());
  const button = await card().findByRole('button', { pressed: false });
  expect(button.tabIndex).toBe(0);
  expect(button.getAttribute('aria-label')).toBe(m.provider_api_key_toggle());
  expect(button.title).toBe(m.provider_api_key_toggle());
  fireEvent.keyDown(button, { key: 'Enter' });
  expect(button.getAttribute('aria-pressed')).toBe('true');
  expect(card().getByLabelText(m.provider_api_key())).toHaveProperty('type', 'text');
});

describe('engines in use', () => {
  it('names who relies on an engine', () => {
    const config = defaultConfig();
    expect(providerInUse(config, 'google-free')).toBe('default');
    config.translate.defaultProviderId = 'x';
    config.videoSubtitles.translation.provider = { mode: 'fixed', providerId: 'google-free' };
    expect(providerInUse(config, 'google-free')).toBe('subtitles');
    expect(providerInUse(config, 'other')).toBeUndefined();
  });

  it('cannot switch off or delete the default engine', () => {
    const { card, onSave } = setup(llm(), (c) => (c.translate.defaultProviderId = 'oai'));
    const toggle = card().getByRole('switch');
    expect(toggle).toHaveProperty('disabled', true);
    const description = m.provider_in_use_default();
    expect(
      card().getByRole('group', { name: m.provider_enable_aria({ name: 'My OpenAI' }), description }).tabIndex
    ).toBe(0);
    expect(card().getByRole('group', { name: `${m.provider_remove()} My OpenAI`, description }).tabIndex).toBe(0);
    fireEvent.click(toggle);
    expect(card().getByRole('button', { name: m.provider_remove() })).toHaveProperty('disabled', true);
    expect(onSave).not.toHaveBeenCalled();
  });

  it('exposes the locked reasons on the built-in engine and an unvalidated engine', () => {
    const { view, config } = setup(llm({ draft: true, enabled: false }));
    const builtin = config.providers[0];
    expect(
      view.getByRole('group', {
        name: m.provider_enable_aria({ name: builtin.label || builtin.id }),
        description: m.provider_in_use_default(),
      }).tabIndex
    ).toBe(0);
    expect(
      view.getByRole('group', {
        name: m.provider_enable_aria({ name: 'My OpenAI' }),
        description: m.provider_enable_after_validate(),
      }).tabIndex
    ).toBe(0);
  });

  it('can switch a disabled default back on', () => {
    const { card, onSave } = setup(llm({ enabled: false }), (c) => (c.translate.defaultProviderId = 'oai'));
    const toggle = card().getByRole('switch');
    expect(toggle).toHaveProperty('disabled', false);
    expect(card().queryByRole('group', { name: m.provider_enable_aria({ name: 'My OpenAI' }) })).toBeNull();
    fireEvent.click(toggle);
    expect(saved(onSave).enabled).toBe(true);
  });

  it('cannot delete the engine pinned for subtitles', () => {
    const { card } = setup(llm(), (c) => {
      c.videoSubtitles.translation.provider = { mode: 'fixed', providerId: 'oai' };
    });
    expect(card().getByRole('button', { name: m.provider_remove() })).toHaveProperty('disabled', true);
    expect(card().getByRole('switch')).toHaveProperty('disabled', true);
  });
});

describe('a validated engine edits in a form', () => {
  it('keeps edits local until validation passes, then stores them', async () => {
    const { card, onSave } = setup(llm());
    fireEvent.change(card().getByLabelText(m.provider_model()), { target: { value: 'gpt-new' } });
    expect(onSave).not.toHaveBeenCalled();
    validateProvider.mockResolvedValueOnce({ ok: true });
    await act(async () => {
      fireEvent.click(card().getByText(m.provider_validate_and_save()));
    });
    expect(validateProvider).toHaveBeenCalledWith(expect.objectContaining({ model: 'gpt-new' }));
    expect(saved(onSave)).toMatchObject({ model: 'gpt-new', enabled: true });
    expect(saved(onSave).draft).toBeFalsy();
  });

  it('a failed validation stores nothing; the saved connection keeps serving', async () => {
    const { card, onSave } = setup(llm());
    fireEvent.change(card().getByLabelText(m.provider_model()), { target: { value: 'gpt-typo' } });
    validateProvider.mockResolvedValueOnce({ ok: false, error: 'model not found' });
    await act(async () => {
      fireEvent.click(card().getByText(m.provider_validate_and_save()));
    });
    expect(onSave).not.toHaveBeenCalled();
    expect(card().getByText(m.provider_validate_and_save())).toBeTruthy();
  });

  it('a failed write keeps the form for another try', async () => {
    const { card, onSave } = setup(llm());
    onSave.mockRejectedValueOnce(new Error('storage full'));
    fireEvent.change(card().getByLabelText(m.provider_model()), { target: { value: 'gpt-new' } });
    validateProvider.mockResolvedValueOnce({ ok: true });
    await act(async () => {
      fireEvent.click(card().getByText(m.provider_validate_and_save()));
    });
    expect(card().getByText(m.provider_validate_and_save())).toBeTruthy();
    expect((card().getByLabelText(m.provider_model()) as HTMLInputElement).value).toBe('gpt-new');
    const { notifications } = await import('@mantine/notifications');
    expect(notifications.show).toHaveBeenLastCalledWith(
      expect.objectContaining({ message: m.backup_save_failed({ error: 'storage full' }) })
    );
  });

  it('edits typed while the write is in flight survive it', async () => {
    const { card, onSave } = setup(llm());
    let finishWrite!: () => void;
    onSave.mockImplementationOnce(() => new Promise<void>((r) => (finishWrite = r)));
    fireEvent.change(card().getByLabelText(m.provider_model()), { target: { value: 'first-edit' } });
    validateProvider.mockResolvedValueOnce({ ok: true });
    await act(async () => {
      fireEvent.click(card().getByText(m.provider_validate_and_save()));
    });
    fireEvent.change(card().getByLabelText(m.provider_model()), { target: { value: 'later-edit' } });
    await act(async () => finishWrite());
    expect((card().getByLabelText(m.provider_model()) as HTMLInputElement).value).toBe('later-edit');
    expect(card().getByText(m.provider_validate_and_save())).toBeTruthy();
  });

  it('discarding restores the saved values', () => {
    const { card } = setup(llm());
    fireEvent.change(card().getByLabelText(m.provider_model()), { target: { value: 'gpt-new' } });
    const discard = card().getByText(m.provider_discard_changes()).closest('button')!;
    expect(discard.getAttribute('data-size')).toBe('compact-xs');
    fireEvent.click(discard);
    expect((card().getByLabelText(m.provider_model()) as HTMLInputElement).value).toBe('gpt-old');
    expect(card().queryByText(m.provider_validate_and_save())).toBeNull();
  });

  it('discarding also restores header text that never parsed', () => {
    const { card } = setup(llm());
    fireEvent.change(card().getByLabelText(m.provider_model()), { target: { value: 'gpt-new' } });
    fireEvent.change(card().getByLabelText(m.provider_headers()), { target: { value: 'X-Route B' } });
    fireEvent.click(card().getByText(m.provider_discard_changes()));
    expect((card().getByLabelText(m.provider_headers()) as HTMLTextAreaElement).value).toBe('X-Gateway: old-secret');
  });

  it('leaving the page with unsaved edits says they were discarded', async () => {
    const { card, view } = setup(llm());
    fireEvent.change(card().getByLabelText(m.provider_model()), { target: { value: 'gpt-new' } });
    view.unmount();
    const { notifications } = await import('@mantine/notifications');
    expect(notifications.show).toHaveBeenLastCalledWith(
      expect.objectContaining({ message: m.provider_edits_discarded({ name: 'My OpenAI' }) })
    );
  });

  it('a refused switch write is reported', async () => {
    const { card, onSave } = setup(llm({ enabled: false }));
    onSave.mockRejectedValueOnce(new Error('storage full'));
    await act(async () => {
      fireEvent.click(card().getByRole('switch'));
    });
    const { notifications } = await import('@mantine/notifications');
    expect(notifications.show).toHaveBeenLastCalledWith(
      expect.objectContaining({ message: m.backup_save_failed({ error: 'storage full' }) })
    );
  });

  it('engine parameters are part of the form too', () => {
    const { card, onSave } = setup(llm());
    fireEvent.click(card().getByText(m.provider_params()));
    fireEvent.change(card().getByLabelText(m.provider_param_max_tokens()), { target: { value: '1' } });
    expect(onSave).not.toHaveBeenCalled();
    expect(card().getByText(m.provider_validate_and_save())).toBeTruthy();
  });

  it('re-checking an unedited engine writes nothing', async () => {
    const { card, onSave } = setup(llm({ enabled: false }));
    const revalidate = card().getByText(m.provider_revalidate()).closest('button')!;
    expect(revalidate.getAttribute('data-size')).toBe('compact-xs');
    validateProvider.mockResolvedValueOnce({ ok: true });
    await act(async () => {
      fireEvent.click(revalidate);
    });
    expect(validateProvider).toHaveBeenCalledOnce();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('makes latency readable in light mode and uses Mantine’s default dark foreground', async () => {
    const { card } = setup(llm());
    validateProvider.mockResolvedValueOnce({ ok: true });
    await act(async () => fireEvent.click(card().getByText(m.provider_revalidate())));
    const badge = card()
      .getByText(/^\d+ms$/)
      .closest<HTMLElement>('.mantine-Badge-root')!;
    expect(badge.classList.contains(cls.latency)).toBe(true);
    expect(badge.style.color).toBe('');
    expect(badge.style.getPropertyValue('--badge-color')).toBe('var(--mantine-color-teal-light-color)');
    const foreground = controlsCss.match(
      /:global\(\[data-mantine-color-scheme='light'\]\) \.latency\s*\{\s*color: (#[a-f0-9]{6});/
    )?.[1];
    expect(foreground).toBeDefined();
    const ratio = (luminance(DEFAULT_THEME.colors.teal[1]) + 0.05) / (luminance(foreground!) + 0.05);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });

  it('lists models with the form’s address, key and headers, never the saved gateway credential', async () => {
    const { card } = setup(llm({ kind: 'openai-compatible' }));
    listModels.mockResolvedValueOnce([]);
    fireEvent.change(card().getByLabelText(m.provider_base_url()), {
      target: { value: 'http://192.168.1.5:11434/v1' },
    });
    fireEvent.change(card().getByLabelText(m.provider_headers()), { target: { value: '' } });
    await act(async () => {
      fireEvent.click(card().getByText(m.provider_fetch_models()));
    });
    expect(listModels).toHaveBeenCalledWith(
      expect.objectContaining({ baseURL: 'http://192.168.1.5:11434/v1', apiKey: 'old-key', extraHeaders: undefined })
    );
  });

  it('marks an unencrypted remote address, but not loopback', async () => {
    const { card } = setup(llm({ kind: 'openai-compatible' }));
    fireEvent.change(card().getByLabelText(m.provider_base_url()), { target: { value: 'http://192.168.1.5/v1' } });
    const warning = await card().findByRole('img', { name: m.provider_base_url_unencrypted() });
    expect(warning.tabIndex).toBe(0);
    await act(async () => warning.focus());
    expect(document.activeElement).toBe(warning);
    fireEvent.change(card().getByLabelText(m.provider_base_url()), { target: { value: 'http://localhost:11434/v1' } });
    expect(card().queryByLabelText(m.provider_base_url_unencrypted())).toBeNull();
  });
});

describe('Gemini key in a header', () => {
  it('lets the model list run without the API key field', () => {
    const { card } = setup(
      llm({ kind: 'google', apiKeys: [], extraHeaders: { 'x-goog-api-key': 'header-key' }, baseURL: undefined })
    );
    expect(card().getByText(m.provider_fetch_models()).closest('button')!.getAttribute('data-disabled')).toBeNull();
  });
});

describe('headers', () => {
  it('the last line of a name wins, whatever its spelling', () => {
    const { card, onSave } = setup(llm({ draft: true, enabled: false, extraHeaders: undefined }));
    fireEvent.change(card().getByLabelText(m.provider_headers()), {
      target: { value: 'X-Route: A\nx-route: B\nX-Route: C' },
    });
    expect(saved(onSave).extraHeaders).toEqual({ 'X-Route': 'C' });
  });

  it('clearing every header starts a new cache generation', () => {
    const { card, onSave } = setup(llm({ draft: true, enabled: false }));
    fireEvent.change(card().getByLabelText(m.provider_headers()), { target: { value: '' } });
    expect(saved(onSave).extraHeaders).toBeUndefined();
    expect(saved(onSave).cacheGeneration).toEqual(expect.any(String));
  });
});

describe('extra API keys', () => {
  it('editing or clearing the first key keeps the others', () => {
    expect(withFirstKey(['a', 'b'], 'z')).toEqual(['z', 'b']);
    expect(withFirstKey(['a', 'b'], '')).toEqual(['', 'b']);
    expect(withFirstKey(['a'], '')).toEqual([]);
    expect(withFirstKey([], 'z')).toEqual(['z']);
  });
});

describe('a check that never ran', () => {
  it('records nothing on a draft and says the queue was busy', async () => {
    const { card, onSave } = setup(llm({ draft: true, enabled: false }));
    validateProvider.mockResolvedValueOnce({ ok: false, errorCode: 'busy', error: 'busy' });
    await act(async () => {
      fireEvent.click(card().getByText(m.provider_validate()));
    });
    expect(onSave).not.toHaveBeenCalled();
    const { notifications } = await import('@mantine/notifications');
    expect(notifications.show).toHaveBeenLastCalledWith(
      expect.objectContaining({ message: m.provider_validate_busy() })
    );
  });
});

describe('a draft engine', () => {
  it('writes edits through and clears a recorded failure', () => {
    const { card, onSave } = setup(llm({ draft: true, enabled: false, validationError: 'timeout' }));
    fireEvent.change(card().getByLabelText(m.provider_model()), { target: { value: 'gpt-fixed' } });
    expect(saved(onSave)).toMatchObject({ model: 'gpt-fixed', draft: true });
    expect(saved(onSave).validationError).toBeUndefined();
  });

  it('reports a refused draft write as a save failure', async () => {
    const { card, onSave } = setup(llm({ draft: true, enabled: false }));
    onSave.mockRejectedValueOnce(new Error('storage full'));
    await act(async () => {
      fireEvent.change(card().getByLabelText(m.provider_model()), { target: { value: 'gpt-fixed' } });
    });
    const { notifications } = await import('@mantine/notifications');
    expect(notifications.show).toHaveBeenLastCalledWith(
      expect.objectContaining({ message: m.backup_save_failed({ error: 'storage full' }) })
    );
  });

  it('records why validation failed, and shows it', async () => {
    const { card, onSave, rerender, config } = setup(llm({ draft: true, enabled: false }));
    validateProvider.mockResolvedValueOnce({
      ok: false,
      errorCode: 'missing-api-key',
      error: 'An API key is required.',
    });
    await act(async () => {
      fireEvent.click(card().getByText(m.provider_validate()));
    });
    expect(saved(onSave).validationError).toBe('missing-api-key');
    rerender(onSave.mock.calls.at(-1)![0]);
    expect(card().getByText(new RegExp(m.error_no_key().slice(0, 12)))).toBeTruthy();
    expect(config.providers).toHaveLength(2);
  });

  it('an imported draft returns to its backup switch state once validated', async () => {
    const { card, onSave } = setup(llm({ draft: true, enabled: false, enableOnValidate: false }));
    validateProvider.mockResolvedValueOnce({ ok: true });
    await act(async () => {
      fireEvent.click(card().getByText(m.provider_validate()));
    });
    expect(saved(onSave)).toMatchObject({ draft: false, enabled: false });
    expect(saved(onSave).enableOnValidate).toBeUndefined();
  });
});
