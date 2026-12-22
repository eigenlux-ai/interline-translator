// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { MantineProvider } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { emitPageTranslationState, onFreshTranslation, onSetPageTranslation } from '@/core/page-translation-bridge';
import { interlineTheme } from '@/react-app/managers/VisualManager/theme';
import { actAsUser, fromPageScript } from '@/react-app/user-events.test-util';
import { m } from '@/paraglide/messages.js';
import FloatingBallApp from './App';

/**
 * The seal's interaction contract: main seal = direct translate toggle (over
 * the in-page bridge), small settings seal = panel entry, tuck = idle half-hide with
 * press-to-reveal. Drag/snap geometry and the tuck DECISION are covered by
 * geometry.test; the carved visuals need a real browser. What can break
 * silently here is the wiring — pinned below.
 */

// The panel's writes go through the background gateway — stub the proxy so the
// patch promise is ours to hold open (the live-apply ordering case below).
const { patch, sendMessage } = vi.hoisted(() => ({
  patch: vi.fn<(p: object) => Promise<void>>(async () => {}),
  sendMessage: vi.fn(async () => {}),
}));
vi.mock('@/core/messaging', () => ({ sendMessage }));
vi.mock('@/services/config/public', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/config/public')>()),
  getConfigService: () => ({ patch }),
}));

// happy-dom has no pointer-capture implementation; the ball's drag handling
// calls setPointerCapture on pointerdown, so give it a no-op.
let stopActing: () => void;
beforeEach(() => {
  stopActing = actAsUser();
  const proto = Element.prototype as unknown as Record<string, unknown>;
  proto.setPointerCapture ??= () => {};
  proto.releasePointerCapture ??= () => {};
  patch.mockClear(); // call counts must not depend on test order
});

afterEach(() => {
  stopActing();
  cleanup();
});

function mountBall() {
  return render(
    <MantineProvider theme={interlineTheme}>
      <FloatingBallApp />
    </MantineProvider>
  );
}

const pointer = (type: string) => new PointerEvent(type, { bubbles: true, composed: true });
const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

const mainSeal = (c: HTMLElement) => c.querySelector<HTMLElement>(`button[aria-label="${m.ball_page_translation()}"]`)!;
const subSeal = (c: HTMLElement) => c.querySelector<HTMLElement>(`[aria-label="${m.ball_open_panel()}"]`);
const interleaveToggle = (c: HTMLElement) => {
  const label = [...c.querySelectorAll('*')].find((el) => el.textContent === m.interleave_label())!;
  return label.parentElement!.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
};

/** The seal is BORN tucked — a first press only reveals it. */
function reveal(c: HTMLElement) {
  clickMain(c);
}

/** A click (no drag): pointerdown + pointerup on the main seal. */
function clickMain(c: HTMLElement) {
  const seal = mainSeal(c);
  act(() => {
    seal.dispatchEvent(pointer('pointerdown'));
    seal.dispatchEvent(pointer('pointerup'));
  });
}

/** A click from a page script reaching into the open shadow root. */
const scriptClick = (el: HTMLElement) =>
  void el.dispatchEvent(fromPageScript(new MouseEvent('click', { bubbles: true, cancelable: true })));

/** Collect requestSetPageTranslation calls for the duration of `fn`. */
async function withRequests(fn: (requests: boolean[]) => Promise<void> | void) {
  const requests: boolean[] = [];
  const off = onSetPageTranslation((enabled) => requests.push(enabled));
  try {
    await fn(requests);
  } finally {
    off();
  }
}

