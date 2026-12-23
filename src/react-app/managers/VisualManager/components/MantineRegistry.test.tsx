// @vitest-environment happy-dom
/* eslint-disable no-restricted-syntax --
   This test PLAYS THE HOST PAGE (repaints body, inspects head/html) to assert
   the exact discipline the lint rule enforces: the surface must not touch the
   host document. The assertions need direct host access to prove that. */
import { Profiler } from 'react';
import { generateColorsMap } from '@mantine/colors-generator';
import { Notification, useDirection, useMantineTheme, type MantineTheme } from '@mantine/core';
import { modals } from '@mantine/modals';
import { act, cleanup, fireEvent, render, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { createColorSchemeSource } from '@/surface/color-scheme';
import { SurfaceProvider } from '@/surface/context';
import type { SurfaceEnv } from '@/surface/defs';
import { documentSurface } from '@/surface/document';
import { createSatellite, SatelliteOutlet } from '@/surface/satellite';
import { SURFACE_ROOT_CLASS, Z_INDEX } from '@/constants';
import { hostColorSchemeSource } from '@/dom/host-scheme';
import { syncUiLocale } from '@/i18n';
import { useVisual } from '../context';
import VisualManagerRegistry from '../registry';
import { visualColorSchemeStorage, visualPrimaryColorStorage } from '../storages';
import MantineRegistry from './MantineRegistry';

/**
 * follow-host: a HOST theme switch must re-skin the mounted surface LIVE, and
 * the re-pin must stay inside our own root. The second half is the project's
 * host-isolation red line — Mantine reacting to a forceColorScheme change may
 * only write our rootElement's data attribute, never touch the host's <head>
 * or <html>. Pinned as a test so a Mantine upgrade can't silently regress it.
 */

function makeShadowEnv(): SurfaceEnv {
  const host = document.createElement('div');
  document.body.append(host);
  const shadowRoot = host.attachShadow({ mode: 'open' });
  const rootElement = document.createElement('div');
  rootElement.className = SURFACE_ROOT_CLASS;
  shadowRoot.append(rootElement);
  return {
    kind: 'shadow',
    shadowRoot,
    rootElement,
    portalTarget: rootElement,
    scale: 1,
    colorSchemeStrategy: hostColorSchemeSource,
  };
}

const settle = async () => {
  await Promise.resolve();
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.style.backgroundColor = '';
  document.documentElement.removeAttribute('dir');
  document.body.replaceChildren();
  syncUiLocale('zh', 'zh-CN'); // module-level locale: don't leak into the next test
});

describe('MantineRegistry follow-host', () => {
  it('re-pins the scheme when the host flips its theme, without touching the host document', async () => {
    document.body.style.backgroundColor = 'rgb(250, 246, 238)'; // host starts light
    const env = makeShadowEnv();
    render(
      <SurfaceProvider env={env}>
        <VisualManagerRegistry persistentState={{ colorScheme: 'dark', primaryColor: 'cinnabar' }}>
          <span>ui</span>
        </VisualManagerRegistry>
      </SurfaceProvider>,
      { container: env.rootElement }
    );
    await waitFor(() => expect(env.rootElement.getAttribute('data-mantine-color-scheme')).toBe('light'));

    // Snapshot the HOST document after mount — the flip below must not add,
    // remove, or rewrite anything here (html attributes, head children).
    const htmlAttrs = document.documentElement.outerHTML.slice(0, document.documentElement.outerHTML.indexOf('>') + 1);
    const headBefore = document.head.innerHTML;

    // The host flips its own theme switch (style-attribute repaint on body).
    await act(async () => {
      document.body.style.backgroundColor = 'rgb(18, 18, 18)';
      await settle();
    });

    await waitFor(() => expect(env.rootElement.getAttribute('data-mantine-color-scheme')).toBe('dark'));
    expect(document.head.innerHTML).toBe(headBefore);
    expect(document.documentElement.outerHTML.slice(0, document.documentElement.outerHTML.indexOf('>') + 1)).toBe(
      htmlAttrs
    );
  });
});

