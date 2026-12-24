// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { MantineProvider } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { storage } from '#imports';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { interlineTheme } from '@/react-app/managers/VisualManager/theme';
import { actAsUser, fromPageScript } from '@/react-app/user-events.test-util';
import { m } from '@/paraglide/messages.js';
import { defaultPublicConfig, PUBLIC_CONFIG_KEY } from '@/services/config/public';
import { SelectionProviderError } from '@/services/stream';
import SelectionApp from './App';

/**
 * Selection UI lifecycle — pinned here because the live loop can't verify it:
 * scroll events ride the frame lifecycle, and an automation-driven Chrome
 * window often doesn't paint (rAF dead → no scroll events → false negative).
 */

vi.mock('@/services/stream/client', () => ({
  streamTranslate: vi.fn(async function* () {
    yield '译文';
  }),
  streamAnnotate: vi.fn(async function* () {
    yield '· 惯用语:字面是断腿,实义是祝好运';
  }),
}));

function mockSelection(text: string, rect: Partial<DOMRect>, focus?: { node: Node; offset: number }) {
  const range = document.createRange();
  range.selectNodeContents(document.createTextNode(text));
  range.getBoundingClientRect = () =>
    ({ left: 0, right: 0, top: 0, bottom: 0, width: 10, height: 10, ...rect }) as DOMRect;
  vi.stubGlobal('getSelection', () => ({
    toString: () => text,
    rangeCount: 1,
    getRangeAt: () => range,
    removeAllRanges: () => {},
    focusNode: focus?.node ?? null,
    focusOffset: focus?.offset ?? 0,
  }));
  (window as unknown as { getSelection: unknown }).getSelection = globalThis.getSelection;
}

/**
 * happy-dom has no layout, so a real (caret) Range measures to all zeros and
 * caretRectAtFocus gives up. Pin the caret rect for one test; the selection's
 * own bounding box comes from the mock range and stays independent.
 */
function stubCaretRect(rect: Partial<DOMRect>) {
  const spy = vi
    .spyOn(Range.prototype, 'getBoundingClientRect')
    .mockReturnValue({ x: 0, y: 0, left: 0, top: 0, right: 0, bottom: 0, width: 1, height: 16, ...rect } as DOMRect);
  onTestFinished(() => spy.mockRestore());
}

/** A click from a page script reaching into the open shadow root. */
const scriptClick = (target: HTMLElement) =>
  void target.dispatchEvent(fromPageScript(new MouseEvent('click', { bubbles: true, cancelable: true })));

const mouseUp = () => document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const keyUp = (key: string, mods: KeyboardEventInit = {}) =>
  document.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true, ...mods }));

function pill(container: HTMLElement): HTMLElement | null {
  // A stable testid, NOT the aria-label: the label is localized copy that may
  // be reworded or follow a different locale than the test env resolves to.
  return container.querySelector('[data-testid="omni-selection-pill"]');
}

/** The card's drag handle (the header) — present only while the card is open. */
function handle(container: HTMLElement): HTMLElement | null {
  return container.querySelector('[data-testid="omni-selection-drag-handle"]');
}

function cardBox(container: HTMLElement): HTMLElement {
  return container.querySelector('[data-omni-selection-ui]') as HTMLElement;
}

/**
 * One pointer stream for the drag contract: a single pointer id throughout
 * (one mouse, one finger) and client coordinates like a real gesture.
 */
function sendPointer(
  target: HTMLElement,
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel' | 'lostpointercapture',
  x: number,
  y: number
) {
  fireEvent(
    target,
    new PointerEvent(type, { bubbles: true, composed: true, button: 0, pointerId: 1, clientX: x, clientY: y })
  );
}

/** Click Translate and wait for the streamed card — the handle only exists when open. */
async function openCard(baseElement: HTMLElement) {
  await act(async () => {
    pill(baseElement)!.click();
    await tick(40);
  });
}

let stopActing: () => void;
beforeEach(() => {
  stopActing = actAsUser();
});
afterEach(() => {
  stopActing();
  cleanup();
  vi.unstubAllGlobals();
});

async function mountWithSelection(rect: Partial<DOMRect> = { left: 100, bottom: 100 }) {
  const utils = render(
    <MantineProvider theme={interlineTheme}>
      <SelectionApp />
    </MantineProvider>
  );
  mockSelection('hello world selection', rect);
  await act(async () => {
    mouseUp();
    await tick();
  });
  return utils;
}