describe('main seal — the direct translate toggle', () => {
  it('a click requests translation over the bridge and does NOT open the panel', async () => {
    await withRequests(async (requests) => {
      const { baseElement } = mountBall();
      await act(() => tick());
      reveal(baseElement); // born tucked — the first press only reveals
      expect(requests).toEqual([]);
      clickMain(baseElement);
      expect(requests).toEqual([true]);
      expect(baseElement.textContent).not.toContain(m.ball_style()); // no panel
    });
  });

  it('retains its accessible name while its pressed state and next action follow the owner', async () => {
    await withRequests(async (requests) => {
      const { baseElement } = mountBall();
      await act(() => tick());
      const seal = mainSeal(baseElement);
      expect(seal.getAttribute('aria-pressed')).toBe('false');
      expect(seal.title).toBe(m.ball_action_translate());
      act(() => emitPageTranslationState(true));
      expect(seal.getAttribute('aria-label')).toBe(m.ball_page_translation());
      expect(seal.title).toBe(m.ball_action_restore());
      expect(seal.getAttribute('aria-pressed')).toBe('true');
      clickMain(baseElement);
      expect(requests).toEqual([false]); // restore
    });
  });
});

describe('main seal — dragging', () => {
  for (const ending of ['pointercancel', 'lostpointercapture']) {
    it(`snaps an interrupted drag on ${ending} without toggling translation`, async () => {
      await withRequests(async (requests) => {
        const { baseElement } = mountBall();
        await act(() => tick());
        reveal(baseElement);
        const seal = mainSeal(baseElement);
        const root = baseElement.querySelector<HTMLElement>('[data-omni-selection-ui]')!;
        const send = (type: string, clientX: number, clientY: number) =>
          act(() => {
            seal.dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0, pointerId: 1, clientX, clientY }));
          });
        send('pointerdown', parseFloat(root.style.left) + 10, parseFloat(root.style.top) + 10);
        send('pointermove', 110, 210);
        expect(root.style.left).toBe('100px');
        send(ending, 110, 210);
        expect(root.style.left).toBe('8px');
        expect(root.style.top).toBe('200px');
        expect(seal.style.cursor).toBe('pointer');
        send('pointerup', 110, 210);
        expect(requests).toEqual([]);
      });
    });
  }

  it('moves immediately while held, snaps on release, and never toggles translation', async () => {
    await withRequests(async (requests) => {
      const { baseElement } = mountBall();
      await act(() => tick());
      reveal(baseElement);
      const seal = mainSeal(baseElement);
      const root = baseElement.querySelector<HTMLElement>('[data-omni-selection-ui]')!;
      const x = parseFloat(root.style.left) + 10;
      const y = parseFloat(root.style.top) + 10;
      const send = (type: string, clientX: number, clientY: number) =>
        act(() => {
          seal.dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0, pointerId: 1, clientX, clientY }));
        });
      send('pointerdown', x, y);
      send('pointermove', 110, 210); // before the 350ms long-press timer
      expect(root.style.left).toBe('100px');
      expect(root.style.top).toBe('200px');
      expect(seal.style.cursor).toBe('grabbing');
      send('pointerup', 110, 210);
      expect(root.style.left).toBe('8px'); // nearer left edge
      expect(root.style.top).toBe('200px');
      expect(seal.style.cursor).toBe('pointer');
      expect(requests).toEqual([]);
    });
  });
});

describe('main seal — keyboard activation', () => {
  it('Enter/Space (synthetic click, detail 0) works: first press reveals, second toggles', async () => {
    await withRequests(async (requests) => {
      const { baseElement } = mountBall();
      await act(() => tick());
      // Keyboard activation fires a click with detail 0 and NO pointer events.
      const kbClick = () =>
        act(() => {
          mainSeal(baseElement).dispatchEvent(new MouseEvent('click', { detail: 0, bubbles: true }));
        });
      kbClick(); // born tucked → reveal only
      expect(requests).toEqual([]);
      kbClick(); // revealed → toggles translation
      expect(requests).toEqual([true]);
    });
  });
});

