// @vitest-environment happy-dom
import type { ReactElement } from 'react';
import { MantineProvider } from '@mantine/core';
import { act, cleanup, fireEvent, render as renderTree } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SurfaceProvider } from '@/surface/context';
import * as satellites from '@/surface/satellite';
import { SatelliteOutlet } from '@/surface/satellite';
import { actAsUser, fromPageScript } from '@/react-app/user-events.test-util';
import { SATELLITE_TAG } from '@/constants';
import type { VideoSubtitleView } from '@/dom/video-subtitles/runtime';
import { syncUiLocale } from '@/i18n';
import { m } from '@/paraglide/messages';
import { defaultVideoSubtitles } from '@/services/config/video-subtitles';
import { mountVideoSubtitleRenderer, PlayerSubtitles } from './renderer';

const render = (node: ReactElement) => renderTree(<MantineProvider env="test">{node}</MantineProvider>);
/** Open a Select: since Mantine 9.9 its dropdown stays hidden until its position is computed. */
const open = async (input: HTMLElement) => {
  fireEvent.click(input);
  await act(async () => {});
};
beforeEach(actAsUser);
afterEach(cleanup);
function fixture(): VideoSubtitleView {
  return {
    enabled: true,
    original: 'Hello',
    translation: '你好',
    status: 'ready',
    sourceLanguage: 'en',
    settings: {
      config: defaultVideoSubtitles(),
      allowed: true,
      targetLanguage: 'zh-CN',
      providerId: 'mt',
      providerKind: 'google-mt',
      providers: [{ id: 'mt', label: 'Free', kind: 'google-mt' }],
    },
  };
}
const actions = () => ({ toggle: vi.fn(), fail: vi.fn(), retry: vi.fn(), more: vi.fn(), patch: vi.fn(async () => {}) });