describe('SelectionApp', () => {
  it('shows the pill on selection and dismisses it on page scroll', async () => {
    const { baseElement } = await mountWithSelection();
    expect(pill(baseElement)).not.toBeNull();

    await act(async () => {
      document.dispatchEvent(new Event('scroll'));
      await tick();
    });
    // position:fixed doesn't follow the page — after a scroll it must go away.
    expect(pill(baseElement)).toBeNull();
  });

  it('keeps host focus when a pointer opens the card', async () => {
    const { baseElement, container } = await mountWithSelection();
    const outside = document.createElement('button');
    container.appendChild(outside);
    outside.focus();
    const trigger = pill(baseElement)!;
    expect(trigger.title).toBe(m.sel_translate_aria());
    expect(fireEvent.mouseDown(trigger)).toBe(false);
    fireEvent.click(trigger, { detail: 1 });
    await waitFor(() => expect(handle(baseElement)).not.toBeNull());
    expect(document.activeElement).toBe(outside);
  });

  it('names the copy action as copied only after a successful write', async () => {
    const write = vi.spyOn(navigator.clipboard, 'writeText');
    onTestFinished(() => write.mockRestore());
    const { baseElement } = await mountWithSelection();
    await openCard(baseElement);
    const copy = baseElement.querySelector<HTMLElement>(`[aria-label="${m.sel_copy()}"]`)!;
    write.mockRejectedValueOnce(new Error('denied'));
    await act(async () => copy.click());
    expect(copy.getAttribute('aria-label')).toBe(m.sel_copy());
    const pending = Promise.withResolvers<void>();
    write.mockReturnValueOnce(pending.promise);
    fireEvent.click(copy);
    expect(copy.getAttribute('aria-label')).toBe(m.sel_copy());
    await act(async () => pending.resolve());
    expect(copy.getAttribute('aria-label')).toBe(m.gloss_copied());
    expect(write).toHaveBeenLastCalledWith('译文');
  });

  it('shows and copies a translation without the placeholders a model invented', async () => {
    const { streamTranslate } = await import('@/services/stream/client');
    vi.mocked(streamTranslate).mockImplementationOnce(async function* () {
      yield '{{0}}干净的';
      yield '译文{{1}}';
    });
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValueOnce(undefined);
    onTestFinished(() => write.mockRestore());
    const { baseElement } = await mountWithSelection();
    await openCard(baseElement);
    await waitFor(() => expect(baseElement.textContent).toContain('干净的译文'));
    expect(baseElement.textContent).not.toContain('{{');
    await act(async () => baseElement.querySelector<HTMLElement>(`[aria-label="${m.sel_copy()}"]`)!.click());
    expect(write).toHaveBeenLastCalledWith('干净的译文');
  });

  it('ignores a late copy confirmation after re-translating the same selection', async () => {
    const { streamTranslate } = await import('@/services/stream/client');
    const translate = vi.mocked(streamTranslate).mockClear();
    translate.mockImplementationOnce(async function* () {
      yield 'First result';
    });
    translate.mockImplementationOnce(async function* () {
      yield 'New result';
    });
    const firstWrite = Promise.withResolvers<void>();
    const write = vi
      .spyOn(navigator.clipboard, 'writeText')
      .mockReturnValueOnce(firstWrite.promise)
      .mockResolvedValueOnce(undefined);
    onTestFinished(() => write.mockRestore());
    const view = await mountWithSelection();
    fireEvent.click(pill(view.baseElement)!);
    await view.findByText('First result');
    const copy = () => view.getByRole('button', { name: m.sel_copy() });
    fireEvent.click(copy());
    expect(write).toHaveBeenCalledWith('First result');

    await act(async () => view.getByRole('button', { name: m.sel_retranslate() }).click());
    await view.findByText('New result');
    expect(translate).toHaveBeenCalledTimes(2);
    expect(translate.mock.calls[1][0].text).toBe(translate.mock.calls[0][0].text);
    const currentCopy = copy();
    await act(async () => firstWrite.resolve());
    expect(currentCopy.isConnected).toBe(true);
    expect(currentCopy.getAttribute('aria-label')).toBe(m.sel_copy());

    await act(async () => copy().click());
    expect(write).toHaveBeenLastCalledWith('New result');
    expect(view.getByRole('button', { name: m.gloss_copied() })).toBeTruthy();
  });

  // A new gesture can translate exactly the same text. Deliver each old
  // stream event while the new card is pending, successful or retryable.
  describe.each(['pending', 'done', 'failed'])('same selection translated again (%s)', (state) => {
    it.each(['chunk', 'end', 'failure'])('ignores a late stream %s', async (event) => {
      const { streamTranslate } = await import('@/services/stream/client');
      const translate = vi.mocked(streamTranslate).mockClear();
      const old = Promise.withResolvers<void>();
      const current = Promise.withResolvers<string>();
      translate.mockImplementationOnce(async function* () {
        yield 'Partial result';
        await old.promise;
        if (event === 'failure') throw new Error('network error');
        if (event === 'chunk') yield ' stale continuation';
      });
      translate.mockImplementationOnce(async function* () {
        yield await current.promise;
      });
      const view = await mountWithSelection();
      fireEvent.click(pill(view.baseElement)!);
      await view.findByText('Partial result');
      mouseUp();
      fireEvent.click(await view.findByTestId('omni-selection-pill'));
      await view.findByText(m.common_translating());
      expect(translate).toHaveBeenCalledTimes(2);
      expect(translate.mock.calls[1][0].text).toBe(translate.mock.calls[0][0].text);
      expect(translate.mock.calls[0][2]?.aborted).toBe(true);

      const status = () => view.getByRole('status').textContent;
      const retry = () => view.getByRole('button', { name: m.common_retry() });
      const checkCard = () => {
        if (state === 'pending') {
          expect(view.getByText(m.common_translating())).toBeTruthy();
          expect(status()).toBe('');
        } else if (state === 'failed') {
          expect(retry()).toBeTruthy();
          expect(status()).toBe(m.error_timeout());
        } else {
          expect(view.getByText('Current result')).toBeTruthy();
          expect(status()).toBe(m.sel_translation_complete());
        }
      };
      if (state === 'done') await act(async () => current.resolve('Current result'));
      if (state === 'failed') await act(async () => current.reject(new Error('timeout')));
      checkCard();
      await act(async () => old.resolve());
      checkCard();

      if (state === 'pending') await act(async () => current.resolve('Current result'));
      if (state === 'failed') {
        translate.mockImplementationOnce(async function* () {
          yield 'Current result';
        });
        fireEvent.click(retry());
        expect(translate).toHaveBeenCalledTimes(3);
      }
      expect(await view.findByText('Current result')).toBeTruthy();
      expect(view.getByRole('button', { name: m.sel_copy() })).toBeTruthy();
    });
  });

  it('does NOT dismiss on scrolls originating inside its own UI (card overflow)', async () => {
    const { baseElement } = await mountWithSelection();
    const own = pill(baseElement)!.closest('[data-omni-selection-ui]')!;
    await act(async () => {
      own.dispatchEvent(new Event('scroll', { bubbles: false }));
      await tick();
    });
    expect(pill(baseElement)).not.toBeNull();
  });

  it('excludes our own injected translation from the selection source (translated-page sweep)', async () => {
    // A translated paragraph: source text + an injected gloss INSIDE it. A
    // sweep selects both; the pill must translate only the source.
    const p = document.createElement('p');
    p.textContent = 'The original English sentence. ';
    const gloss = document.createElement('aie-omt-block');
    gloss.setAttribute('data-omni-translated', '');
    gloss.textContent = '中文译文不应回喂。';
    p.appendChild(gloss);
    // eslint-disable-next-line no-restricted-syntax -- this IS host-page content (what the user selects), not surface UI
    document.body.appendChild(p);

    const { baseElement } = render(
      <MantineProvider theme={interlineTheme}>
        <SelectionApp />
      </MantineProvider>
    );
    // Real Range over the real DOM — reading the source must skip the gloss.
    // (happy-dom has no layout: stub the rect or the zero-size guard bails.)
    const range = document.createRange();
    range.selectNodeContents(p);
    range.getBoundingClientRect = () =>
      ({ left: 50, top: 40, right: 200, bottom: 60, width: 150, height: 20 }) as DOMRect;
    const winSel = {
      toString: () => p.textContent ?? '',
      rangeCount: 1,
      getRangeAt: () => range,
      removeAllRanges: () => {},
    };
    vi.stubGlobal('getSelection', () => winSel);
    (window as unknown as { getSelection: unknown }).getSelection = globalThis.getSelection;

    await act(async () => {
      mouseUp();
      await tick();
    });
    expect(pill(baseElement)).not.toBeNull();

    const { streamTranslate } = await import('@/services/stream/client');
    const spy = vi.mocked(streamTranslate);
    spy.mockClear();
    await act(async () => {
      pill(baseElement)!.click();
      await tick();
    });
    expect(spy).toHaveBeenCalledOnce();
    const sent = spy.mock.calls[0][0].text;
    expect(sent).toContain('The original English sentence.');
    expect(sent).not.toContain('中文译文'); // the gloss never rides along
  });

  it('dismisses on Escape', async () => {
    const { baseElement } = await mountWithSelection();
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await tick();
    });
    expect(pill(baseElement)).toBeNull();
  });

  it('clamps the pill into the viewport for selections at the right/bottom edge', async () => {
    window.innerWidth = 1000;
    window.innerHeight = 600;
    const { baseElement } = await mountWithSelection({ left: 990, bottom: 595 });
    const box = pill(baseElement)!.closest('[data-omni-selection-ui]') as HTMLElement;
    await waitFor(() => expect(box.style.left).not.toBe(''));
    expect(parseInt(box.style.left, 10)).toBeLessThanOrEqual(1000 - 36 - 8);
    expect(parseInt(box.style.top, 10)).toBeLessThanOrEqual(600 - 40);
  });

  it('annotation affordance exists only for LLM engines; expanding streams the notes', async () => {
    // Seed the projection with an LLM default engine (real storage, no mock).
    await storage.setItem(PUBLIC_CONFIG_KEY, {
      ...defaultPublicConfig(),
      defaultProviderLabel: 'My OpenAI',
      defaultProviderKind: 'openai',
    });

    const { baseElement } = await mountWithSelection();
    await act(async () => {
      pill(baseElement)!.click();
      await tick(40);
    });

    const toggle = [...baseElement.querySelectorAll('button')].find((b) => b.textContent?.includes(m.sel_notes()));
    expect(toggle).toBeDefined(); // LLM engine → the affordance exists
    await act(async () => {
      toggle!.click();
      await tick(40);
    });
    expect(baseElement.textContent).toContain('惯用语'); // notes streamed in

    const { streamAnnotate } = await import('@/services/stream/client');
    expect(vi.mocked(streamAnnotate)).toHaveBeenCalledOnce();
  });

  it('explains annotation errors and lets a retry recover without re-translating', async () => {
    await storage.setItem(PUBLIC_CONFIG_KEY, { ...defaultPublicConfig(), defaultProviderKind: 'openai' });
    const transport = await import('@/services/stream/client');
    vi.mocked(transport.streamAnnotate).mockImplementationOnce(async function* () {
      yield* [];
      throw new Error('network error');
    });
    const view = await mountWithSelection();
    await openCard(view.baseElement);
    const notes = view.getByRole('button', { name: new RegExp(m.sel_notes()) });
    fireEvent.click(notes);
    expect(await view.findByText(m.error_network())).toBeTruthy();
    fireEvent.click(view.getByRole('button', { name: m.common_retry() }));
    expect(await view.findByText(/惯用语/)).toBeTruthy();
    expect(view.queryByText(m.error_network())).toBeNull();
  });

  it('keeps the Notes failure in the active UI language and points the collapsed arrow into an RTL line', async () => {
    const config = { ...defaultPublicConfig(), uiLanguage: 'ar', defaultProviderKind: 'openai' } as const;
    await storage.setItem(PUBLIC_CONFIG_KEY, config);
    const { streamAnnotate } = await import('@/services/stream/client');
    vi.mocked(streamAnnotate).mockImplementationOnce(async function* () {
      yield* [];
      throw new Error('network error');
    });
    const view = await mountWithSelection();
    await openCard(view.baseElement);
    const toggle = view.getByRole('button', { name: new RegExp(m.sel_notes()) });
    expect(toggle.textContent).toContain('◂');
    fireEvent.click(toggle);
    const alert = await view.findByRole('alert');
    expect(alert.textContent).toBe(m.error_network({}, { locale: 'ar' }));
    await act(() => storage.setItem(PUBLIC_CONFIG_KEY, { ...config, uiLanguage: 'en' }));
    await waitFor(() => expect(alert.textContent).toBe(m.error_network({}, { locale: 'en' })));
    fireEvent.click(toggle);
    expect(toggle.textContent).toContain('▸');
  });

  it('localizes a translation failure again when the open card changes language', async () => {
    const config = { ...defaultPublicConfig(), uiLanguage: 'en' } as const;
    await storage.setItem(PUBLIC_CONFIG_KEY, config);
    const { streamTranslate } = await import('@/services/stream/client');
    vi.mocked(streamTranslate).mockImplementationOnce(async function* () {
      yield* [];
      throw new Error('network error');
    });
    const view = await mountWithSelection();
    await openCard(view.baseElement);
    const region = view.getByRole('status');
    expect(region.textContent).toBe(m.error_network({}, { locale: 'en' }));
    await act(() => storage.setItem(PUBLIC_CONFIG_KEY, { ...config, uiLanguage: 'de' }));
    const german = m.error_network({}, { locale: 'de' });
    await waitFor(() => expect(region.textContent).toBe(german));
    expect(view.getByRole('region').textContent).toContain(german);
  });

  it.each(['translate', 'annotate'])(
    'lets only the first %s failure announce via the engine notice, then the card announces retries',
    async (kind) => {
      await storage.setItem(PUBLIC_CONFIG_KEY, { ...defaultPublicConfig(), defaultProviderKind: 'openai' });
      const { streamTranslate, streamAnnotate } = await import('@/services/stream/client');
      const stream = kind === 'translate' ? streamTranslate : streamAnnotate;
      const failed = async function* () {
        yield* [];
        throw new SelectionProviderError('provider-unvalidated', { providerId: kind, reason: 'unvalidated' });
      };
      vi.mocked(stream).mockImplementationOnce(failed).mockImplementationOnce(failed);
      const notice = vi.spyOn(notifications, 'show');
      onTestFinished(() => {
        notice.mockRestore();
        notifications.clean();
      });
      const view = await mountWithSelection();
      await openCard(view.baseElement);
      if (kind === 'annotate') fireEvent.click(view.getByRole('button', { name: new RegExp(m.sel_notes()) }));
      const retry = await view.findByRole('button', { name: m.common_retry() });
      expect(view.getByRole('region').textContent).toContain(m.error_provider_unvalidated());
      expect(notice).toHaveBeenCalledTimes(1);
      expect(view.getByRole('status').textContent).not.toBe(m.error_provider_unvalidated());
      expect(view.queryByRole('alert')).toBeNull();
      fireEvent.click(retry);
      await waitFor(() =>
        expect(view.getByRole(kind === 'translate' ? 'status' : 'alert').textContent).toBe(
          m.error_provider_unvalidated()
        )
      );
      expect(notice).toHaveBeenCalledTimes(1);
    }
  );

  it('keeps the selection pill’s pressed background without scaling it', () => {
    const overlayCss = readFileSync('src/entrypoints/float-ui.content/Overlays.module.css', 'utf8');
    expect(overlayCss).toMatch(/\.pill:active\s*\{[^}]*background:/);
    const pillRules = overlayCss.match(/\.pill(?::active)?\s*\{[^}]*\}/g);
    expect(pillRules?.join(' ')).not.toMatch(/\bscale\b|\btransform\b/);
  });

  it('a clean stream that yields NOTHING renders Retry, not an empty card', async () => {
    // ai-sdk swallows provider errors on textStream (they arrive via onError);
    // the server now re-throws, but a genuinely empty completion still ends
    // clean with zero deltas. Either way the card must not look finished-empty.
    const { streamTranslate } = await import('@/services/stream/client');
    vi.mocked(streamTranslate).mockImplementationOnce(async function* () {
      /* clean completion, no deltas */
    });

    const { baseElement } = await mountWithSelection();
    await act(async () => {
      pill(baseElement)!.click();
      await tick(40);
    });
    await waitFor(() => expect(baseElement.textContent).toContain('翻译失败'));
    expect([...baseElement.querySelectorAll('button')].some((b) => b.textContent === '重试')).toBe(true);
  });

  it('with the free MT as default engine the annotation affordance does not exist', async () => {
    const { baseElement } = await mountWithSelection(); // empty storage → google-mt defaults
    await act(async () => {
      pill(baseElement)!.click();
      await tick(40);
    });
    expect([...baseElement.querySelectorAll('button')].some((b) => b.textContent?.includes(m.sel_notes()))).toBe(false);
    expect(baseElement.textContent).toContain('译文'); // translation itself unaffected
  });

  // Keyboard selection (Shift+arrows, ⌘/Ctrl-A) must reach the same card the
  // mouse does — the pill was mouseup-only, so keyboard users saw nothing.
  describe('keyboard selection route', () => {
    async function mountForKeyboard() {
      window.innerWidth = 1024;
      window.innerHeight = 768;
      const utils = render(
        <MantineProvider theme={interlineTheme}>
          <SelectionApp />
        </MantineProvider>
      );
      // A real host text node to put the caret in, plus a caret rect far from
      // the selection's bounding box so the assertion can tell them apart.
      const host = document.createElement('p');
      host.textContent = 'keyboard selected sentence';
      // eslint-disable-next-line no-restricted-syntax -- host-page content (what the user selects), not surface UI
      document.body.appendChild(host);
      onTestFinished(() => host.remove());
      mockSelection('keyboard selected sentence', { left: 100, bottom: 100 }, { node: host.firstChild!, offset: 9 });
      stubCaretRect({ left: 340, bottom: 240 });
      return utils;
    }

    it('shows the pill after a Shift+arrow selection, anchored at the caret', async () => {
      const { baseElement } = await mountForKeyboard();
      await act(async () => {
        keyUp('ArrowRight', { shiftKey: true });
        await tick(240);
      });
      const shown = pill(baseElement);
      expect(shown).not.toBeNull();
      const box = shown!.closest('[data-omni-selection-ui]') as HTMLElement;
      // Caret rect, NOT the bounding box (left 100 / bottom 100) — the keyboard
      // route has no pointer position to fall back to.
      expect(parseInt(box.style.left, 10)).toBe(340);
      expect(parseInt(box.style.top, 10)).toBe(246);
    });

    it('⌘/Ctrl-A also settles a selection', async () => {
      const { baseElement } = await mountForKeyboard();
      await act(async () => {
        keyUp('a', { ctrlKey: true });
        await tick(240);
      });
      expect(pill(baseElement)).not.toBeNull();
    });

    it('waits for the gesture to settle: nothing appears mid-extension', async () => {
      const { baseElement } = await mountForKeyboard();
      // A burst of presses, none of them the end of the gesture.
      await act(async () => {
        keyUp('ArrowRight', { shiftKey: true });
        await tick(60);
        keyUp('ArrowRight', { shiftKey: true });
        await tick(60);
        keyUp('ArrowRight', { shiftKey: true });
        await tick(60);
      });
      expect(pill(baseElement)).toBeNull(); // still extending → no pill yet
      await act(async () => {
        await tick(240);
      });
      expect(pill(baseElement)).not.toBeNull(); // one settle, after the burst
    });

    it('a plain arrow collapses the selection and takes the pill with it', async () => {
      const { baseElement } = await mountForKeyboard();
      await act(async () => {
        keyUp('ArrowRight', { shiftKey: true });
        await tick(240);
      });
      expect(pill(baseElement)).not.toBeNull();

      mockSelection('', { left: 100, bottom: 100 }); // arrow key collapsed it
      await act(async () => {
        keyUp('ArrowRight');
        await tick(240);
      });
      // No stale pill left hovering over a caret the user walked away from.
      expect(pill(baseElement)).toBeNull();
    });

    it('Tab claims the keyboard-summoned pill, and the card is button-operable', async () => {
      const { baseElement } = await mountForKeyboard();
      await act(async () => {
        keyUp('ArrowRight', { shiftKey: true });
        await tick(240);
      });
      // Our surface is anchored to <body>: without this, reaching the pill
      // means tabbing through the whole rest of the page.
      await act(async () => {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
        await tick();
      });
      expect(document.activeElement).toBe(pill(baseElement));

      await act(async () => {
        pill(baseElement)!.click();
        await tick(40);
      });
      const close = baseElement.querySelector(`button[aria-label="${m.common_close()}"]`);
      expect(close).not.toBeNull();
      expect(document.activeElement).toBe(close);
      // Every affordance in the open card is a real <button type="button"> —
      // that (not a click handler on a div) is what makes Enter/Space work and
      // keeps them in the tab order. happy-dom does not synthesize the
      // Enter→click default action, so assert the property that grants it.
      const buttons = [...baseElement.querySelectorAll('[data-omni-selection-ui] button')];
      expect(buttons.length).toBeGreaterThan(0);
      for (const b of buttons) {
        expect(b.getAttribute('type')).toBe('button');
        expect(b.getAttribute('tabindex')).toBeNull(); // never removed from the tab order
      }
      expect(baseElement.textContent).toContain('译文');
    });

    it('restores a backwards page selection if focusing the pill or card collapses it', async () => {
      const { baseElement } = await mountForKeyboard();
      const original = window.getSelection()!;
      const text = original.focusNode!;
      const selection = {
        ...original,
        anchorNode: text,
        anchorOffset: 9,
        focusNode: text,
        focusOffset: 2,
        setBaseAndExtent: vi.fn((_anchor: Node, start: number, _focus: Node, end: number) => {
          selection.anchorOffset = start;
          selection.focusOffset = end;
        }),
      };
      vi.stubGlobal('getSelection', () => selection);
      const collapse = () => {
        selection.anchorOffset = selection.focusOffset;
      };
      baseElement.addEventListener('focusin', collapse);
      onTestFinished(() => baseElement.removeEventListener('focusin', collapse));
      await act(async () => {
        keyUp('ArrowRight', { shiftKey: true });
        await tick(240);
      });
      fireEvent.keyDown(document, { key: 'Tab' });
      expect(document.activeElement).toBe(pill(baseElement));
      expect(selection.setBaseAndExtent).toHaveBeenCalledWith(text, 9, text, 2);
      fireEvent.click(pill(baseElement)!, { detail: 0 });
      await waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toBe(m.common_close()));
      expect(selection.anchorOffset).toBe(9);
      expect(selection.focusOffset).toBe(2);
    });

    it('opens the card when host text shrinks before the close button takes focus', async () => {
      const { baseElement } = await mountForKeyboard();
      const original = window.getSelection()!;
      const text = original.focusNode as Text;
      const selection = {
        ...original,
        anchorNode: text,
        anchorOffset: 9,
        focusNode: text,
        focusOffset: 2,
        setBaseAndExtent: (_anchor: Node, start: number, _focus: Node, end: number) => {
          // Use the DOM boundary checks for the offsets captured before the card opened.
          const range = document.createRange();
          range.setStart(text, start);
          range.setEnd(text, end);
        },
      };
      vi.stubGlobal('getSelection', () => selection);
      await act(async () => {
        keyUp('ArrowRight', { shiftKey: true });
        await tick(240);
      });
      baseElement.addEventListener(
        'focusin',
        () => {
          text.data = 'x';
          selection.anchorOffset = selection.focusOffset = 0;
        },
        { once: true }
      );
      fireEvent.click(pill(baseElement)!, { detail: 0 });
      await waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toBe(m.common_close()));
      expect(baseElement.textContent).toContain('译文');
      expect(selection.focusOffset).toBe(0);
    });

    it('Escape dismisses while focus is inside the surface (the shadow eats document keys)', async () => {
      const { baseElement } = await mountForKeyboard();
      await act(async () => {
        keyUp('ArrowRight', { shiftKey: true });
        await tick(240);
      });
      // Stand in for the shadow root's isolateEvents: a boundary ABOVE the
      // React root (baseElement is the render container's parent) that swallows
      // key events on their way to the document. In production that boundary is
      // what keeps our keystrokes out of host-page hotkeys — and what makes a
      // document-level Escape listener useless for anyone focused in the card.
      const isolate = (e: Event) => e.stopPropagation();
      baseElement.addEventListener('keydown', isolate);
      onTestFinished(() => baseElement.removeEventListener('keydown', isolate));

      const target = pill(baseElement)!;
      target.focus();
      await act(async () => {
        target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await tick();
      });
      expect(pill(baseElement)).toBeNull();
    });
  });
});