it.each(['document', 'shadow'] as const)('renders light and dark text and divider tokens on the %s root', (kind) => {
  const env = kind === 'shadow' ? makeShadowEnv() : documentSurface();
  const app = (scheme: 'light' | 'dark') => (
    <SurfaceProvider env={env}>
      <MantineRegistry colorScheme={scheme} primaryColor="cinnabar" />
    </SurfaceProvider>
  );
  const view = render(app('light'), { container: env.kind === 'shadow' ? env.rootElement : undefined });
  for (const [scheme, error, hair, strong] of [
    ['light', '#d83243', 'rgba(81,55,31,.12)', 'rgba(81,55,31,.22)'],
    ['dark', '#e97b87', 'rgba(245,222,185,.13)', 'rgba(245,222,185,.24)'],
  ] as const) {
    view.rerender(app(scheme));
    const style = getComputedStyle(env.rootElement);
    expect(style.getPropertyValue('--mantine-color-error')).toBe(error);
    expect(style.getPropertyValue('--mantine-color-danger-text')).toBe(error);
    expect(style.getPropertyValue('--interline-hair')).toBe(hair);
    expect(style.getPropertyValue('--interline-hair-strong')).toBe(strong);
  }
});

it('mirrors the reduced-motion attribute to existing and newly created satellites', () => {
  const env = makeShadowEnv();
  const anchor = document.createElement('p');
  document.body.append(anchor);
  const first = createSatellite(anchor, null);
  const view = render(
    <SurfaceProvider env={env}>
      <MantineRegistry colorScheme="light" primaryColor="cinnabar">
        <SatelliteOutlet />
      </MantineRegistry>
    </SurfaceProvider>,
    { container: env.rootElement }
  );
  let second!: ReturnType<typeof createSatellite>;
  act(() => {
    second = createSatellite(anchor, null);
  });
  try {
    expect(env.rootElement.dataset.respectReducedMotion).toBe('true');
    for (const satellite of [first, second]) {
      const root = satellite.hostElement.shadowRoot!.querySelector<HTMLElement>(`.${SURFACE_ROOT_CLASS}`)!;
      expect(root.dataset.respectReducedMotion).toBe('true');
    }
  } finally {
    view.unmount();
    first.destroy();
    second.destroy();
  }
});

it('updates the notification close button when switching between LTR locales', async () => {
  syncUiLocale('en', 'en');
  const env = makeShadowEnv();
  render(
    <SurfaceProvider env={env}>
      <MantineRegistry colorScheme="light" primaryColor="cinnabar">
        <Notification>Message</Notification>
      </MantineRegistry>
    </SurfaceProvider>,
    { container: env.rootElement }
  );
  const button = env.rootElement.querySelector('button')!;
  expect(button.getAttribute('aria-label')).toBe('Close');
  expect(button.title).toBe('Close');
  await act(async () => {
    syncUiLocale('zh', 'zh-CN');
  });
  expect(button.getAttribute('aria-label')).toBe('关闭');
  expect(button.title).toBe('关闭');
});

/**
 * Text direction is a property of the UI LOCALE, not a stored preference: the
 * Arabic interface must render rtl, and must follow a runtime locale switch
 * (the locale tracks `translate.target`). The host document must stay clean —
 * Mantine's own DirectionProvider would seed from, and write to, the host's
 * <html dir>, which is why this surface provides the context itself.
 */
describe('MantineRegistry direction', () => {
  function DirProbe() {
    return <span data-testid="dir">{useDirection().dir}</span>;
  }

  const mount = (env: SurfaceEnv) =>
    render(
      <SurfaceProvider env={env}>
        <MantineRegistry colorScheme="light" primaryColor="cinnabar">
          <DirProbe />
        </MantineRegistry>
      </SurfaceProvider>
    );

  it('resolves rtl for an Arabic UI locale and ltr for the others', async () => {
    syncUiLocale('ar', 'ar');
    const env = makeShadowEnv();
    const { getByTestId } = mount(env);
    await waitFor(() => expect(env.rootElement.getAttribute('dir')).toBe('rtl'));
    expect(getByTestId('dir').textContent).toBe('rtl');

    for (const locale of ['zh', 'en'] as const) {
      cleanup();
      syncUiLocale(locale, locale);
      const ltrEnv = makeShadowEnv();
      const ltr = mount(ltrEnv);
      await waitFor(() => expect(ltrEnv.rootElement.getAttribute('dir')).toBe('ltr'));
      expect(ltr.getByTestId('dir').textContent).toBe('ltr');
    }
  });

  it('follows a runtime locale switch, and leaves the host document alone', async () => {
    syncUiLocale('en', 'en');
    const env = makeShadowEnv();
    const { getByTestId } = mount(env);
    await waitFor(() => expect(env.rootElement.getAttribute('dir')).toBe('ltr'));

    // The user pins Arabic (or retargets translation to it) while mounted.
    await act(async () => {
      syncUiLocale('ar', 'en');
      await settle();
    });

    await waitFor(() => expect(getByTestId('dir').textContent).toBe('rtl'));
    expect(env.rootElement.getAttribute('dir')).toBe('rtl');
    expect(document.documentElement.hasAttribute('dir')).toBe(false);
  });
});

