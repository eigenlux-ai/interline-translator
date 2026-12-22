import { MantineProvider } from '@mantine/core';
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, onTestFinished, vi } from 'vitest';
import { SATELLITE_TAG, SURFACE_ROOT_CLASS } from '@/constants';
import { SurfaceProvider } from './context';
import type { SurfaceEnv } from './defs';
import { createSatellite, releaseSatellites, SatelliteOutlet, type SatelliteHandle } from './satellite';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

function fixture() {
  const host = document.createElement('div');
  const anchor = document.createElement('p');
  document.body.append(host, anchor);
  const shadowRoot = host.attachShadow({ mode: 'open' });
  onTestFinished(() => releaseSatellites(shadowRoot));
  const style = document.createElement('style');
  style.textContent = '.theme { color: red; }';
  const rootElement = document.createElement('div');
  shadowRoot.append(style, rootElement);
  const sheet = new CSSStyleSheet();
  sheet.replaceSync('.static { color: green; }');
  shadowRoot.adoptedStyleSheets = [sheet];
  const env: SurfaceEnv = {
    kind: 'shadow',
    rootElement,
    shadowRoot,
    portalTarget: rootElement,
    scale: 1,
    colorSchemeStrategy: 'extension',
  };
  // A controlled in-tree style stands in for Mantine's dynamic variables.
  const app = (respectReducedMotion: boolean) => (
    <SurfaceProvider env={env}>
      <MantineProvider
        env="test"
        getRootElement={() => rootElement}
        withCssVariables={false}
        withGlobalClasses={false}
        theme={{ respectReducedMotion }}
      >
        <SatelliteOutlet />
      </MantineProvider>
    </SurfaceProvider>
  );
  const spawn = () => {
    let handle!: SatelliteHandle;
    act(() => {
      handle = createSatellite(anchor, null);
    });
    const root = handle.hostElement.shadowRoot!;
    return { root, destroy: () => act(() => handle.destroy()) };
  };
  const mount = (motion = false) => {
    const view = render(app(motion), { container: rootElement });
    return (next: boolean) => view.rerender(app(next));
  };
  return { mount, spawn, sheet, style, shadowRoot, rootElement };
}

it('parses styles only on demand, shares sheets and releases the cache with the last satellite', () => {
  const { mount, spawn, sheet, style, shadowRoot } = fixture();
  const parse = vi.spyOn(CSSStyleSheet.prototype, 'replaceSync');
  const adopt = vi.spyOn(ShadowRoot.prototype, 'adoptedStyleSheets', 'set');
  const refresh = mount();
  refresh(true);
  expect(parse).not.toHaveBeenCalled();
  const first = spawn();
  expect(adopt).toHaveBeenCalledTimes(1);
  const second = spawn();
  refresh(false);
  expect(parse).toHaveBeenCalledTimes(1);
  expect(first.root.adoptedStyleSheets[0]).toBe(second.root.adoptedStyleSheets[0]);
  expect(first.root.adoptedStyleSheets[1]).toBe(sheet);
  style.textContent = '.theme { color: blue; }';
  refresh(true);
  expect(parse).toHaveBeenCalledTimes(2);
  expect(second.root.adoptedStyleSheets[0]?.cssRules[0]?.cssText).toContain('blue');
  expect(second.root.adoptedStyleSheets[1]).toBe(sheet);
  first.destroy();
  second.destroy();
  refresh(false);
  expect(parse).toHaveBeenCalledTimes(2);
  expect(spawn().root.adoptedStyleSheets[1]).toBe(sheet);
  expect(parse).toHaveBeenCalledTimes(3);
  act(() => releaseSatellites(shadowRoot));
  expect(spawn().root.adoptedStyleSheets).toHaveLength(0);
});

it.each(['parse', 'adopt'] as const)('preserves cascade order for all satellites when %s fails', (failure) => {
  const { mount, spawn, sheet, style, shadowRoot } = fixture();
  const refresh = mount();
  const first = spawn();
  const second = spawn();
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const fail = () => {
    throw new Error('unavailable');
  };
  if (failure === 'parse') vi.spyOn(CSSStyleSheet.prototype, 'replaceSync').mockImplementationOnce(fail);
  else vi.spyOn(second.root, 'adoptedStyleSheets', 'set').mockImplementation(fail);
  style.textContent = '.theme { color: blue; }';
  refresh(true);
  expect(warn).toHaveBeenCalledOnce();
  expect(shadowRoot.adoptedStyleSheets[0]).toBe(sheet);
  const roots = [first.root, second.root, spawn().root];
  const checkClones = (color: string) => {
    for (const root of roots) {
      expect(root.adoptedStyleSheets).toHaveLength(0);
      expect([...root.querySelectorAll('style')].map((el) => el.textContent)).toEqual([
        expect.stringContaining(color),
        expect.stringContaining('.static'),
      ]);
      expect(root.lastElementChild?.classList.contains(SURFACE_ROOT_CLASS)).toBe(true);
    }
  };
  checkClones('blue');
  style.textContent = '.theme { color: orange; }';
  refresh(false);
  checkClones('orange');
});