it('new selection can load notes after previous notes were interrupted', async () => {
  const { streamAnnotate } = await import('@/services/stream/client');
  vi.mocked(streamAnnotate).mockClear();
  let release!: () => void;
  vi.mocked(streamAnnotate).mockImplementationOnce(async function* () {
    await new Promise<void>((resolve) => {
      release = resolve;
    });
    yield 'old notes';
  });
  await storage.setItem(PUBLIC_CONFIG_KEY, { ...defaultPublicConfig(), defaultProviderKind: 'openai' });
  const { baseElement } = await mountWithSelection();
  await act(async () => {
    pill(baseElement)!.click();
    await tick(40);
  });
  const notesButton = () =>
    [...baseElement.querySelectorAll('button')].find((b) => b.textContent?.includes(m.sel_notes()))!;
  await act(async () => {
    notesButton().click();
    await tick();
  });
  expect(streamAnnotate).toHaveBeenCalledTimes(1);
  await act(async () => {
    mockSelection('a different selection', { left: 120, bottom: 100 });
    mouseUp();
    await tick();
  });
  await act(async () => {
    pill(baseElement)!.click();
    await tick(40);
  });
  await act(async () => {
    release();
    await tick();
    notesButton().click();
    await tick();
  });
  expect(streamAnnotate).toHaveBeenCalledTimes(2);
});
it('never sites do not offer selection translation', async () => {
  await storage.setItem(PUBLIC_CONFIG_KEY, {
    ...defaultPublicConfig(),
    siteControl: { defaultMode: 'never', rules: [] },
  });
  const { streamTranslate } = await import('@/services/stream/client');
  vi.mocked(streamTranslate).mockClear();
  const { baseElement } = await mountWithSelection();
  if (pill(baseElement))
    await act(async () => {
      pill(baseElement)!.click();
      await tick(40);
    });
  expect(streamTranslate).not.toHaveBeenCalled();
});