/**
 * Custom HEX primary: an explicit user customization displaces the brand cinnabar
 * with a generated palette. Since the generation moved to the LAZY
 * ../color-generation path (dynamic import keeps chroma-js out of the resident
 * bundle), the palette is not there on the first frame — the brand default
 * shows instead — and the merged theme must carry EXACTLY the
 * `generateColorsMap` values once it resolves. (The value pin itself lives in
 * ../color-generation.test.ts; this covers the wiring + fallback semantics.)
 */
describe('MantineRegistry custom primary color', () => {
  let probeTheme: MantineTheme | undefined;
  function ThemeProbe() {
    probeTheme = useMantineTheme();
    return null;
  }

  it('falls back to the brand default for one frame, then displaces it with the generated palette', async () => {
    const hex = '#C2402A';
    const expected = generateColorsMap(hex);
    const env = makeShadowEnv();
    render(
      <SurfaceProvider env={env}>
        <MantineRegistry colorScheme="light" primaryColor={hex}>
          <ThemeProbe />
        </MantineRegistry>
      </SurfaceProvider>
    );

    // Synchronous first frame: the custom ramp is still generating.
    expect(probeTheme?.primaryColor).toBe('cinnabar'); // brand fallback, not the raw hex
    expect(probeTheme?.colors.primary).toBeUndefined();

    // …then the generated palette takes over, byte-identical to the generator.
    await waitFor(() => expect(probeTheme?.primaryColor).toBe('primary'));
    expect(probeTheme?.colors.primary).toEqual(expected.colors.map((color) => color.hex()));
    expect(probeTheme?.primaryShade).toBe(expected.baseColorIndex);
  });
});

it('updates external schemes and cleans up when the source changes or unmounts', () => {
  const env = { ...makeShadowEnv(), colorSchemeStrategy: 'extension' as const };
  const first = createColorSchemeSource('light');
  const second = createColorSchemeSource('dark');
  const off = vi.fn();
  const subscribe = first.subscribe;
  first.subscribe = vi.fn((listener) => {
    const stop = subscribe(listener);
    return () => {
      off();
      stop();
    };
  });
  const app = (strategy: SurfaceEnv['colorSchemeStrategy']) => (
    <SurfaceProvider env={{ ...env, colorSchemeStrategy: strategy }}>
      <VisualManagerRegistry persistentState={{ colorScheme: 'auto', primaryColor: 'blue' }} />
    </SurfaceProvider>
  );
  const view = render(app(first), { container: env.rootElement });
  expect(env.rootElement.getAttribute('data-mantine-color-scheme')).toBe('light');
  act(() => first.set('dark'));
  expect(env.rootElement.getAttribute('data-mantine-color-scheme')).toBe('dark');
  view.rerender(app(second));
  expect(off).toHaveBeenCalledTimes(1);
  act(() => first.set('light'));
  expect(env.rootElement.getAttribute('data-mantine-color-scheme')).toBe('dark');
  view.rerender(app('force-light'));
  act(() => second.set('light'));
  act(() => second.set('dark'));
  expect(env.rootElement.getAttribute('data-mantine-color-scheme')).toBe('light');
  view.rerender(app(first));
  view.unmount();
  expect(off).toHaveBeenCalledTimes(2);
});