describe('Small settings seal — the panel entry', () => {
  it('keeps focus in the panel flow when a screen reader sends a mouse click on a keyboard-focused button', async () => {
    const view = mountBall();
    await act(() => tick());
    reveal(view.baseElement);
    const opener = subSeal(view.baseElement)!;
    act(() => opener.focus());
    fireEvent.click(opener, { detail: 1 });
    const close = await view.findByRole('button', { name: m.ball_close_panel() });
    await waitFor(() => expect(document.activeElement).toBe(close));
    fireEvent.click(close, { detail: 1 });
    await waitFor(() => expect(document.activeElement).toBe(subSeal(view.baseElement)));
  });

  it('focuses the mounted keyboard panel and closes the language list before returning to its opener', async () => {
    const view = mountBall();
    await act(() => tick());
    reveal(view.baseElement);
    fireEvent.click(subSeal(view.baseElement)!, { detail: 0 });
    const close = await view.findByRole('button', { name: m.ball_close_panel() });
    await waitFor(() => expect(document.activeElement).toBe(close));
    expect(view.getByRole('region', { name: m.ball_page_translation() })).toBeTruthy();
    expect(view.getByRole('radiogroup', { name: m.display_label() })).toBeTruthy();
    expect(view.getByRole('radiogroup', { name: m.settings_font_title() })).toBeTruthy();
    const select = view.getByRole('combobox', { name: m.ball_target() });
    act(() => select.focus());
    fireEvent.keyDown(select, { key: 'ArrowDown', code: 'ArrowDown' });
    await waitFor(() => expect(select.getAttribute('aria-expanded')).toBe('true'));
    fireEvent.keyDown(select, { key: 'Escape' });
    await waitFor(() => expect(select.getAttribute('aria-expanded')).toBe('false'));
    expect(subSeal(view.baseElement)).toBeNull();
    fireEvent.keyDown(select, { key: 'Escape' });
    await waitFor(() => expect(document.activeElement).toBe(subSeal(view.baseElement)));
  });

  it('leaves host focus alone on pointer open, pointer close, and outside dismissal', async () => {
    const view = mountBall();
    const outside = document.createElement('input');
    view.container.appendChild(outside);
    outside.focus();
    await act(() => tick());
    reveal(view.baseElement);
    fireEvent.click(subSeal(view.baseElement)!, { detail: 1 });
    const close = await view.findByRole('button', { name: m.ball_close_panel() });
    expect(document.activeElement).toBe(outside);
    fireEvent.click(close, { detail: 1 });
    expect(document.activeElement).toBe(outside);
    fireEvent.click(subSeal(view.baseElement)!, { detail: 0 });
    await waitFor(() => expect(document.activeElement).toBe(view.getByRole('button', { name: m.ball_close_panel() })));
    fireEvent.pointerDown(outside);
    outside.focus();
    await waitFor(() => expect(subSeal(view.baseElement)).not.toBeNull());
    expect(document.activeElement).toBe(outside);
  });

  it('gives compact swatches their own dark paper above the elevated panel', async () => {
    const view = mountBall();
    await act(() => tick());
    reveal(view.baseElement);
    act(() => subSeal(view.baseElement)!.click());
    await view.findByRole('button', { name: m.ball_close_panel() });
    const swatches = view.baseElement.querySelectorAll<HTMLElement>('button[data-compact]');
    expect(swatches.length).toBeGreaterThan(0);
    for (const swatch of swatches)
      expect(swatch.style.getPropertyValue('--choice-paper')).toBe('var(--panel-swatch-paper)');
    const overlayCss = readFileSync('src/entrypoints/float-ui.content/Overlays.module.css', 'utf8');
    expect(overlayCss).toMatch(/\.panel\s*\{[^}]*--panel-swatch-paper:\s*var\(--mantine-color-default\)/);
    expect(overlayCss).toMatch(
      /\[data-mantine-color-scheme='dark'\]\) \.panel\s*\{[^}]*--panel-swatch-paper:\s*#30261d/i
    );
  });

  it('opens the panel; outside pointerdown and Escape both dismiss it', async () => {
    const { baseElement } = mountBall();
    await act(() => tick());
    reveal(baseElement); // sub seal is unclickable while tucked
    act(() => subSeal(baseElement)!.click());
    await act(() => tick());
    expect(baseElement.textContent).toContain(m.ball_style()); // panel open
    expect(subSeal(baseElement)).toBeNull(); // entry unmounts while panel occupies its spot

    // Inside the panel: stays open.
    const panelLabel = [...baseElement.querySelectorAll('*')].find(
      (el) => el.textContent === m.ball_style()
    ) as HTMLElement;
    act(() => {
      panelLabel.dispatchEvent(pointer('pointerdown'));
    });
    expect(baseElement.textContent).toContain(m.ball_style());

    // Outside (host page): closes.
    act(() => {
      // eslint-disable-next-line no-restricted-syntax -- body IS the host page here (the outside being clicked), not a mount point
      document.body.dispatchEvent(pointer('pointerdown'));
    });
    await waitFor(() => expect(baseElement.textContent).not.toContain(m.ball_style()));

    // Escape: closes too.
    act(() => subSeal(baseElement)!.click());
    await act(() => tick());
    expect(baseElement.textContent).toContain(m.ball_style());
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    await waitFor(() => expect(baseElement.textContent).not.toContain(m.ball_style()));
  });
});