describe('dragging the card (manual position)', () => {
  it('dragging the header moves the card and leaves it there, still open', async () => {
    window.innerWidth = 1000;
    window.innerHeight = 600;
    const { baseElement } = await mountWithSelection(); // anchor (100, 100) → top +6
    await openCard(baseElement);
    const box = cardBox(baseElement);
    expect(box.style.left).toBe('100px');
    expect(box.style.top).toBe('106px');

    const grip = handle(baseElement)!;
    expect(grip.style.cursor).toBe('grab');
    await act(async () => {
      sendPointer(grip, 'pointerdown', 110, 120);
      sendPointer(grip, 'pointermove', 210, 320);
      await tick();
    });
    expect(grip.style.cursor).toBe('grabbing');
    expect(box.style.left).toBe('200px'); // 210 − 10 grab offset
    expect(box.style.top).toBe('306px'); // 320 − 14

    await act(async () => {
      sendPointer(grip, 'pointerup', 210, 320);
      await tick();
    });
    expect(grip.style.cursor).toBe('grab');
    expect(box.style.left).toBe('200px'); // dropped here, not re-anchored
    expect(box.style.top).toBe('306px');
    expect(handle(baseElement)).not.toBeNull(); // card still open
    expect(baseElement.textContent).toContain('译文');
  });

  it('a press that travels inside the 5px threshold is a click, not a drag', async () => {
    window.innerWidth = 1000;
    window.innerHeight = 600;
    const { baseElement } = await mountWithSelection();
    await openCard(baseElement);
    const box = cardBox(baseElement);
    const grip = handle(baseElement)!;
    await act(async () => {
      sendPointer(grip, 'pointerdown', 110, 120);
      sendPointer(grip, 'pointermove', 113, 123); // ~4.2px — under the threshold
      sendPointer(grip, 'pointerup', 113, 123);
      await tick();
    });
    expect(box.style.left).toBe('100px');
    expect(box.style.top).toBe('106px');
    expect(grip.style.cursor).toBe('grab'); // never entered drag mode
  });

  it('a drag never dismisses the card — its own events, or a scroll mid-gesture', async () => {
    window.innerWidth = 1000;
    window.innerHeight = 600;
    const { baseElement } = await mountWithSelection();
    await openCard(baseElement);
    const grip = handle(baseElement)!;
    await act(async () => {
      sendPointer(grip, 'pointerdown', 110, 120);
      sendPointer(grip, 'pointermove', 210, 320);
      await tick();
    });
    // A page scroll landing mid-gesture must not yank the card out from under
    // the pointer (touch/kinetic scrolling while dragging).
    await act(async () => {
      document.dispatchEvent(new Event('scroll'));
      await tick();
    });
    expect(handle(baseElement)).not.toBeNull();
    expect(baseElement.textContent).toContain('译文');

    await act(async () => {
      sendPointer(grip, 'pointerup', 210, 320);
      // The captured release retargets onto our handle: a mouseup whose path
      // runs through our own UI must not read as "the user selected elsewhere".
      grip.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
      await tick(30);
    });
    expect(handle(baseElement)).not.toBeNull();
    expect(baseElement.textContent).toContain('译文');

    // …and the guard dies with the drag: a REAL page scroll still dismisses.
    await act(async () => {
      document.dispatchEvent(new Event('scroll'));
      await tick();
    });
    expect(pill(baseElement)).toBeNull();
    expect(handle(baseElement)).toBeNull();
  });

  it('a NEW selection drops the manual position and re-anchors', async () => {
    window.innerWidth = 1000;
    window.innerHeight = 600;
    const { baseElement } = await mountWithSelection();
    await openCard(baseElement);
    const box = cardBox(baseElement);
    const grip = handle(baseElement)!;
    await act(async () => {
      sendPointer(grip, 'pointerdown', 110, 120);
      sendPointer(grip, 'pointermove', 210, 320);
      sendPointer(grip, 'pointerup', 210, 320);
      await tick();
    });
    expect(box.style.left).toBe('200px');

    // The user selects something else on the host page (mouseup OUTSIDE our UI).
    await act(async () => {
      mockSelection('another passage', { left: 300, bottom: 150 });
      mouseUp();
      await tick(30);
    });
    expect(box.style.left).toBe('300px'); // back to the anchor…
    expect(box.style.top).toBe('156px'); // …not the dragged spot (200, 306)
  });

  it('a pinned card KEEPS its dragged spot across selections', async () => {
    window.innerWidth = 1000;
    window.innerHeight = 600;
    const { baseElement } = await mountWithSelection();
    await openCard(baseElement);
    await act(async () => {
      const pin = [...baseElement.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === m.sel_pin());
      pin!.click();
      await tick();
    });
    const box = cardBox(baseElement);
    const grip = handle(baseElement)!;
    await act(async () => {
      sendPointer(grip, 'pointerdown', 110, 120);
      sendPointer(grip, 'pointermove', 210, 320);
      sendPointer(grip, 'pointerup', 210, 320);
      await tick();
    });
    expect(box.style.left).toBe('200px');

    await act(async () => {
      mockSelection('another passage', { left: 300, bottom: 150 });
      mouseUp();
      await tick(30);
    });
    // Pinning froze the anchor already; the dragged spot must survive with it.
    expect(box.style.left).toBe('200px');
    expect(box.style.top).toBe('306px');
  });

  it('dragging past the viewport edges clamps into the 8px margin', async () => {
    window.innerWidth = 1000;
    window.innerHeight = 600;
    const { baseElement } = await mountWithSelection();
    await openCard(baseElement);
    const box = cardBox(baseElement);
    const grip = handle(baseElement)!;
    await act(async () => {
      sendPointer(grip, 'pointerdown', 110, 120);
      sendPointer(grip, 'pointermove', 5000, 5000);
      await tick();
    });
    expect(box.style.left).toBe('644px'); // 1000 − 348 (card width) − 8
    expect(box.style.top).toBe('352px'); // 600 − 240 (card max height) − 8
    await act(async () => {
      sendPointer(grip, 'pointerup', 5000, 5000);
      sendPointer(grip, 'pointerdown', 650, 360);
      sendPointer(grip, 'pointermove', -5000, -5000);
      await tick();
    });
    expect(box.style.left).toBe('8px');
    expect(box.style.top).toBe('8px');
    await act(async () => {
      sendPointer(grip, 'pointerup', -5000, -5000);
      await tick();
    });
  });

  it('a window resize re-clamps a dragged spot back on screen', async () => {
    window.innerWidth = 1000;
    window.innerHeight = 600;
    const { baseElement } = await mountWithSelection();
    await openCard(baseElement);
    const box = cardBox(baseElement);
    const grip = handle(baseElement)!;
    await act(async () => {
      sendPointer(grip, 'pointerdown', 110, 120);
      sendPointer(grip, 'pointermove', 5000, 5000);
      sendPointer(grip, 'pointerup', 5000, 5000);
      await tick();
    });
    expect(box.style.left).toBe('644px'); // parked at the old right edge

    window.innerWidth = 500;
    window.innerHeight = 400;
    await act(async () => {
      window.dispatchEvent(new Event('resize'));
      await tick();
    });
    expect(box.style.left).toBe('144px'); // 500 − 348 − 8
    expect(box.style.top).toBe('232px'); // 400 − 160 (max height) − 8
  });

  it('a visualViewport resize re-clamps too', async () => {
    window.innerWidth = 1000;
    window.innerHeight = 600;
    // An EventTarget stands in for the (happy-dom-less) visual viewport; the
    // stub must be in place BEFORE mount so the listener subscribes to it.
    const vv = new EventTarget();
    const had = Object.getOwnPropertyDescriptor(window, 'visualViewport');
    Object.defineProperty(window, 'visualViewport', { value: vv, configurable: true, writable: true });
    onTestFinished(() => {
      if (had) Object.defineProperty(window, 'visualViewport', had);
      else delete (window as unknown as { visualViewport?: unknown }).visualViewport;
    });

    const { baseElement } = await mountWithSelection();
    await openCard(baseElement);
    const box = cardBox(baseElement);
    const grip = handle(baseElement)!;
    await act(async () => {
      sendPointer(grip, 'pointerdown', 110, 120);
      sendPointer(grip, 'pointermove', 5000, 5000);
      sendPointer(grip, 'pointerup', 5000, 5000);
      await tick();
    });
    expect(box.style.left).toBe('644px');

    window.innerWidth = 500;
    window.innerHeight = 400;
    await act(async () => {
      vv.dispatchEvent(new Event('resize'));
      await tick();
    });
    expect(box.style.left).toBe('144px');
    expect(box.style.top).toBe('232px');
  });

  for (const ending of ['pointercancel', 'lostpointercapture'] as const) {
    it(`an interrupted drag settles on ${ending} and keeps its spot`, async () => {
      window.innerWidth = 1000;
      window.innerHeight = 600;
      const { baseElement } = await mountWithSelection();
      await openCard(baseElement);
      const box = cardBox(baseElement);
      const grip = handle(baseElement)!;
      await act(async () => {
        sendPointer(grip, 'pointerdown', 110, 120);
        sendPointer(grip, 'pointermove', 210, 320);
        await tick();
      });
      expect(grip.style.cursor).toBe('grabbing');
      await act(async () => {
        sendPointer(grip, ending, 210, 320);
        sendPointer(grip, 'pointermove', 400, 400); // press is gone — dead traffic
        await tick();
      });
      expect(grip.style.cursor).toBe('grab');
      expect(box.style.left).toBe('200px'); // interrupted drag keeps its spot
      expect(box.style.top).toBe('306px');
    });
  }
});