it.each([
  ['force-dark', 'dark'],
  ['external source', 'light'],
] as const)('persists the color scheme preference while the surface is %s', async (_mode, visible) => {
  const env = { ...makeShadowEnv(), colorSchemeStrategy: 'extension' as const };
  const strategy = _mode === 'force-dark' ? 'force-dark' : createColorSchemeSource('light');
  await visualColorSchemeStorage.setValue('light');
  function SchemeButton() {
    const visual = useVisual();
    return <button onClick={() => visual.setColorScheme('dark')}>dark preference</button>;
  }
  const view = render(
    <SurfaceProvider env={{ ...env, colorSchemeStrategy: strategy }}>
      <VisualManagerRegistry persistentState={{ colorScheme: 'light', primaryColor: 'blue' }}>
        <SchemeButton />
      </VisualManagerRegistry>
    </SurfaceProvider>,
    { container: env.rootElement }
  );
  fireEvent.click(view.getByText('dark preference'));
  await waitFor(async () => expect(await visualColorSchemeStorage.getValue()).toBe('dark'));
  // The surface keeps showing its forced/external scheme.
  expect(env.rootElement.getAttribute('data-mantine-color-scheme')).toBe(visible);
});

it('catches up on preferences changed between the initial read and mount', async () => {
  const env = { ...makeShadowEnv(), colorSchemeStrategy: 'extension' as const };
  // Another surface changed both preferences after bootstrap.
  await visualColorSchemeStorage.setValue('dark');
  await visualPrimaryColorStorage.setValue('red');
  const readScheme = vi.spyOn(visualColorSchemeStorage, 'getValue');
  function Probe() {
    const visual = useVisual();
    return <span data-testid="primary">{visual.primaryColor}</span>;
  }
  const view = render(
    <SurfaceProvider env={env}>
      <VisualManagerRegistry persistentState={{ colorScheme: 'light', primaryColor: 'blue' }}>
        <Probe />
      </VisualManagerRegistry>
    </SurfaceProvider>,
    { container: env.rootElement }
  );
  await waitFor(() => expect(env.rootElement.getAttribute('data-mantine-color-scheme')).toBe('dark'));
  expect(view.getByTestId('primary').textContent).toBe('red');
  expect(readScheme).toHaveBeenCalledTimes(1);
});

it('a local change during the catch-up read wins over the read', async () => {
  const env = { ...makeShadowEnv(), colorSchemeStrategy: 'extension' as const };
  let finish: (value: 'blue') => void = () => {};
  const read = vi
    .spyOn(visualPrimaryColorStorage, 'getValue')
    .mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
  function Toggle() {
    const visual = useVisual();
    return <button onClick={() => visual.setPrimaryColor('red')}>{visual.primaryColor}</button>;
  }
  const view = render(
    <SurfaceProvider env={env}>
      <VisualManagerRegistry persistentState={{ colorScheme: 'light', primaryColor: 'blue' }}>
        <Toggle />
      </VisualManagerRegistry>
    </SurfaceProvider>,
    { container: env.rootElement }
  );
  fireEvent.click(view.getByText('blue'));
  await act(async () => finish('blue'));
  expect(view.getByRole('button').textContent).toBe('red');
  read.mockRestore();
});

it('configures shadow isolation defaults on ModalRoot, DrawerRoot, Affix, and FloatingWindow', () => {
  const env = { ...makeShadowEnv(), colorSchemeStrategy: 'extension' as const };
  let theme!: ReturnType<typeof useMantineTheme>;
  function Probe() {
    theme = useMantineTheme();
    return null;
  }
  render(
    <SurfaceProvider env={env}>
      <MantineRegistry colorScheme="light" primaryColor="blue">
        <Probe />
      </MantineRegistry>
    </SurfaceProvider>,
    { container: env.rootElement }
  );
  expect(theme.components.ModalRoot?.defaultProps).toMatchObject({ zIndex: Z_INDEX.modal, lockScroll: false });
  expect(theme.components.DrawerRoot?.defaultProps).toMatchObject({ zIndex: Z_INDEX.modal, lockScroll: false });
  expect(theme.components.Affix?.defaultProps).toMatchObject({ zIndex: Z_INDEX.modal });
  expect(theme.components.FloatingWindow?.defaultProps).toMatchObject({ zIndex: Z_INDEX.popover });
});