describe('tuck — born half-hidden, press to reveal', () => {
  it('mounts tucked; the first press reveals without acting, the next click acts', async () => {
    await withRequests(async (requests) => {
      const { baseElement } = mountBall();
      await act(() => tick());
      expect(mainSeal(baseElement).style.transform).toContain('translateX'); // born at the edge
      expect(subSeal(baseElement)!.getAttribute('tabindex')).toBe('-1'); // hidden entry untabbable

      clickMain(baseElement); // tucked press = reveal only
      expect(requests).toEqual([]);
      expect(mainSeal(baseElement).style.transform || '').not.toContain('translateX');
      // the settings seal uses a stamp-down entrance during its reveal
      expect(subSeal(baseElement)!.style.animation).toContain('sub-stamp');

      clickMain(baseElement); // now revealed: the click acts
      expect(requests).toEqual([true]);
    });
  });

  it('reveals the tucked seal without a slide, stamp or hover lift under reduced motion', async () => {
    const match = window.matchMedia.bind(window);
    const media = vi.spyOn(window, 'matchMedia').mockImplementation((query) => {
      const list = match(query);
      if (query === '(prefers-reduced-motion: reduce)') Object.defineProperty(list, 'matches', { value: true });
      return list;
    });
    onTestFinished(() => media.mockRestore());
    const { baseElement } = mountBall();
    await act(() => tick());
    const seal = mainSeal(baseElement);
    expect(seal.style.transition).toBe('none');
    expect(seal.style.transform).toContain('translateX');
    fireEvent.pointerOver(seal);
    const settings = subSeal(baseElement)!;
    fireEvent.pointerOver(settings);
    expect(seal.style.transform).toBe('');
    expect(settings.style.transform).toBe('');
    expect(settings.style.animation).toBe('');
    expect(settings.style.transition).toBe('none');
  });

  it('the invisible hit strip only exists while tucked — a visible seal covers no host page', async () => {
    await withRequests(async () => {
      const { baseElement } = mountBall();
      await act(() => tick());
      // Tucked: the strip is the only way to catch a seal that is mostly past
      // the viewport edge.
      expect(baseElement.querySelector('[data-omni-hit-strip]')).not.toBeNull();

      clickMain(baseElement); // reveal
      await act(() => tick());
      // Revealed and unhovered: a 34px seal needs no 12px apron over the page.
      expect(baseElement.querySelector('[data-omni-hit-strip]')).toBeNull();
    });
  });
});

/**
 * Live-apply ordering: target language/style changes re-translate the page, and the re-run
 * must wait for the config write — the owner re-READS the config, so a re-run
 * that starts first silently repeats the previous language.
 */