it('offers annotations only after the complete translation arrives', async () => {
  await storage.setItem(PUBLIC_CONFIG_KEY, {
    ...defaultPublicConfig('en'),
    defaultProviderKind: 'openai',
    defaultProviderLabel: 'Review engine',
  });
  const transport = await import('@/services/stream/client');
  let translationSignal: AbortSignal | undefined;
  let release = () => {};
  vi.mocked(transport.streamTranslate).mockImplementationOnce(async function* (_request, _id, signal) {
    translationSignal = signal;
    yield 'First incomplete clause';
    await new Promise<void>((resolve) => {
      release = resolve;
      signal?.addEventListener('abort', () => resolve(), { once: true });
    });
    if (!signal?.aborted) yield ', followed by the rest of the translation.';
  });
  onTestFinished(() => release());
  const { baseElement } = await mountWithSelection();
  const status = baseElement.querySelector('[role="status"]')!;
  expect(status.textContent).toBe('');
  await openCard(baseElement);
  expect(baseElement.textContent).toContain('First incomplete clause');
  expect(status.textContent).toBe('');
  const findNotes = () =>
    [...baseElement.querySelectorAll('button')].find((button) => button.textContent?.includes(m.sel_notes()));
  expect(findNotes()).toBeUndefined();
  expect(translationSignal?.aborted).toBe(false);
  await act(async () => {
    release();
    await tick();
  });
  expect(findNotes()).toBeTruthy();
  expect(baseElement.querySelectorAll('[role="status"]')).toHaveLength(1);
  expect(status.isConnected).toBe(true);
  expect(status.textContent).toBe(m.sel_translation_complete());
  vi.mocked(transport.streamAnnotate).mockClear();
  await act(async () => {
    findNotes()!.click();
    await tick();
  });
  expect(transport.streamAnnotate).toHaveBeenCalledOnce();
  expect(vi.mocked(transport.streamAnnotate).mock.calls[0][0].translation).toBe(
    'First incomplete clause, followed by the rest of the translation.'
  );
});