it('opens modals.* above the shadow panel', async () => {
  const env = makeShadowEnv();
  render(
    <SurfaceProvider env={env}>
      <MantineRegistry colorScheme="light" primaryColor="cinnabar">
        {null}
      </MantineRegistry>
    </SurfaceProvider>,
    { container: env.rootElement }
  );
  act(() => void modals.open({ title: 'Example', children: 'content' }));
  const root = await waitFor(() => {
    const element = env.rootElement.querySelector<HTMLElement>('.mantine-Modal-root');
    expect(element).not.toBeNull();
    return element!;
  });
  expect(root.style.getPropertyValue('--mb-z-index')).toBe(String(Z_INDEX.modal));
  act(() => modals.closeAll());
});

it('contains a satellite render error and recovers when its content is updated', () => {
  const caught = vi.spyOn(console, 'error').mockImplementation(() => {});
  const env = makeShadowEnv();
  const anchor = document.createElement('p');
  document.body.append(anchor);
  const Broken = (): never => {
    throw new Error('broken satellite');
  };
  const view = render(
    <SurfaceProvider env={env}>
      <MantineRegistry colorScheme="light" primaryColor="cinnabar">
        <SatelliteOutlet />
        <span>panel</span>
      </MantineRegistry>
    </SurfaceProvider>,
    { container: env.rootElement }
  );
  let broken!: ReturnType<typeof createSatellite>;
  act(() => {
    broken = createSatellite(anchor, <Broken />);
  });
  onTestFinished(() => act(() => broken.destroy()));
  const text = () => broken.hostElement.shadowRoot!.querySelector(`.${SURFACE_ROOT_CLASS}`)!.textContent;
  expect(view.getByText('panel')).toBeTruthy();
  expect(text()).toBe('');
  act(() => broken.update('recovered'));
  expect(text()).toBe('recovered');

  // Replacing working content with content that throws must not trigger a retry.
  caught.mockClear();
  act(() => broken.update(<Broken />));
  expect(text()).toBe('');
  expect(caught).toHaveBeenCalledTimes(1);
});

it('resolves auto on the first commit and switches both roots before paint', async () => {
  const env = makeShadowEnv();
  const anchor = document.createElement('p');
  document.body.append(anchor);
  const satellite = createSatellite(anchor, null);
  const satelliteRoot = satellite.hostElement.shadowRoot!.querySelector<HTMLElement>(`.${SURFACE_ROOT_CLASS}`)!;
  onTestFinished(() => satellite.destroy());
  const query = '(prefers-color-scheme: dark)';
  const matchMedia = window.matchMedia.bind(window);
  const media = matchMedia(query);
  let dark = true;
  Object.defineProperty(media, 'matches', { get: () => dark });
  const add = vi.spyOn(media, 'addEventListener');
  const remove = vi.spyOn(media, 'removeEventListener');
  vi.spyOn(window, 'matchMedia').mockImplementation((q) => (q === query ? media : matchMedia(q)));

  const layouts: string[][] = [];
  function Probe() {
    return <output>{useVisual().activeColorScheme}</output>;
  }
  const app = (strategy: SurfaceEnv['colorSchemeStrategy']) => (
    <Profiler
      id="surface"
      onRender={() => {
        layouts.push([
          env.rootElement.dataset.mantineColorScheme!,
          satelliteRoot.dataset.mantineColorScheme!,
          env.rootElement.querySelector('output')!.textContent!,
        ]);
      }}
    >
      <SurfaceProvider env={{ ...env, colorSchemeStrategy: strategy }}>
        <VisualManagerRegistry persistentState={{ colorScheme: 'auto', primaryColor: 'blue' }}>
          <SatelliteOutlet />
          <Probe />
        </VisualManagerRegistry>
      </SurfaceProvider>
    </Profiler>
  );
  const view = render(app('extension'), { container: env.rootElement });
  expect(layouts[0]).toEqual(['dark', 'dark', 'dark']);
  expect(add).toHaveBeenCalledTimes(1);
  act(() => {
    dark = false;
    media.dispatchEvent(new Event('change'));
  });
  expect(layouts.at(-1)).toEqual(['light', 'light', 'light']);
  view.rerender(app('force-dark'));
  expect(layouts.at(-1)).toEqual(['dark', 'dark', 'dark']);
  expect(remove).toHaveBeenCalledWith('change', add.mock.calls[0]![1]);
  await act(async () => {
    await visualColorSchemeStorage.setValue('light');
  });
  view.rerender(app('extension'));
  expect(layouts.at(-1)).toEqual(['light', 'light', 'light']);
  expect(add).toHaveBeenCalledTimes(1);
});