describe('live-apply — a setting change re-translates only after the write lands', () => {
  it('holds the re-translate request until getConfigService().patch resolves', async () => {
    let land!: () => void;
    patch.mockImplementationOnce(() => new Promise<void>((resolve) => (land = resolve)));
    await withRequests(async (requests) => {
      const { baseElement } = mountBall();
      await act(() => tick());
      reveal(baseElement); // born tucked — the sub seal is unclickable until revealed
      act(() => emitPageTranslationState(true)); // owner: the page IS translated
      act(() => subSeal(baseElement)!.click());
      await act(() => tick());

      // The hover rides in the SAME batch as the toggle on purpose: React only
      // evaluates a setState updater eagerly while the fiber has no pending
      // update, so a pointer landing on the seal (setHover + reveal) is what
      // pushes the config updater into the render phase — the window where a
      // write issued from inside it escapes the promise we return.
      act(() => {
        baseElement
          .querySelector('[data-omni-selection-ui]')!
          .dispatchEvent(new PointerEvent('pointerover', { bubbles: true, composed: true }));
        interleaveToggle(baseElement).click();
      });
      expect(patch).toHaveBeenCalledTimes(1); // exactly one RPC per click
      expect(Object.keys(patch.mock.calls[0][0])).toEqual(['appearance']); // only the changed section
      await act(() => tick());
      expect(requests).toEqual([]); // the write is still in flight — nothing may re-run yet

      act(() => land());
      await act(() => tick());
      expect(requests).toEqual([true]); // now the owner re-translates, on the new config
    });
  });
});

describe('panel — re-translate', () => {
  const retranslateButton = (c: HTMLElement) =>
    [...c.querySelectorAll('button')].find((b) => b.textContent === m.ball_retranslate()) ?? null;
  it('is offered only while the page is translated, and only a real click asks the owner', async () => {
    const fresh: number[] = [];
    const off = onFreshTranslation(() => fresh.push(1));
    try {
      const { baseElement } = mountBall();
      await act(() => tick());
      reveal(baseElement);
      act(() => subSeal(baseElement)!.click());
      await act(() => tick());
      expect(retranslateButton(baseElement)).toBeNull(); // nothing to re-translate yet

      act(() => emitPageTranslationState(true));
      await act(() => tick());
      const button = retranslateButton(baseElement)!;
      expect(button).not.toBeNull();

      act(() => scriptClick(button));
      expect(fresh).toEqual([]);
      act(() => button.click());
      expect(fresh).toEqual([1]);
    } finally {
      off();
    }
  });
});