describe('player subtitle controls', () => {
  it('lets each caption line follow its own writing direction', () => {
    const view = render(<PlayerSubtitles view={{ ...fixture(), translation: 'مرحبا.' }} actions={actions()} />);
    for (const line of ['Hello', 'مرحبا.']) expect(view.getByText(line).getAttribute('dir')).toBe('auto');
  });
  it('ignores clicks scripted by the page', () => {
    const commands = actions();
    const view = render(<PlayerSubtitles view={fixture()} actions={commands} />);
    const click = () => fromPageScript(new MouseEvent('click', { bubbles: true, cancelable: true }));
    fireEvent(view.getByRole('button', { name: m.video_subtitles_toggle() }), click());
    fireEvent.click(view.getByRole('button', { name: m.video_subtitles_title() }));
    fireEvent(view.getByRole('switch', { name: m.video_subtitles_prefer_human() }), click());
    fireEvent(view.getByRole('button', { name: m.video_subtitles_more() }), click());
    for (const command of [commands.toggle, commands.patch, commands.more]) expect(command).not.toHaveBeenCalled();
  });
  it('offers retry for a stalled buffer even when the current caption is ready', () => {
    const data = fixture();
    data.assistance = { kind: 'buffer-stalled', canBuffer: true, completed: 1, total: 2 };
    const commands = actions();
    const view = render(<PlayerSubtitles view={data} actions={commands} />);
    fireEvent.click(view.getByRole('button', { name: m.common_retry() }));
    expect(commands.retry).toHaveBeenCalledOnce();
  });
  it('offers buffering only for VOD and opens the engine control directly', () => {
    const data = fixture();
    data.assistance = { kind: 'slow', canBuffer: true, completed: 0, total: 0 };
    const commands = { ...actions(), buffer: vi.fn(), dismissAssistance: vi.fn() };
    const view = render(<PlayerSubtitles view={data} actions={commands} />);
    fireEvent.click(view.getByRole('button', { name: m.video_subtitles_buffer_action() }));
    expect(commands.buffer).toHaveBeenCalledOnce();
    fireEvent.click(view.getByRole('button', { name: m.video_subtitles_change_engine() }));
    expect(document.activeElement).toBe(
      view.getByLabelText(m.settings_default_provider(), { exact: false, selector: 'input[role="combobox"]' })
    );
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    data.assistance = { ...data.assistance, canBuffer: false };
    view.rerender(
      <MantineProvider env="test">
        <PlayerSubtitles view={data} actions={commands} />
      </MantineProvider>
    );
    expect(view.queryByRole('button', { name: m.video_subtitles_buffer_action() })).toBeNull();
    expect(view.getByText(m.video_subtitles_slow_live())).toBeTruthy();
    fireEvent.click(view.getByRole('button', { name: m.video_subtitles_dismiss_slow() }));
    expect(commands.dismissAssistance).toHaveBeenCalledOnce();
  });
  it('labels buffer progress and keeps playback rejection actionable', async () => {
    const data = fixture();
    data.assistance = { kind: 'buffering', canBuffer: true, completed: 2, total: 5 };
    const commands = { ...actions(), resume: vi.fn().mockRejectedValue(new Error('Blocked')) };
    const view = render(<PlayerSubtitles view={data} actions={commands} />);
    const progress = view.getByRole('progressbar', {
      name: m.video_subtitles_buffer_progress({ completed: 2, total: 5 }),
    });
    expect(progress.getAttribute('value')).toBe('2');
    expect(progress.getAttribute('max')).toBe('5');
    await act(async () => fireEvent.click(view.getByRole('button', { name: m.video_subtitles_resume() })));
    expect(view.getByRole('alert').textContent).toBe(m.video_subtitles_resume_failed());
    expect(view.getByRole('button', { name: m.video_subtitles_resume() })).toBeTruthy();
  });
  it('saves the human-caption preference without changing the selected language or provider', async () => {
    const commands = actions();
    const view = render(<PlayerSubtitles view={fixture()} actions={commands} />);
    fireEvent.click(view.getByRole('button', { name: m.video_subtitles_title() }));
    await act(async () => fireEvent.click(view.getByRole('switch', { name: m.video_subtitles_prefer_human() })));
    expect(commands.patch).toHaveBeenCalledWith({ translation: { preferHumanCaptions: true } });
  });
  it('only moves focus into the panel when opened from the keyboard', () => {
    const view = render(<PlayerSubtitles view={fixture()} actions={actions()} />);
    const trigger = view.getByRole('button', { name: m.video_subtitles_title() });
    trigger.focus();
    fireEvent.click(trigger, { detail: 1 });
    expect(document.activeElement).toBe(trigger);
    fireEvent.click(trigger, { detail: 1 });
    fireEvent.click(trigger, { detail: 0 });
    expect(document.activeElement).toBe(view.getByLabelText(m.display_label(), { selector: 'input[role="combobox"]' }));
  });
  it('restores the open panel and focused control after a satellite remount', () => {
    const uiState = { open: false, focusControl: undefined as number | undefined };
    const commands = {
      ...actions(),
      uiState,
      saveUiState: (patch: Partial<typeof uiState>) => Object.assign(uiState, patch),
    };
    const first = render(<PlayerSubtitles view={fixture()} actions={commands} />);
    fireEvent.click(first.getByRole('button', { name: m.video_subtitles_title() }), { detail: 1 });
    const target = first.getByLabelText(m.settings_target_label(), {
      exact: false,
      selector: 'input[role="combobox"]',
    });
    act(() => target.focus());
    expect(uiState.open).toBe(true);
    first.unmount();
    const second = render(<PlayerSubtitles view={fixture()} actions={commands} />);
    expect(second.getByRole('dialog')).toBeTruthy();
    expect(document.activeElement).toBe(
      second.getByLabelText(m.settings_target_label(), { exact: false, selector: 'input[role="combobox"]' })
    );
  });
  it('saves target inheritance semantics and restores focus on Escape without changing the playback toggle', async () => {
    const commands = actions();
    const data = fixture();
    const view = render(<PlayerSubtitles view={data} actions={commands} />);
    const trigger = view.getByRole('button', { name: m.video_subtitles_title() });
    fireEvent.click(trigger);
    const target = view.getByLabelText(m.settings_target_label(), {
      exact: false,
      selector: 'input[role="combobox"]',
    });
    await open(target);
    await act(async () => {
      fireEvent.click(view.getByRole('option', { name: '日本語' }));
    });
    expect(commands.patch).toHaveBeenLastCalledWith({ translation: { target: { mode: 'fixed', language: 'ja' } } });
    data.settings.config.translation.target = { mode: 'fixed', language: 'ja' };
    view.rerender(
      <MantineProvider env="test">
        <PlayerSubtitles view={data} actions={commands} />
      </MantineProvider>
    );
    await open(target);
    await act(async () => {
      fireEvent.click(view.getByRole('option', { name: m.video_subtitles_inherit() }));
    });
    expect(commands.patch).toHaveBeenLastCalledWith({ translation: { target: { mode: 'inherit' } } });
    fireEvent.click(target);
    expect(target.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(target, { key: 'Escape' });
    expect(target.getAttribute('aria-expanded')).toBe('false');
    expect(view.queryByRole('dialog')).not.toBeNull();
    fireEvent.keyDown(target, { key: 'Escape' });
    expect(view.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(commands.toggle).not.toHaveBeenCalled();
  });
  it('keeps a deleted fixed service selected, shows its error, and preserves the original on failed translation', () => {
    const data = fixture();
    data.settings.config.translation.provider = { mode: 'fixed', providerId: 'deleted' };
    data.settings.providerId = undefined;
    data.settings.config.appearance.displayMode = 'translation';
    data.translation = '';
    data.status = 'translation-failed';
    const view = render(<PlayerSubtitles view={data} actions={actions()} />);
    expect(view.getByText('Hello')).toBeTruthy();
    fireEvent.click(view.getByRole('button', { name: m.video_subtitles_title() }));
    expect(
      (
        view.getByLabelText(m.settings_default_provider(), {
          exact: false,
          selector: 'input[role="combobox"]',
        }) as HTMLInputElement
      ).value
    ).toBe(m.video_subtitles_engine_unavailable_short());
    expect(view.getByRole('button', { name: m.common_retry() })).toBeTruthy();
  });
  it.each([
    ['unvalidated', () => m.error_provider_unvalidated()],
    ['unavailable', () => m.error_provider_unavailable()],
    [undefined, () => m.video_subtitles_unavailable()],
  ] as const)('says why the subtitle engine is unavailable (%s)', (reason, text) => {
    const data = fixture();
    data.status = 'unavailable';
    data.settings = { ...data.settings, providerId: undefined, providerUnusable: reason };
    const view = render(<PlayerSubtitles view={data} actions={actions()} />);
    expect(view.getAllByText(text()).length).toBeGreaterThan(0);
  });
  it.each([
    [true, 'translation-failed', m.video_subtitles_translation_failed],
    [true, 'dom', m.video_subtitles_dom],
    [false, 'unavailable', m.video_subtitles_unavailable],
  ] as const)(
    'announces the current status once with the panel open (enabled=%s, status=%s)',
    (enabled, status, message) => {
      const data = { ...fixture(), enabled, status };
      const view = render(<PlayerSubtitles view={data} actions={actions()} />);
      fireEvent.click(view.getByRole('button', { name: m.video_subtitles_title() }));
      expect(view.getAllByRole('status').map((el) => el.textContent)).toEqual([message()]);
    }
  );
  it('updates the player’s pre-mounted status from ready to failure and keeps the caption and panel copies visible', () => {
    const commands = actions();
    const data = fixture();
    const player = (view: VideoSubtitleView) => (
      <MantineProvider env="test">
        <PlayerSubtitles view={view} actions={commands} />
      </MantineProvider>
    );
    const view = renderTree(player(data));
    const region = view.getByRole('status');
    expect(region.textContent).toBe('');
    fireEvent.click(view.getByRole('button', { name: m.video_subtitles_title() }));
    view.rerender(player({ ...data, status: 'translation-failed' }));
    expect(view.getByRole('status')).toBe(region);
    expect(region.textContent).toBe(m.video_subtitles_translation_failed());
    expect(view.getAllByText(m.video_subtitles_translation_failed())).toHaveLength(3);
  });
  it('shows an actionable error when a preference write fails', async () => {
    const commands = actions();
    commands.patch.mockRejectedValueOnce(new Error('disconnected'));
    const view = render(<PlayerSubtitles view={fixture()} actions={commands} />);
    fireEvent.click(view.getByRole('button', { name: m.video_subtitles_title() }));
    await open(view.getByLabelText(m.display_label(), { selector: 'input[role="combobox"]' }));
    await act(async () => {
      fireEvent.click(view.getByRole('option', { name: m.display_original() }));
    });
    expect(view.getByRole('alert').textContent).toBe(m.video_subtitles_save_failed());
  });
});

it('mounts through the host outlet, shares styles/theme, preserves controls across updates and isolates keys', async () => {
  const host = document.createElement('div');
  const shadowRoot = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = '.test-shared { color: red; }';
  const rootElement = document.createElement('div');
  shadowRoot.append(style, rootElement);
  const view = render(
    <SurfaceProvider
      env={{
        kind: 'shadow',
        rootElement,
        portalTarget: rootElement,
        shadowRoot,
        scale: 1,
        colorSchemeStrategy: 'extension',
      }}
    >
      <MantineProvider forceColorScheme="dark">
        <SatelliteOutlet />
        <div data-testid="player" />
      </MantineProvider>
    </SurfaceProvider>
  );
  const player = view.getByTestId('player');
  const uiState = { open: false, focusControl: undefined as number | undefined };
  const commands = {
    ...actions(),
    uiState,
    saveUiState: (patch: Partial<typeof uiState>) => Object.assign(uiState, patch),
  };
  let renderer = mountVideoSubtitleRenderer(player, commands);
  await act(async () => renderer.render(fixture()));
  const satellite = player.querySelector(SATELLITE_TAG)!;
  const shadow = satellite.shadowRoot!;
  expect(renderer.isConnected?.()).toBe(true);
  expect(shadow.querySelector('[data-mantine-color-scheme="dark"]')).toBeTruthy();
  expect(shadow.adoptedStyleSheets.length).toBeGreaterThan(0);
  expect(shadow.textContent).toContain('你好');
  const settings = shadow.querySelector<HTMLButtonElement>(`button[aria-label="${m.video_subtitles_title()}"]`)!;
  await act(async () => fireEvent.click(settings));
  expect(shadow.querySelector('[role="dialog"]')).toBeTruthy();
  await act(async () => renderer.render({ ...fixture(), translation: 'Updated' }));
  expect(shadow.querySelector('[role="dialog"]')).toBeTruthy();
  expect(shadow.textContent).toContain('Updated');
  const key = vi.fn();
  player.addEventListener('keydown', key);
  shadow
    .querySelector('input[role=combobox]')!
    .dispatchEvent(new KeyboardEvent('keydown', { key: 'k', bubbles: true, composed: true }));
  expect(key).not.toHaveBeenCalled();
  await act(async () => shadow.querySelectorAll<HTMLInputElement>('input:not([type="hidden"])')[1].focus());
  expect(uiState.focusControl).toBeGreaterThanOrEqual(0);
  await act(async () => renderer.dispose());
  renderer = mountVideoSubtitleRenderer(player, commands);
  await act(async () => renderer.render(fixture()));
  const replacement = player.querySelector(SATELLITE_TAG)!.shadowRoot!;
  expect(replacement.querySelector('[role="dialog"]')).toBeTruthy();
  expect(replacement.activeElement).toBe(replacement.querySelectorAll('input:not([type="hidden"])')[1]);

  await act(async () => renderer.dispose());
  expect(player.querySelector(SATELLITE_TAG)).toBeNull();
  expect(renderer.isConnected?.()).toBe(false);
});

it('updates the satellite only for a view that renders differently', () => {
  const update = vi.fn();
  const create = vi.spyOn(satellites, 'createSatellite').mockImplementation((anchor) => {
    const hostElement = document.createElement('div');
    anchor.append(hostElement);
    return { hostElement, update, destroy: () => hostElement.remove() } as unknown as satellites.SatelliteHandle;
  });
  const renderer = mountVideoSubtitleRenderer(document.createElement('div'), actions());
  const base = { ...fixture(), assistance: { kind: 'buffering' as const, canBuffer: true, completed: 1, total: 3 } };
  const same = () => ({ ...base, assistance: { ...base.assistance } });
  for (let index = 0; index < 3; index++) renderer.render(same());
  expect(update).toHaveBeenCalledTimes(1);
  const changes: Partial<VideoSubtitleView>[] = [
    { enabled: false },
    { original: 'Bye' },
    { translation: '' },
    { status: 'loading' },
    { sourceLanguage: 'fr' },
    { settings: { ...base.settings } },
    { assistance: { ...base.assistance, completed: 2 } },
    { assistance: undefined },
  ];
  for (const change of changes) {
    update.mockClear();
    renderer.render({ ...same(), ...change });
    renderer.render(same());
    expect(update, JSON.stringify(Object.keys(change))).toHaveBeenCalledTimes(2);
  }
  update.mockClear();
  update.mockImplementationOnce(() => {
    throw new Error('not shown');
  });
  expect(() => renderer.render({ ...same(), original: 'Bye' })).toThrow('not shown');
  renderer.render({ ...same(), original: 'Bye' });
  expect(update).toHaveBeenCalledTimes(2);
  update.mockClear();
  try {
    syncUiLocale('ja', 'en');
    renderer.render({ ...same(), original: 'Bye' });
    expect(update).toHaveBeenCalledTimes(1);
  } finally {
    syncUiLocale('en', 'en');
  }
  renderer.dispose();
  create.mockRestore();
});

describe('re-translate subtitles', () => {
  const open = (commands: ReturnType<typeof actions> & { retranslate?: () => void }, data = fixture()) => {
    const view = render(<PlayerSubtitles view={data} actions={commands} />);
    fireEvent.click(view.getByRole('button', { name: m.video_subtitles_title() }), { detail: 1 });
    return view;
  };
  it('only a real click asks for a re-translate', () => {
    const commands = { ...actions(), retranslate: vi.fn() };
    const view = open(commands);
    const button = view.getByRole('button', { name: m.video_subtitles_retranslate() });
    fireEvent(button, fromPageScript(new MouseEvent('click', { bubbles: true, cancelable: true })));
    expect(commands.retranslate).not.toHaveBeenCalled();
    fireEvent.click(button);
    expect(commands.retranslate).toHaveBeenCalledOnce();
  });

  it('is offered only while translation can run', () => {
    const original = fixture();
    original.settings.config.appearance.displayMode = 'original';
    expect(
      open({ ...actions(), retranslate: vi.fn() }, original).queryByRole('button', {
        name: m.video_subtitles_retranslate(),
      })
    ).toBeNull();
    cleanup();
    const noEngine = fixture();
    noEngine.settings.providerId = undefined;
    expect(
      open({ ...actions(), retranslate: vi.fn() }, noEngine).queryByRole('button', {
        name: m.video_subtitles_retranslate(),
      })
    ).toBeNull();
  });
});