it('writes a local edit once to extension storage and leaves the host head and storage alone', async () => {
  const env: SurfaceEnv = { ...makeShadowEnv(), colorSchemeStrategy: 'extension' };
  const write = vi.spyOn(visualColorSchemeStorage, 'setValue');
  const hostStorage = { getItem: vi.fn(), setItem: vi.fn() };
  vi.stubGlobal('localStorage', hostStorage);
  const listen = vi.spyOn(window, 'addEventListener');
  const head = new MutationObserver(() => {});
  head.observe(document.head, { childList: true });
  onTestFinished(() => {
    head.disconnect();
    vi.unstubAllGlobals();
  });
  function SchemeButton() {
    const visual = useVisual();
    return <button onClick={() => visual.setColorScheme('dark')}>dark</button>;
  }
  const view = render(
    <SurfaceProvider env={env}>
      <VisualManagerRegistry persistentState={{ colorScheme: 'light', primaryColor: 'blue' }}>
        <SchemeButton />
      </VisualManagerRegistry>
    </SurfaceProvider>,
    { container: env.rootElement }
  );
  fireEvent.click(view.getByText('dark'));
  expect(head.takeRecords()).toHaveLength(0);
  await waitFor(() => expect(write).toHaveBeenCalledTimes(1));
  expect(write).toHaveBeenCalledWith('dark');
  expect(hostStorage.getItem).not.toHaveBeenCalled();
  expect(hostStorage.setItem).not.toHaveBeenCalled();
  expect(listen.mock.calls.some(([type]) => type === 'storage')).toBe(false);
});

it('applies a local edit after releasing a forced strategy with the same visible scheme', () => {
  const env = makeShadowEnv();
  function SchemeButton() {
    const visual = useVisual();
    return <button onClick={() => visual.setColorScheme('dark')}>dark</button>;
  }
  const app = (strategy: SurfaceEnv['colorSchemeStrategy']) => (
    <SurfaceProvider env={{ ...env, colorSchemeStrategy: strategy }}>
      <VisualManagerRegistry persistentState={{ colorScheme: 'light', primaryColor: 'blue' }}>
        <SchemeButton />
      </VisualManagerRegistry>
    </SurfaceProvider>
  );
  const view = render(app('force-light'), { container: env.rootElement });
  expect(env.rootElement.getAttribute('data-mantine-color-scheme')).toBe('light');

  view.rerender(app('extension'));
  fireEvent.click(view.getByText('dark'));
  expect(env.rootElement.getAttribute('data-mantine-color-scheme')).toBe('dark');
});

it.each(['force-light', 'external source'] as const)(
  'keeps the stored scheme in sync across %s and extension without remounting',
  async (mode) => {
    const env = makeShadowEnv();
    const forced = mode === 'force-light' ? mode : createColorSchemeSource('light');
    await visualColorSchemeStorage.setValue('light');
    const write = vi.spyOn(visualColorSchemeStorage, 'setValue');
    function Probe() {
      const { colorScheme, activeColorScheme } = useVisual();
      return <output>{[colorScheme, activeColorScheme].join(' / ')}</output>;
    }
    const app = (strategy: SurfaceEnv['colorSchemeStrategy']) => (
      <SurfaceProvider env={{ ...env, colorSchemeStrategy: strategy }}>
        <VisualManagerRegistry persistentState={{ colorScheme: 'light', primaryColor: 'blue' }}>
          <Probe />
        </VisualManagerRegistry>
      </SurfaceProvider>
    );
    const view = render(app(forced), { container: env.rootElement });
    const output = view.getByRole('status');
    await act(async () => {
      await visualColorSchemeStorage.setValue('dark');
    });
    expect(output.textContent).toBe('dark / light');
    expect(env.rootElement.dataset.mantineColorScheme).toBe('light');

    view.rerender(app('extension'));
    expect(output.textContent).toBe('dark / dark');
    expect(env.rootElement.dataset.mantineColorScheme).toBe('dark');
    await act(async () => {
      await visualColorSchemeStorage.setValue('light');
    });
    expect(output.textContent).toBe('light / light');
    expect(env.rootElement.dataset.mantineColorScheme).toBe('light');
    expect(write).toHaveBeenCalledTimes(2);
  }
);