it('switches existing satellites to clones when a new satellite cannot adopt, then retries after cleanup', () => {
  const { mount, spawn } = fixture();
  mount();
  const first = spawn();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(ShadowRoot.prototype, 'adoptedStyleSheets', 'set').mockImplementationOnce(() => {
    throw new Error('cannot adopt');
  });
  const second = spawn();
  for (const { root } of [first, second]) {
    expect(root.adoptedStyleSheets).toHaveLength(0);
    expect(root.querySelectorAll('style')).toHaveLength(2);
  }
  first.destroy();
  second.destroy();
  expect(spawn().root.adoptedStyleSheets).toHaveLength(2);
});

it('keeps in-tree styles when adopted sheets are inaccessible on both roots', () => {
  const { mount, spawn, shadowRoot, style } = fixture();
  shadowRoot.adoptedStyleSheets = [];
  const refresh = mount();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const fail = () => {
    throw new Error('inaccessible sheets');
  };
  const read = vi.spyOn(shadowRoot, 'adoptedStyleSheets', 'get').mockImplementation(fail);
  const first = spawn();
  Object.defineProperty(first.root, 'adoptedStyleSheets', { get: fail, set: fail });
  const second = spawn();
  expect(read).toHaveBeenCalledOnce();
  expect(first.root.querySelector('style')?.textContent).toBe(style.textContent);
  style.textContent = '.theme { color: blue; }';
  refresh(true);
  for (const { root } of [first, second]) {
    expect(root.querySelectorAll('style')).toHaveLength(1);
    expect(root.querySelector('style')?.textContent).toBe(style.textContent);
  }
});

it('skips only unreadable rules and clears immutable lists when cloning styles', () => {
  const { mount, spawn, sheet, style, shadowRoot } = fixture();
  const blocked = new CSSStyleSheet();
  Object.defineProperty(blocked, 'cssRules', {
    get() {
      throw new Error('unreadable rules');
    },
  });
  shadowRoot.adoptedStyleSheets = [blocked, sheet];
  const refresh = mount();
  const { root } = spawn();
  Object.freeze(root.adoptedStyleSheets);
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(CSSStyleSheet.prototype, 'replaceSync').mockImplementationOnce(() => {
    throw new Error('cannot parse');
  });
  style.textContent = '.theme { color: blue; }';
  refresh(true);
  expect(root.adoptedStyleSheets).toHaveLength(0);
  for (const target of [root, spawn().root]) {
    expect([...target.querySelectorAll('style')].map((el) => el.textContent)).toEqual([
      style.textContent,
      expect.stringContaining('.static'),
    ]);
  }
});

it('rolls back a failed creation and retries with fresh styles and an active observer', () => {
  const { mount, spawn, style } = fixture();
  mount();
  const observe = vi.spyOn(MutationObserver.prototype, 'observe').mockImplementationOnce(() => {
    throw new Error('cannot observe');
  });
  expect(spawn).toThrow('cannot observe');
  expect(document.querySelector(SATELLITE_TAG)).toBeNull();
  style.textContent = '.theme { color: blue; }';
  const { root } = spawn();
  expect(observe).toHaveBeenCalledTimes(2);
  expect(document.querySelectorAll(SATELLITE_TAG)).toHaveLength(1);
  expect(root.adoptedStyleSheets[0]?.cssRules[0]?.cssText).toContain('blue');
});

it('keeps reduced motion in sync on the surface and satellites across both transitions', () => {
  const { mount, spawn, rootElement } = fixture();
  const first = spawn();
  const refresh = mount(true);
  const roots = [rootElement, first.root.lastElementChild!, spawn().root.lastElementChild!];
  const checkMotion = (enabled: boolean) => {
    for (const root of roots) {
      expect(root.getAttribute('data-respect-reduced-motion')).toBe(enabled ? 'true' : null);
    }
  };
  checkMotion(true);
  refresh(false);
  roots.push(spawn().root.lastElementChild!);
  checkMotion(false);
  refresh(true);
  checkMotion(true);
});