it('re-translates the selection once, skipping its cached translation, only on a real click', async () => {
  const { streamTranslate } = await import('@/services/stream/client');
  const spy = vi.mocked(streamTranslate);
  spy.mockClear();
  const { baseElement } = await mountWithSelection();
  await act(async () => {
    pill(baseElement)!.click();
    await tick(40);
  });
  expect(spy).toHaveBeenCalledTimes(1);
  expect(spy.mock.calls[0][0]).not.toHaveProperty('freshSince'); // the first translation reads the cache

  const button = baseElement.querySelector<HTMLElement>(`[aria-label="${m.sel_retranslate()}"]`)!;
  expect(button).not.toBeNull();
  await act(async () => {
    scriptClick(button); // ignored
    await tick();
  });
  expect(spy).toHaveBeenCalledTimes(1);

  const now = vi.spyOn(Date, 'now').mockReturnValue(4_242);
  await act(async () => {
    button.click();
    await tick(40);
  });
  now.mockRestore();
  expect(spy).toHaveBeenCalledTimes(2);
  expect(spy.mock.calls[1][0]).toMatchObject({ text: 'hello world selection', freshSince: 4_242 });

  // One-shot: the next ordinary translation reads the cache again.
  mockSelection('another selection', { left: 100, bottom: 100 });
  await act(async () => {
    mouseUp();
    await tick();
  });
  await act(async () => {
    pill(baseElement)!.click();
    await tick(40);
  });
  expect(spy).toHaveBeenCalledTimes(3);
  expect(spy.mock.calls[2][0]).toMatchObject({ text: 'another selection' });
  expect(spy.mock.calls[2][0]).not.toHaveProperty('freshSince');
});