it('falls back safely when a stored primaryColor is invalid, missing, or inherited', () => {
  const env: SurfaceEnv = { ...makeShadowEnv(), colorSchemeStrategy: 'extension' };
  function Probe() {
    return (
      <output>
        {useVisual().primaryColor} {useMantineTheme().primaryColor}
      </output>
    );
  }
  const invalidValues = ['#', '#xyz', '#12', 'legacyBrand', '', 'constructor', 42, null];
  for (const value of invalidValues) {
    const view = render(
      <SurfaceProvider env={env}>
        <VisualManagerRegistry persistentState={{ colorScheme: 'light', primaryColor: value as string }}>
          <Probe />
        </VisualManagerRegistry>
      </SurfaceProvider>
    );
    expect(view.getByRole('status').textContent).toBe('cinnabar cinnabar');
    view.unmount();
  }
});

it('persists the displayed fallback when a new primary color is invalid', async () => {
  const env: SurfaceEnv = { ...makeShadowEnv(), colorSchemeStrategy: 'extension' };
  await visualPrimaryColorStorage.setValue('red');
  function Probe() {
    const visual = useVisual();
    return <button onClick={() => visual.setPrimaryColor('removedPalette')}>{visual.primaryColor}</button>;
  }
  const view = render(
    <SurfaceProvider env={env}>
      <VisualManagerRegistry persistentState={{ colorScheme: 'light', primaryColor: 'red' }}>
        <Probe />
      </VisualManagerRegistry>
    </SurfaceProvider>
  );
  fireEvent.click(view.getByRole('button', { name: 'red' }));
  expect(view.getByRole('button').textContent).toBe('cinnabar');
  await waitFor(async () => expect(await visualPrimaryColorStorage.getValue()).toBe('cinnabar'));
});