describe('input made by a page script', () => {
  async function openPanel() {
    const view = mountBall();
    await act(() => tick());
    reveal(view.baseElement);
    act(() => subSeal(view.baseElement)!.click());
    await view.findByRole('button', { name: m.ball_close_panel() });
    return view;
  }

  it('cannot toggle the page through the seal, by click or by pointer', async () => {
    await withRequests(async (requests) => {
      const { baseElement } = mountBall();
      await act(() => tick());
      reveal(baseElement);
      act(() => {
        for (const type of ['pointerdown', 'pointerup'])
          mainSeal(baseElement).dispatchEvent(fromPageScript(pointer(type)));
        scriptClick(mainSeal(baseElement));
      });
      // Nor release a press the user is still holding.
      act(() => {
        mainSeal(baseElement).dispatchEvent(pointer('pointerdown'));
        mainSeal(baseElement).dispatchEvent(fromPageScript(pointer('pointerup')));
      });
      expect(requests).toEqual([]);
    });
  });

  it('cannot use the panel to translate, write settings or open a tab', async () => {
    await withRequests(async (requests) => {
      const view = await openPanel();
      sendMessage.mockClear();
      act(() => {
        scriptClick(view.getByRole('button', { name: m.ball_action_translate() }));
        scriptClick(view.getByRole('button', { name: m.popup_open_settings() }));
        scriptClick(view.getByRole('radio', { name: m.display_original() }));
        scriptClick(view.getByText(m.display_original()));
        scriptClick(view.getByRole('switch', { name: m.ball_always_site() }));
        scriptClick(view.getByText(m.ball_always_site()));
        scriptClick(view.getByRole('button', { name: m.style_aria({ label: m.style_card() }) }));
      });
      expect(requests).toEqual([]);
      expect(patch).not.toHaveBeenCalled();
      expect(sendMessage).not.toHaveBeenCalled();

      fireEvent.click(view.getByRole('radio', { name: m.display_original() }));
      fireEvent.click(view.getByRole('switch', { name: m.ball_always_site() }));
      expect(patch).toHaveBeenCalledTimes(2);
      fireEvent.click(view.getByRole('button', { name: m.popup_open_settings() }));
      expect(sendMessage).toHaveBeenCalledWith('openOptionsPage', undefined);
    });
  });

  it('cannot pick a language, while Enter from the user still does', async () => {
    const view = await openPanel();
    const select = view.getByRole('combobox', { name: m.ball_target() });
    const key = (code: string) => new KeyboardEvent('keydown', { key: code, code, bubbles: true, cancelable: true });
    act(() => select.focus());
    fireEvent(select, key('ArrowDown'));
    await waitFor(() => expect(select.getAttribute('aria-expanded')).toBe('true'));
    fireEvent(select, key('ArrowDown'));
    act(() => scriptClick(view.getAllByRole('option', { hidden: true })[2]));
    fireEvent(select, fromPageScript(key('Enter')));
    expect(patch).not.toHaveBeenCalled();
    fireEvent(select, key('Enter'));
    expect(patch).toHaveBeenCalledOnce();
    // The user's Enter does not vouch for later script clicks.
    act(() => scriptClick(view.getAllByRole('option', { hidden: true })[0]));
    expect(patch).toHaveBeenCalledOnce();
  });
});

it('reports a refused setting, shows the saved value again and does not re-translate', async () => {
  const notice = vi.spyOn(notifications, 'show');
  onTestFinished(() => {
    notice.mockRestore();
    notifications.clean();
  });
  await withRequests(async (requests) => {
    const view = mountBall();
    await act(() => tick());
    reveal(view.baseElement);
    act(() => emitPageTranslationState(true));
    act(() => subSeal(view.baseElement)!.click());
    await view.findByRole('button', { name: m.ball_close_panel() });
    patch.mockRejectedValueOnce(new Error('storage full'));
    const toggle = interleaveToggle(view.baseElement);
    const before = toggle.checked;
    await act(async () => {
      toggle.click();
      await tick();
    });
    expect(notice).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ message: m.backup_save_failed({ error: 'storage full' }) })
    );
    expect(interleaveToggle(view.baseElement).checked).toBe(before);
    expect(requests).toEqual([]);
  });
});

it('stays put while the page is pinch-zoomed, and follows a real viewport change', async () => {
  // Pinch zoom divides the VISUAL viewport by `scale`; fixed positioning keeps
  // using the layout viewport, which is width * scale throughout.
  const viewport = Object.assign(new EventTarget(), { width: 800, height: 600, scale: 1 });
  Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
  onTestFinished(() => void Reflect.deleteProperty(window, 'visualViewport'));
  const { baseElement } = mountBall();
  await act(() => tick());
  const root = baseElement.querySelector<HTMLElement>('[data-omni-selection-ui]')!;
  const place = () => [root.style.left, root.style.top];
  const resize = (next: object) => act(() => void Object.assign(viewport, next).dispatchEvent(new Event('resize')));
  const before = place();
  expect(before[0]).toBe('758px'); // 800 - ball 34 - margin 8
  resize({ width: 320, height: 240, scale: 2.5 });
  expect(place()).toEqual(before);
  resize({ width: 1000, height: 600, scale: 1 });
  expect(root.style.left).toBe('958px');
});