it('keeps keyboard focus on the re-translate button while it runs', async () => {
  const { streamTranslate } = await import('@/services/stream/client');
  const spy = vi.mocked(streamTranslate);
  spy.mockClear();
  const { baseElement } = await mountWithSelection();
  await act(async () => {
    pill(baseElement)!.click();
    await tick(40);
  });
  let release = () => {};
  spy.mockImplementationOnce(async function* () {
    await new Promise<void>((r) => (release = r));
    yield 'fresh text';
  });
  const button = baseElement.querySelector<HTMLElement>(`[aria-label="${m.sel_retranslate()}"]`)!;
  const focused = () => (button.getRootNode() as Document | ShadowRoot).activeElement;
  button.focus();
  await act(async () => {
    button.click();
    await tick();
  });
  // Running: the same button stays mounted, focused and inert.
  expect(button.isConnected).toBe(true);
  expect(focused()).toBe(button);
  expect(button.getAttribute('aria-disabled')).toBe('true');
  await act(async () => {
    button.click(); // a second activation while busy is ignored
    await tick();
  });
  expect(spy).toHaveBeenCalledTimes(2);
  await act(async () => {
    release();
    await tick(40);
  });
  expect(button.isConnected).toBe(true);
  expect(focused()).toBe(button);
  expect(button.hasAttribute('aria-disabled')).toBe(false);
});

it('retrying a failed re-translate re-translates again instead of reading back the rejected cache', async () => {
  const { streamTranslate } = await import('@/services/stream/client');
  const spy = vi.mocked(streamTranslate);
  spy.mockClear();
  const { baseElement } = await mountWithSelection();
  await act(async () => {
    pill(baseElement)!.click(); // ordinary translation: served from the (old) cache
    await tick(40);
  });
  spy.mockImplementationOnce(async function* () {
    yield* []; // a stream that fails before its first delta
    throw new Error('upstream 500');
  });
  const now = vi.spyOn(Date, 'now').mockReturnValue(5_000);
  await act(async () => {
    baseElement.querySelector<HTMLElement>(`[aria-label="${m.sel_retranslate()}"]`)!.click();
    await tick(40);
  });
  now.mockReturnValue(6_000);
  const retry = () => [...baseElement.querySelectorAll('button')].find((b) => b.textContent === m.common_retry())!;
  await waitFor(() => expect(retry()).toBeDefined());

  await act(async () => {
    scriptClick(retry()); // ignored
    await tick();
  });
  expect(spy).toHaveBeenCalledTimes(2);
  await act(async () => {
    retry().click();
    await tick(40);
  });
  now.mockRestore();
  expect(spy).toHaveBeenCalledTimes(3);
  expect(spy.mock.calls[1][0]).toMatchObject({ freshSince: 5_000 });
  expect(spy.mock.calls[2][0]).toMatchObject({ freshSince: 6_000 }); // a valid cutoff: still a re-translate
});