it.each(['force-dark', 'external source'] as const)(
  'toggles the saved preference independently of %s',
  async (strategy) => {
    const env: SurfaceEnv = { ...makeShadowEnv(), colorSchemeStrategy: 'extension' };
    env.colorSchemeStrategy = strategy === 'force-dark' ? strategy : createColorSchemeSource('dark');
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const matchMedia = vi
      .spyOn(window, 'matchMedia')
      .mockReturnValue({ ...media, matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    function Toggle() {
      const visual = useVisual();
      return <button onClick={visual.toggleColorScheme}>{visual.colorScheme}</button>;
    }
    try {
      const view = render(
        <SurfaceProvider env={env}>
          <VisualManagerRegistry persistentState={{ colorScheme: 'auto', primaryColor: 'blue' }}>
            <Toggle />
          </VisualManagerRegistry>
        </SurfaceProvider>,
        { container: env.rootElement }
      );
      for (const [previous, next] of [
        ['auto', 'dark'],
        ['dark', 'light'],
        ['light', 'dark'],
      ] as const) {
        fireEvent.click(view.getByText(previous));
        await waitFor(async () => expect(await visualColorSchemeStorage.getValue()).toBe(next));
        expect(view.getByText(next)).toBeTruthy();
        expect(env.rootElement.getAttribute('data-mantine-color-scheme')).toBe('dark');
      }
    } finally {
      matchMedia.mockRestore();
    }
  }
);

it('reports refused writes to the caller and restores the stored preferences', async () => {
  const env: SurfaceEnv = { ...makeShadowEnv(), colorSchemeStrategy: 'extension' };
  const { result } = renderHook(useVisual, {
    container: env.rootElement,
    wrapper: ({ children }) => (
      <SurfaceProvider env={env}>
        <VisualManagerRegistry persistentState={{ colorScheme: 'light', primaryColor: 'blue' }}>
          {children}
        </VisualManagerRegistry>
      </SurfaceProvider>
    ),
  });
  await act(async () => {});
  const error = new Error('storage full');
  vi.spyOn(visualColorSchemeStorage, 'setValue').mockRejectedValueOnce(error);
  vi.spyOn(visualPrimaryColorStorage, 'setValue').mockRejectedValueOnce(error);
  vi.spyOn(visualColorSchemeStorage, 'getValue').mockResolvedValueOnce('light');
  vi.spyOn(visualPrimaryColorStorage, 'getValue').mockResolvedValueOnce('teal');
  await act(async () => {
    await expect(result.current.setColorScheme('dark')).rejects.toBe(error);
    await expect(result.current.setPrimaryColor('red')).rejects.toBe(error);
  });
  expect(result.current.colorScheme).toBe('light');
  expect(result.current.primaryColor).toBe('teal');

  // A slow rollback must not overwrite the next choice.
  const read = Promise.withResolvers<'light'>();
  vi.mocked(visualColorSchemeStorage.getValue).mockReturnValueOnce(read.promise);
  vi.mocked(visualColorSchemeStorage.setValue).mockRejectedValueOnce(error);
  await act(async () => {
    await expect(result.current.toggleColorScheme()).rejects.toBe(error);
    await result.current.setColorScheme('auto');
    read.resolve('light');
  });
  expect(result.current.colorScheme).toBe('auto');
});

it('keeps the latest local preference during and after delayed storage notifications', async () => {
  function control<T>(
    item: {
      watch: (cb: (next: T) => void) => () => void;
      getValue: () => Promise<T>;
      setValue: (next: T) => Promise<void>;
    },
    initial: T
  ) {
    let stored = initial;
    const callbacks = new Set<(next: T) => void>();
    const writes: (() => void)[] = [];
    vi.spyOn(item, 'watch').mockImplementation((cb) => {
      callbacks.add(cb);
      return () => {
        callbacks.delete(cb);
      };
    });
    vi.spyOn(item, 'getValue').mockImplementation(async () => stored);
    vi.spyOn(item, 'setValue').mockImplementation(
      (next) =>
        new Promise<void>((resolve) => {
          writes.push(() => {
            stored = next;
            resolve();
          });
        })
    );
    return {
      writes,
      notify: (next: T) => callbacks.forEach((cb) => cb(next)),
      remote: (next: T) => {
        stored = next;
        callbacks.forEach((cb) => cb(next));
      },
    };
  }
  const scheme = control(visualColorSchemeStorage, 'light');
  const primary = control(visualPrimaryColorStorage, 'blue');
  const env: SurfaceEnv = { ...makeShadowEnv(), colorSchemeStrategy: 'extension' };
  let visual!: ReturnType<typeof useVisual>;
  function Preferences() {
    visual = useVisual();
    return <output>{[visual.primaryColor, visual.colorScheme, visual.activeColorScheme].join(' ')}</output>;
  }
  try {
    const view = render(
      <SurfaceProvider env={env}>
        <VisualManagerRegistry persistentState={{ colorScheme: 'light', primaryColor: 'blue' }}>
          <Preferences />
        </VisualManagerRegistry>
      </SurfaceProvider>,
      { container: env.rootElement }
    );
    await act(async () => {});
    act(() => {
      visual.setPrimaryColor('red');
      visual.setColorScheme('dark');
    });
    act(() => {
      visual.setPrimaryColor('grape');
      visual.setColorScheme('light');
    });
    const notifyFirst = () => {
      scheme.notify('dark');
      primary.notify('red');
    };
    for (let write = 0; write < 2; write++) {
      await act(async () => {
        scheme.writes[write]!();
        primary.writes[write]!();
      });
      await act(async () => notifyFirst());
      expect(view.getByRole('status').textContent).toBe('grape light light');
    }
    await act(async () => {
      scheme.remote('dark');
      primary.remote('teal');
    });
    expect(view.getByRole('status').textContent).toBe('teal dark dark');
  } finally {
    cleanup();
    vi.restoreAllMocks();
  }
});