it('retrying an ordinary failed translation stays ordinary', async () => {
  const { streamTranslate } = await import('@/services/stream/client');
  const spy = vi.mocked(streamTranslate);
  spy.mockClear();
  spy.mockImplementationOnce(async function* () {
    yield* []; // a stream that fails before its first delta
    throw new Error('401 Unauthorized');
  });
  const { baseElement } = await mountWithSelection();
  await act(async () => {
    pill(baseElement)!.click();
    await tick(40);
  });
  expect(baseElement.querySelector('[role="status"]')?.textContent).toBe(m.error_no_key());
  const retry = [...baseElement.querySelectorAll('button')].find((b) => b.textContent === m.common_retry())!;
  await act(async () => {
    retry.click(); // an ordinary retry needs no trusted gate (unchanged behaviour)
    await tick(40);
  });
  expect(spy).toHaveBeenCalledTimes(2);
  expect(spy.mock.calls[1][0]).not.toHaveProperty('freshSince');
});

describe('clicks made by a page script', () => {
  const settle = (target: HTMLElement) =>
    act(async () => {
      scriptClick(target);
      await tick(40);
    });

  it('cannot start a translation, notes or a retry', async () => {
    await storage.setItem(PUBLIC_CONFIG_KEY, { ...defaultPublicConfig(), defaultProviderKind: 'openai' });
    const { streamTranslate, streamAnnotate } = await import('@/services/stream/client');
    const translate = vi.mocked(streamTranslate).mockClear();
    const annotate = vi.mocked(streamAnnotate).mockClear();
    const failed = async function* () {
      yield* [];
      throw new Error('network error');
    };
    const view = await mountWithSelection();
    const button = (name: string | RegExp) => view.getByRole('button', { name });

    await settle(pill(view.baseElement)!);
    expect(translate).not.toHaveBeenCalled();

    translate.mockImplementationOnce(failed);
    await openCard(view.baseElement);
    await settle(button(m.common_retry()));
    expect(translate).toHaveBeenCalledTimes(1);
    fireEvent.click(button(m.common_retry()));
    await view.findByText('译文');
    expect(translate).toHaveBeenCalledTimes(2);

    await settle(button(m.sel_retranslate()));
    expect(translate).toHaveBeenCalledTimes(2);

    const notes = new RegExp(m.sel_notes());
    await settle(button(notes));
    expect(annotate).not.toHaveBeenCalled();
    annotate.mockImplementationOnce(failed);
    fireEvent.click(button(notes));
    await view.findByRole('alert');
    await settle(button(m.common_retry()));
    expect(annotate).toHaveBeenCalledTimes(1);
  });
});

describe('reading aloud', () => {
  async function readAloud() {
    const speak = vi.fn((utterance: { onstart: () => void }) => utterance.onstart());
    const cancel = vi.fn();
    vi.stubGlobal('speechSynthesis', { speak, cancel });
    vi.stubGlobal(
      'SpeechSynthesisUtterance',
      class {
        constructor(public text: string) {}
      }
    );
    const config = defaultPublicConfig();
    const store = (target: string) =>
      storage.setItem(PUBLIC_CONFIG_KEY, { ...config, translate: { ...config.translate, target } });
    await store('ja');
    const view = await mountWithSelection();
    await openCard(view.baseElement);
    // A later language choice does not change what this result was translated into.
    await act(() => store('fr'));
    fireEvent.click(view.getByRole('button', { name: m.sel_speak() }));
    expect(speak.mock.calls[0][0]).toMatchObject({ text: '译文', lang: 'ja' });
    expect(cancel).not.toHaveBeenCalled();
    return { view, cancel };
  }

  it('uses the language of the result and stops when the card closes', async () => {
    const { view, cancel } = await readAloud();
    fireEvent.click(view.getByRole('button', { name: m.common_close() }));
    expect(cancel).toHaveBeenCalledOnce();
  });

  it('stops when the result is replaced', async () => {
    const { view, cancel } = await readAloud();
    fireEvent.click(view.getByRole('button', { name: m.sel_retranslate() }));
    expect(cancel).toHaveBeenCalledOnce();
  });
});

describe('copying where the async clipboard is unavailable or refuses', () => {
  /** Runs the legacy command the way browsers do: a copy event at the focused field. */
  function legacyCopy(works: boolean) {
    const copied: string[] = [];
    const execCommand = vi.fn(() => {
      const field = document.activeElement as HTMLTextAreaElement;
      if (works) copied.push(field.value.slice(field.selectionStart, field.selectionEnd));
      return works;
    });
    Object.defineProperty(document, 'execCommand', { configurable: true, value: execCommand });
    onTestFinished(() => void Reflect.deleteProperty(document, 'execCommand'));
    return copied;
  }
  const withoutClipboard = () => vi.stubGlobal('navigator', { ...navigator, clipboard: undefined });

  async function copyResult() {
    const view = await mountWithSelection();
    await openCard(view.baseElement);
    const button = view.getByRole('button', { name: m.sel_copy() });
    button.focus();
    await act(async () => button.click());
    return { view, button };
  }

  it('copies on an http page, returning focus and leaving nothing behind', async () => {
    withoutClipboard();
    const copied = legacyCopy(true);
    const { view, button } = await copyResult();
    expect(copied).toEqual(['译文']);
    expect(button.getAttribute('aria-label')).toBe(m.gloss_copied());
    expect(document.activeElement).toBe(button);
    expect(view.baseElement.querySelector('textarea')).toBeNull();
    expect(view.queryByRole('alert')).toBeNull();
  });

  it('falls back when the clipboard refuses the write', async () => {
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    onTestFinished(() => write.mockRestore());
    const copied = legacyCopy(true);
    const { button } = await copyResult();
    expect(copied).toEqual(['译文']);
    expect(button.getAttribute('aria-label')).toBe(m.gloss_copied());
  });

  it('shows and announces a failure until a copy succeeds', async () => {
    withoutClipboard();
    legacyCopy(false);
    const { view, button } = await copyResult();
    expect(view.getByRole('alert').textContent).toBe(m.sel_copy_failed());
    expect(button.getAttribute('aria-label')).toBe(m.sel_copy());
    legacyCopy(true);
    await act(async () => button.click());
    expect(view.queryByRole('alert')).toBeNull();
    expect(button.getAttribute('aria-label')).toBe(m.gloss_copied());
  });
});

it('marks the result with its language and lets the text set its direction', async () => {
  const config = defaultPublicConfig();
  await storage.setItem(PUBLIC_CONFIG_KEY, {
    ...config,
    uiLanguage: 'en',
    translate: { ...config.translate, target: 'ar' },
  });
  const view = await mountWithSelection();
  await openCard(view.baseElement);
  const result = view.getByText('译文');
  expect(result.getAttribute('lang')).toBe('ar');
  expect(result.getAttribute('dir')).toBe('auto');
});
