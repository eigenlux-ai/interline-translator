// @vitest-environment happy-dom
import { createElement, type ClipboardEvent as ReactClipboardEvent } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { m } from '@/paraglide/messages.js';
import { classifyEditable } from './active-element';
import { InputTranslator } from './index';

const { translate } = vi.hoisted(() => ({ translate: vi.fn() }));
vi.mock('@/services/stream/client', () => ({ translateInput: translate }));
// A short budget, so the timeout case runs on real timers (AbortSignal.timeout ignores fake ones).
vi.mock('@/services/stream', () => ({ INPUT_TRANSLATION_TIMEOUT_MS: 50 }));

const { injectViaMainWorld, richSnapshot } = vi.hoisted(() => ({
  injectViaMainWorld: vi.fn<typeof import('./injector-bridge').injectViaMainWorld>().mockResolvedValue('applied'),
  richSnapshot: { adapter: 'ckeditor5', data: '<p>hello <strong>world</strong></p>' },
}));
// Stands in for the main world (a real one needs the page realm). Scoped to the
// CKEditor stand-in below by design: every other case here uses a native field,
// which must keep taking the DOM route.
vi.mock('./injector-bridge', () => ({
  isMainWorldEditor: (el: Element) => el.closest('.ck-content') !== null,
  readViaMainWorld: async () => ({ text: 'hello world', rich: richSnapshot }),
  injectViaMainWorld,
}));

const tick = (ms = 10) => new Promise((r) => setTimeout(r, ms));
function releaseKey(target: Element, init: KeyboardEventInit) {
  const event = new KeyboardEvent('keyup', { bubbles: true, cancelable: true, composed: true, ...init });
  Object.defineProperty(event, 'isTrusted', { value: true });
  return target.dispatchEvent(event);
}

function pressSpace(el: Element, init: KeyboardEventInit = {}, { trusted = true } = {}) {
  const e = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true, ...init });
  // Constructed events are untrusted by spec; the controller (rightly) ignores
  // those — mark the simulated user keystrokes as trusted.
  if (trusted) Object.defineProperty(e, 'isTrusted', { value: true });
  return el.dispatchEvent(e);
}

beforeEach(() => {
  translate.mockReset();
  translate.mockResolvedValue('你好');
  injectViaMainWorld.mockClear();
  document.body.innerHTML = '';
});

describe('InputTranslator', () => {
  it('restores erased gesture listeners and resets the space streak after document replacement', async () => {
    const input = document.createElement('input');
    input.value = 'old draft';
    document.body.append(input);
    input.focus();
    const added = vi.spyOn(document, 'addEventListener');
    const t = new InputTranslator({ defaultTarget: 'en' });
    t.start();
    pressSpace(input);
    pressSpace(input);
    for (const [type, listener, options] of added.mock.calls) {
      if (type === 'keydown' || type === 'pointerdown') document.removeEventListener(type, listener, options);
    }
    const root = document.createElement('html');
    root.append(document.createElement('body'));
    document.documentElement.remove();
    document.append(root);
    await tick();
    const next = document.createElement('input');
    next.value = 'new draft';
    document.body.append(next);
    next.focus();
    pressSpace(next);
    expect(translate).not.toHaveBeenCalled();
    pressSpace(next);
    pressSpace(next);
    await tick();
    expect(translate).toHaveBeenCalledOnce();
    expect(translate.mock.calls[0][0].text).toBe('new draft');
    expect(next.value).toBe('你好');
    t.stop();
    added.mockRestore();
  });

  it('translates and replaces an input on the 3-space trigger', async () => {
    const input = document.createElement('input');
    input.value = 'hello';
    document.body.appendChild(input);
    input.focus();
    const t = new InputTranslator({ defaultTarget: 'zh-CN' });
    t.start();

    pressSpace(input);
    pressSpace(input);
    pressSpace(input);
    await tick();

    expect(translate).toHaveBeenCalledOnce();
    expect(translate.mock.calls[0][0]).toMatchObject({ text: 'hello', target: 'zh-CN' });
    expect(input.value).toBe('你好');
    t.stop();
  });

  it('does not fire during IME composition', async () => {
    const input = document.createElement('input');
    input.value = '你';
    document.body.appendChild(input);
    input.focus();
    const t = new InputTranslator({ defaultTarget: 'en' });
    t.start();

    pressSpace(input, { isComposing: true });
    pressSpace(input, { isComposing: true });
    pressSpace(input, { isComposing: true });
    await tick();

    expect(translate).not.toHaveBeenCalled();
    t.stop();
  });

  it('honours a /lang prefix', async () => {
    const input = document.createElement('input');
    input.value = '/ja hello';
    document.body.appendChild(input);
    input.focus();
    const t = new InputTranslator({ defaultTarget: 'zh-CN' });
    t.start();

    pressSpace(input);
    pressSpace(input);
    pressSpace(input);
    await tick();

    expect(translate.mock.calls[0][0]).toMatchObject({ text: 'hello', target: 'ja' });
    t.stop();
  });

  it('ignores synthetic (untrusted) keydowns — a page cannot fabricate the trigger', async () => {
    const input = document.createElement('input');
    input.value = 'hello';
    document.body.appendChild(input);
    input.focus();
    const t = new InputTranslator({ defaultTarget: 'zh-CN' });
    t.start();

    pressSpace(input, {}, { trusted: false });
    pressSpace(input, {}, { trusted: false });
    pressSpace(input, {}, { trusted: false });
    await tick();

    expect(translate).not.toHaveBeenCalled();
    t.stop();
  });

  it('does not count chorded spaces (Ctrl/Alt/Meta+Space are commands, not typing)', async () => {
    const input = document.createElement('input');
    input.value = 'hello';
    document.body.appendChild(input);
    input.focus();
    const t = new InputTranslator({ defaultTarget: 'zh-CN' });
    t.start();

    pressSpace(input, { ctrlKey: true }); // Windows IME toggle
    pressSpace(input, { ctrlKey: true });
    pressSpace(input, { ctrlKey: true });
    await tick();

    expect(translate).not.toHaveBeenCalled();
    t.stop();
  });

  it('drops the translation when focus moved to another field while in flight', async () => {
    const input = document.createElement('input');
    input.value = 'hello';
    const other = document.createElement('input');
    document.body.append(input, other);
    input.focus();
    // Translation resolves only AFTER the user has moved on.
    translate.mockImplementation(async () => {
      other.focus();
      return '你好';
    });
    const t = new InputTranslator({ defaultTarget: 'zh-CN' });
    t.start();

    pressSpace(input);
    pressSpace(input);
    pressSpace(input);
    await tick();

    expect(input.value).toBe('hello'); // untouched — no write into a field the user left
    t.stop();
  });

  it('keeps the draft when the engine returns an EMPTY translation (no destructive wipe)', async () => {
    translate.mockResolvedValue(''); // think-only output / untranslatable
    const input = document.createElement('input');
    input.value = 'my precious draft';
    document.body.appendChild(input);
    input.focus();
    const t = new InputTranslator({ defaultTarget: 'zh-CN' });
    t.start();

    pressSpace(input);
    pressSpace(input);
    pressSpace(input);
    await tick();

    expect(input.value).toBe('my precious draft'); // untouched — '' is nothing to show, not a replacement
    t.stop();
  });

  it('the undo pill ends at the NEXT keystroke (Enter-to-send left it floating over a sent chat)', async () => {
    const input = document.createElement('input');
    input.value = '你好';
    document.body.appendChild(input);
    input.focus();
    const t = new InputTranslator({ defaultTarget: 'en' });
    translate.mockResolvedValue('hello');
    t.start();

    pressSpace(input);
    pressSpace(input);
    pressSpace(input);
    await tick();
    expect(document.querySelector('aie-omt-input-hint')).not.toBeNull(); // undo pill up

    // The user hits Enter to SEND the message.
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    Object.defineProperty(enter, 'isTrusted', { value: true });
    input.dispatchEvent(enter);

    expect(document.querySelector('aie-omt-input-hint')).toBeNull(); // window over, pill gone
    t.stop();
  });

  it('Cmd/Ctrl+Z within the undo window restores the original (Meta keydown alone must not eat the window)', async () => {
    const input = document.createElement('input');
    input.value = '你好';
    document.body.appendChild(input);
    input.focus();
    const t = new InputTranslator({ defaultTarget: 'en' });
    translate.mockResolvedValue('hello');
    t.start();

    pressSpace(input);
    pressSpace(input);
    pressSpace(input);
    await tick();
    expect(input.value).toBe('hello');

    // Cmd+Z arrives as TWO keydowns: bare Meta first, then z+meta.
    expect(document.querySelector('aie-omt-input-hint')?.shadowRoot?.querySelector('button .kbd')).toBeTruthy();
    const meta = new KeyboardEvent('keydown', { key: 'Meta', metaKey: true, bubbles: true, cancelable: true });
    Object.defineProperty(meta, 'isTrusted', { value: true });
    input.dispatchEvent(meta);
    expect(document.querySelector('aie-omt-input-hint')).not.toBeNull(); // window survives the bare modifier

    const z = new KeyboardEvent('keydown', { key: 'z', metaKey: true, bubbles: true, cancelable: true });
    Object.defineProperty(z, 'isTrusted', { value: true });
    input.dispatchEvent(z);
    await tick();

    expect(input.value).toBe('你好'); // restored
    expect(document.querySelector('aie-omt-input-hint')).toBeNull();
    t.stop();
  });

  it.each([' more', '\n', ' '])(
    'keeps %j typed while translating and can translate and undo the next draft',
    async (suffix) => {
      const input = document.body.appendChild(document.createElement('textarea'));
      input.value = 'draft  ';
      input.focus();
      const pending = Promise.withResolvers<string>();
      translate.mockReturnValueOnce(pending.promise);
      const translator = new InputTranslator({ defaultTarget: 'en' });
      translator.start();
      vi.useFakeTimers();
      try {
        for (let i = 0; i < 3; i++) pressSpace(input);
        await vi.advanceTimersByTimeAsync(0);
        expect(translate.mock.calls[0][0].text).toBe('draft');
        input.value += suffix;
        pending.resolve('stale');
        await vi.advanceTimersByTimeAsync(0);
        expect(input.value).toBe('draft  ' + suffix);
        expect(document.querySelector('aie-omt-input-hint')).toBeNull();

        input.value += 'new';
        const next = input.value;
        for (let i = 0; i < 3; i++) pressSpace(input);
        await vi.advanceTimersByTimeAsync(0);
        expect(translate.mock.calls[1][0].text).toBe(next);
        expect(input.value).toBe('你好');
        expect(pressSpace(input, { key: 'z', ctrlKey: true })).toBe(false);
        expect(input.value).toBe(next);
      } finally {
        translator.stop();
        vi.useRealTimers();
      }
    }
  );

  it('keeps a newer autosaved draft restored in an input microtask', async () => {
    const field = document.createElement('input');
    field.value = 'original';
    document.body.append(field);
    field.focus();
    field.addEventListener(
      'input',
      () => {
        queueMicrotask(() => {
          field.value = 'newer autosaved draft';
        });
      },
      { once: true }
    );
    const translator = new InputTranslator({ defaultTarget: 'en' });
    translator.start();
    try {
      for (let i = 0; i < 3; i++) pressSpace(field);
      await tick();
      const undo = document.querySelector('aie-omt-input-hint')?.shadowRoot?.querySelector('button');
      undo?.click();
      expect(field.value).toBe('newer autosaved draft');
      expect(undo).toBeFalsy();
      expect(pressSpace(field, { key: 'z', ctrlKey: true })).toBe(true);
    } finally {
      translator.stop();
    }
  });

  describe('contenteditable paste', () => {
    let el: HTMLDivElement;
    beforeEach(() => {
      el = document.body.appendChild(document.createElement('div'));
      el.contentEditable = 'true';
      el.textContent = 'original';
      el.focus();
      const translator = new InputTranslator({ defaultTarget: 'en' });
      translator.start();
      vi.useFakeTimers();
      return () => {
        translator.stop();
        vi.useRealTimers();
      };
    });

    async function pasteTranslation(handle: (text: string) => void) {
      const paste = vi.fn((event: ClipboardEvent) => handle(event.clipboardData!.getData('text/plain')));
      el.addEventListener('paste', paste);
      for (let i = 0; i < 3; i++) pressSpace(el);
      await vi.advanceTimersByTimeAsync(200);
      return paste;
    }

    function pasteBlocks(text: string) {
      const lines = text.split(/\r?\n/);
      el.replaceChildren(...lines.map((line) => Object.assign(document.createElement('div'), { textContent: line })));
    }

    it.each(['\r\n', '\n'])('undoes a contenteditable paste split into blocks at %j', async (separator) => {
      translate.mockResolvedValue(['first', 'second'].join(separator));
      await pasteTranslation(pasteBlocks);
      expect(el.innerText).toBe('first\nsecond');
      document.querySelector('aie-omt-input-hint')?.shadowRoot?.querySelector('button')?.click();
      await vi.advanceTimersByTimeAsync(200);
      expect(el.innerText).toBe('original');
    });

    async function checkBlockUndo(paste: Awaited<ReturnType<typeof pasteTranslation>>, canUndo: boolean) {
      expect(el.innerText).toBe('first\nsecond');
      const saved = el.innerHTML;
      const button = document.querySelector('aie-omt-input-hint')?.shadowRoot?.querySelector('button');
      button?.click();
      await vi.advanceTimersByTimeAsync(200);
      if (canUndo) {
        expect(el.innerText).toBe('original');
        expect(paste).toHaveBeenCalledTimes(2);
      } else {
        expect(el.innerHTML).toBe(saved);
        expect(paste).toHaveBeenCalledOnce();
        expect(button).toBeFalsy();
      }
    }

    it.each(['image', 'bold', 'none'])('guards a deferred CRLF paste against a later edit (%s)', async (change) => {
      translate.mockResolvedValue('first\r\nsecond');
      const paste = await pasteTranslation((text) => {
        setTimeout(() => {
          pasteBlocks(text);
          if (text !== 'original' && change !== 'none') {
            setTimeout(() => {
              if (change === 'image') el.firstElementChild!.append(document.createElement('img'));
              else el.firstElementChild!.innerHTML = '<strong>first</strong>';
            }, 5);
          }
        }, 1);
      });
      await checkBlockUndo(paste, change === 'none');
    });

    it.each(['image', 'bold', 'none'])('checks a block replacement in the first paste batch (%s)', async (change) => {
      translate.mockResolvedValue('first\r\nsecond');
      const paste = await pasteTranslation((text) => {
        setTimeout(() => {
          el.replaceChildren();
          for (const line of text.split(/\r?\n/)) {
            el.append(Object.assign(document.createElement('div'), { textContent: line }));
          }
          if (text === 'original' || change === 'none') return;
          const block = document.createElement('div');
          block.innerHTML = change === 'image' ? 'first<img src="upload.png">' : '<strong>first</strong>';
          el.firstElementChild!.replaceWith(block);
        }, 1);
      });
      await checkBlockUndo(paste, change === 'none');
    });

    it.each(['request', 'selection', 'paste'])('keeps an upload completed during the %s wait', async (phase) => {
      const pending = Promise.withResolvers<string>();
      translate.mockReturnValueOnce(pending.promise);
      const image = document.createElement('img');
      const paste = vi.fn(() => {
        if (phase === 'paste') queueMicrotask(() => el.append(image));
      });
      el.addEventListener('paste', paste);
      for (let i = 0; i < 3; i++) pressSpace(el);
      await vi.advanceTimersByTimeAsync(0);
      expect(translate.mock.calls[0][0].text).toBe('original');
      if (phase === 'request') el.append(image);
      pending.resolve('translated');
      if (phase === 'selection') {
        await vi.advanceTimersByTimeAsync(0);
        expect(getSelection()?.toString()).toBe('original');
        el.append(image);
      }
      await vi.advanceTimersByTimeAsync(200);
      expect(el.querySelector('img')).toBe(image);
      expect(el.innerText).toBe('original');
      expect(paste).toHaveBeenCalledTimes(phase === 'paste' ? 1 : 0);
      expect(document.querySelector('aie-omt-input-hint')?.shadowRoot?.querySelector('button')).toBeFalsy();
    });

    it('preserves an image inserted during the DOM Undo selection wait', async () => {
      const paste = await pasteTranslation((text) => (el.textContent = text));
      document.querySelector('aie-omt-input-hint')!.shadowRoot!.querySelector('button')!.click();
      await vi.advanceTimersByTimeAsync(60);
      el.appendChild(document.createElement('img'));
      await vi.advanceTimersByTimeAsync(140);
      expect(el.querySelector('img')).toBeTruthy();
      expect(paste).toHaveBeenCalledOnce();
    });

    it('reports a rejected contenteditable paste after a full rollback without retrying', async () => {
      const paste = await pasteTranslation((text) => {
        el.textContent = text;
        queueMicrotask(() => (el.textContent = 'original'));
      });
      expect(el.innerText).toBe('original');
      expect(paste).toHaveBeenCalledOnce();
      expect(document.querySelector('aie-omt-input-hint')?.shadowRoot?.querySelector('.fail')).toBeTruthy();
    });

    it.each([30, 60])('reports a full paste rollback after %d ms without retrying', async (delay) => {
      const paste = await pasteTranslation((text) => {
        el.textContent = text;
        setTimeout(() => (el.textContent = 'original'), delay);
      });
      expect(el.innerText).toBe('original');
      expect(paste).toHaveBeenCalledOnce();
      expect(document.querySelector('aie-omt-input-hint')?.shadowRoot?.querySelector('.fail')).toBeTruthy();
    });

    it.each(['synthetic', 'trusted', 'different data'])(
      'checks a React validator rollback after insertFromPaste (%s)',
      async (mode) => {
        translate.mockResolvedValue('translated');
        const container = document.body.appendChild(document.createElement('section'));
        const root = createRoot(container);
        const onPaste = vi.fn((event: ReactClipboardEvent<HTMLDivElement>) => {
          event.preventDefault();
          const data = event.clipboardData.getData('text/plain');
          const field = event.currentTarget;
          field.textContent = data;
          setTimeout(() => {
            const input = new InputEvent('input', {
              bubbles: true,
              inputType: 'insertFromPaste',
              data: mode === 'different data' ? 'other' : data,
            });
            if (mode === 'trusted') Object.defineProperty(input, 'isTrusted', { value: true });
            field.dispatchEvent(input);
          }, 30);
        });
        try {
          const draft = createElement(
            'div',
            {
              contentEditable: true,
              suppressContentEditableWarning: true,
              onPaste,
              onInput: ({ currentTarget }) => {
                if (currentTarget.innerText.length > 8) setTimeout(() => (currentTarget.textContent = 'original'), 30);
              },
            },
            'original'
          );
          flushSync(() => root.render(draft));
          const field = container.firstElementChild as HTMLDivElement;
          field.focus();
          for (let i = 0; i < 3; i++) pressSpace(field);
          await vi.advanceTimersByTimeAsync(145);
          expect(field.innerText).toBe('translated');
          expect(document.querySelector('aie-omt-input-hint')?.shadowRoot?.querySelector('button')).toBeTruthy();
          await vi.advanceTimersByTimeAsync(100);
          expect(field.innerHTML).toBe('original');
          expect(onPaste).toHaveBeenCalledOnce();
          const failure = document.querySelector('aie-omt-input-hint')?.shadowRoot?.querySelector('.fail');
          expect(!!failure).toBe(mode === 'synthetic');
        } finally {
          root.unmount();
        }
      }
    );

    it.each([
      ['insertText', 10],
      ['insertText', 30],
      ['historyUndo', 30],
    ] as const)('does not report a rollback after %s at %d ms', async (inputType, delay) => {
      const paste = await pasteTranslation((text) => {
        el.textContent = text;
        setTimeout(() => {
          el.dispatchEvent(new InputEvent('beforeinput', { bubbles: true, inputType }));
          el.textContent = 'original';
          el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType }));
        }, delay);
      });
      expect(el.innerText).toBe('original');
      expect(paste).toHaveBeenCalledOnce();
      expect(document.querySelector('aie-omt-input-hint')).toBeNull();
    });

    it('keeps a format change made in a microtask after a contenteditable paste', async () => {
      const paste = await pasteTranslation((text) => {
        el.textContent = text;
        queueMicrotask(() =>
          el.replaceChildren(Object.assign(document.createElement('strong'), { textContent: text }))
        );
      });
      expect(el.querySelector('strong')?.textContent).toBe('你好');
      expect(paste).toHaveBeenCalledOnce();
      expect(document.querySelector('aie-omt-input-hint')).toBeNull();
    });
  });

  it('translates and restores a draft that is the whole <body> of an editor iframe', async () => {
    const el = document.body;
    el.contentEditable = 'true';
    el.innerHTML = '<p>original</p>';
    el.focus();
    const paste = (event: ClipboardEvent) => {
      el.innerHTML = `<p>${event.clipboardData!.getData('text/plain')}</p>`;
    };
    el.addEventListener('paste', paste);
    const translator = new InputTranslator({ defaultTarget: 'en' });
    translator.start();
    vi.useFakeTimers();
    try {
      for (let i = 0; i < 3; i++) pressSpace(el);
      await vi.advanceTimersByTimeAsync(200);
      expect(el.innerHTML).toBe('<p>你好</p>');
      document.querySelector('aie-omt-input-hint')!.shadowRoot!.querySelector('button')!.click();
      await vi.advanceTimersByTimeAsync(200);
      expect(el.innerHTML).toBe('<p>original</p>');
    } finally {
      translator.stop();
      vi.useRealTimers();
      el.removeEventListener('paste', paste);
      el.removeAttribute('contenteditable');
    }
  });

  it('keeps an edit made in a microtask after a plain contenteditable paste', async () => {
    const el = document.body.appendChild(document.createElement('div'));
    el.contentEditable = 'true';
    el.textContent = 'original';
    el.focus();
    translate.mockResolvedValue('translated');
    const paste = vi.fn((event: ClipboardEvent) => {
      el.textContent = event.clipboardData!.getData('text/plain');
      if (el.textContent === 'translated') queueMicrotask(() => el.append(' plus sync'));
    });
    el.addEventListener('paste', paste);
    const translator = new InputTranslator({ defaultTarget: 'en' });
    translator.start();
    vi.useFakeTimers();
    try {
      for (let i = 0; i < 3; i++) pressSpace(el);
      await vi.advanceTimersByTimeAsync(200);
      const undo = document.querySelector('aie-omt-input-hint')?.shadowRoot?.querySelector('button');
      undo?.click();
      await vi.advanceTimersByTimeAsync(200);
      expect(el.textContent).toBe('translated plus sync');
      expect(paste).toHaveBeenCalledOnce();
      expect(document.querySelector('aie-omt-input-hint')).toBeNull();
      expect(undo).toBeFalsy();
    } finally {
      translator.stop();
      vi.useRealTimers();
    }
  });

  it.each(['keydown', 'keyup', 'second Enter'])('isolates trusted Undo releases across %s', async (scenario) => {
    const field = document.body.appendChild(document.createElement('input'));
    field.value = 'original';
    field.focus();
    const translator = new InputTranslator({ defaultTarget: 'en' });
    translator.start();
    const send = vi.fn();
    field.addEventListener('keyup', (event) => {
      if (event.isTrusted) send(event.code);
    });
    const codes = scenario === 'second Enter' ? ['Enter', 'NumpadEnter'] : ['Enter'];
    try {
      for (const code of codes) {
        for (let i = 0; i < 3; i++) pressSpace(field);
        await tick();
        pressSpace(field, { key: 'Tab' });
        const undo = document.querySelector('aie-omt-input-hint')!.shadowRoot!.querySelector('button')!;
        const key = { key: 'Enter', code, bubbles: true, composed: true, cancelable: true };
        if (scenario !== 'second Enter') {
          field.addEventListener('focus', () => field.dispatchEvent(new KeyboardEvent(scenario, key)), { once: true });
        }
        pressSpace(undo, key);
        undo.click();
        expect(field.value).toBe('original');
        expect(document.activeElement).toBe(field);
      }
      for (const code of codes) releaseKey(field, { key: 'Enter', code });
      expect(send).not.toHaveBeenCalled();
    } finally {
      translator.stop();
    }
  });

  it.each(['new keydown', 'disable'])('releases Enter after the host swallowed keyup and a %s follows', async (end) => {
    const field = document.createElement('input');
    field.value = 'original';
    document.body.append(field);
    field.focus();
    const translator = new InputTranslator({ defaultTarget: 'en' });
    translator.start();
    const key = { key: 'Enter', code: 'Enter', bubbles: true, composed: true, cancelable: true };
    const swallow = (event: KeyboardEvent) => event.stopImmediatePropagation();
    window.addEventListener('keyup', swallow, { capture: true, once: true });
    try {
      for (let i = 0; i < 3; i++) pressSpace(field);
      await tick();
      pressSpace(field, { key: 'Tab' });
      const undo = document.querySelector('aie-omt-input-hint')!.shadowRoot!.querySelector('button')!;
      pressSpace(undo, key);
      undo.click();
      expect(document.activeElement).toBe(field);
      const send = vi.fn();
      field.addEventListener('keyup', send);
      releaseKey(field, key);
      expect(send).not.toHaveBeenCalled();
      if (end === 'disable') translator.stop();
      else pressSpace(field, key);
      expect(releaseKey(field, key)).toBe(true);
      expect(send).toHaveBeenCalledOnce();
    } finally {
      window.removeEventListener('keyup', swallow, true);
      window.dispatchEvent(new Event('blur'));
      translator.stop();
    }
  });

  it('restores a single-line draft after the field removes newlines from the translation', async () => {
    const input = document.createElement('input');
    input.value = 'original';
    document.body.append(input);
    input.focus();
    translate.mockResolvedValue('first\nsecond');
    const translator = new InputTranslator({ defaultTarget: 'en' });
    translator.start();
    try {
      for (let i = 0; i < 3; i++) pressSpace(input);
      await tick();
      expect(input.value).toBe('firstsecond');
      document.querySelector('aie-omt-input-hint')!.shadowRoot!.querySelector('button')!.click();
      expect(input.value).toBe('original');
    } finally {
      translator.stop();
    }
  });

  it.each(['ctrlKey', 'metaKey'])(
    'lets the draft handle %s+Z after dictation changes the translation',
    async (modifier) => {
      const input = document.createElement('textarea');
      input.value = 'original';
      document.body.append(input);
      input.focus();
      const translator = new InputTranslator({ defaultTarget: 'en' });
      translator.start();
      try {
        for (let i = 0; i < 3; i++) pressSpace(input);
        await tick();
        expect(input.value).toBe('你好');
        input.value = 'dictated draft';
        input.dispatchEvent(new InputEvent('input', { bubbles: true }));
        expect(document.querySelector('aie-omt-input-hint')).toBeNull();
        const hostUndo = vi.fn();
        input.addEventListener('keydown', hostUndo);
        expect(pressSpace(input, { key: 'z', [modifier]: true })).toBe(true);
        expect(hostUndo).toHaveBeenCalledOnce();
        expect(input.value).toBe('dictated draft');
        expect(document.querySelector('aie-omt-input-hint')).toBeNull();
      } finally {
        translator.stop();
      }
    }
  );

  it.each(['Enter', ' '])(
    'tabs from the draft to Undo and isolates native %j activation through key release',
    async (key) => {
      const input = document.createElement('input');
      input.value = 'hello';
      const editor = document.createElement('div');
      document.body.append(editor);
      // A closed editor retargets document-level key events to its host. Content
      // scripts can still access the focused draft through the privileged API.
      const root = editor.attachShadow({ mode: 'closed' });
      Object.defineProperty(editor, 'openOrClosedShadowRoot', { value: root });
      root.append(input);
      input.focus();
      const t = new InputTranslator({ defaultTarget: 'zh-CN' });
      t.start();
      try {
        for (let i = 0; i < 3; i++) pressSpace(input, { composed: true });
        await tick();
        expect(root.activeElement).toBe(input);
        expect(input.value).toBe('你好');

        pressSpace(input, { key: 'Tab', composed: true });
        const shadow = document.querySelector('aie-omt-input-hint')!.shadowRoot!;
        const undo = shadow.querySelector('button')!;
        expect(shadow.activeElement).toBe(undo);
        const pageShortcut = vi.fn();
        const sendOnRelease = vi.fn();
        input.addEventListener('keyup', sendOnRelease);
        document.addEventListener('keydown', pageShortcut);
        document.addEventListener('keyup', pageShortcut);
        const release = (target: Element, releasedKey = key) => releaseKey(target, { key: releasedKey });
        try {
          expect(pressSpace(undo, { key, composed: true })).toBe(true);
          // Replay the native click default action that happy-dom does not synthesize.
          if (key === ' ') expect(release(undo)).toBe(true);
          undo.click();
          expect(root.activeElement).toBe(input);
          if (key === 'Enter') release(input);
          expect(sendOnRelease).not.toHaveBeenCalled();
          expect(pageShortcut).not.toHaveBeenCalled();
          release(input, 'Enter');
          expect(sendOnRelease).toHaveBeenCalledOnce();
        } finally {
          document.removeEventListener('keydown', pageShortcut);
          document.removeEventListener('keyup', pageShortcut);
        }
        expect(input.value).toBe('hello');
        expect(root.activeElement).toBe(input);
        expect(document.querySelector('aie-omt-input-hint')).toBeNull();
      } finally {
        t.stop();
      }
    }
  );

  it.each(['timeout', 'scroll', 'Escape'])('releases Ctrl+Z to the draft after %s ends Undo', async (end) => {
    vi.useFakeTimers();
    const input = document.createElement('input');
    input.value = 'original';
    document.body.append(input);
    input.focus();
    const translator = new InputTranslator({ defaultTarget: 'en' });
    translator.start();
    try {
      for (let i = 0; i < 3; i++) pressSpace(input);
      await vi.advanceTimersByTimeAsync(1);
      const host = document.querySelector('aie-omt-input-hint')!;
      expect(input.value).toBe('你好');
      if (end === 'timeout') await vi.advanceTimersByTimeAsync(4500);
      if (end === 'scroll') document.dispatchEvent(new Event('scroll'));
      if (end === 'Escape') {
        pressSpace(input, { key: 'Tab' });
        const undo = host.shadowRoot!.querySelector('button')!;
        expect(host.shadowRoot!.activeElement).toBe(undo);
        expect(pressSpace(undo, { key: 'Escape', composed: true })).toBe(false);
        expect(document.activeElement).toBe(input);
      }
      expect(host.isConnected).toBe(false);
      input.value = 'filled by editor';
      expect(pressSpace(input, { key: 'z', ctrlKey: true })).toBe(true);
      expect(input.value).toBe('filled by editor');
    } finally {
      translator.stop();
      vi.useRealTimers();
    }
  });

  it.each(['ctrlKey', 'metaKey'])('keeps %s+Z working after a page scroll hides the pill', async (modifier) => {
    vi.useFakeTimers();
    const input = document.body.appendChild(document.createElement('input'));
    input.value = 'original';
    input.focus();
    const translator = new InputTranslator({ defaultTarget: 'en' });
    translator.start();
    const translateAndScroll = async () => {
      for (let i = 0; i < 3; i++) pressSpace(input);
      await vi.advanceTimersByTimeAsync(1);
      expect(input.value).toBe('你好');
      document.dispatchEvent(new Event('scroll'));
      expect(document.querySelector('aie-omt-input-hint')).toBeNull();
    };
    try {
      await translateAndScroll();
      expect(pressSpace(input, { key: 'z', [modifier]: true })).toBe(false);
      expect(input.value).toBe('original');

      await translateAndScroll();
      await vi.advanceTimersByTimeAsync(4500);
      expect(pressSpace(input, { key: 'z', [modifier]: true })).toBe(true);
      expect(input.value).toBe('你好');

      input.value = 'original';
      await translateAndScroll();
      pressSpace(input, { key: 'a' });
      expect(pressSpace(input, { key: 'z', [modifier]: true })).toBe(true);
      expect(input.value).toBe('你好');
    } finally {
      translator.stop();
      vi.useRealTimers();
    }
  });

  it.each(['shown', 'hidden'])('leaves Ctrl+Z to another focused field with the pill %s', async (pill) => {
    const input = document.body.appendChild(document.createElement('input'));
    const other = document.body.appendChild(document.createElement('input'));
    input.value = 'original';
    input.focus();
    const translator = new InputTranslator({ defaultTarget: 'en' });
    translator.start();
    try {
      for (let i = 0; i < 3; i++) pressSpace(input);
      await tick();
      const button = document.querySelector('aie-omt-input-hint')!.shadowRoot!.querySelector('button')!;
      if (pill === 'hidden') document.dispatchEvent(new Event('scroll'));
      other.focus();
      const hostUndo = vi.fn();
      other.addEventListener('keydown', hostUndo);
      expect(pressSpace(other, { key: 'z', ctrlKey: true })).toBe(true);
      expect(hostUndo).toHaveBeenCalledOnce();
      expect(input.value).toBe('你好');
      if (pill === 'shown') button.click();
      else {
        input.focus();
        expect(pressSpace(input, { key: 'z', ctrlKey: true })).toBe(false);
      }
      expect(input.value).toBe('original');
    } finally {
      translator.stop();
    }
  });

  it.each(['filled by editor', '你好 '])(
    'keeps an editor change to %j before the user activates Undo',
    async (changed) => {
      const input = document.createElement('textarea');
      input.value = 'original';
      document.body.append(input);
      input.focus();
      const translator = new InputTranslator({ defaultTarget: 'en' });
      translator.start();
      try {
        for (let i = 0; i < 3; i++) pressSpace(input);
        await tick();
        expect(input.value).toBe('你好');
        input.value = changed;
        document.querySelector('aie-omt-input-hint')!.shadowRoot!.querySelector('button')!.click();
        expect(input.value).toBe(changed);
      } finally {
        translator.stop();
      }
    }
  );

  it('a mouse click elsewhere ends the undo window (clicking SEND instead of Enter)', async () => {
    const input = document.createElement('input');
    input.value = '你好';
    const sendButton = document.createElement('button');
    document.body.append(input, sendButton);
    input.focus();
    const t = new InputTranslator({ defaultTarget: 'en' });
    translate.mockResolvedValue('hello');
    t.start();

    pressSpace(input);
    pressSpace(input);
    pressSpace(input);
    await tick();
    expect(document.querySelector('aie-omt-input-hint')).not.toBeNull();

    const click = new PointerEvent('pointerdown', { bubbles: true });
    Object.defineProperty(click, 'isTrusted', { value: true });
    sendButton.dispatchEvent(click);

    expect(document.querySelector('aie-omt-input-hint')).toBeNull();
    expect(input.value).toBe('hello'); // dismissal never restores — only Z/pill do
    t.stop();
  });

  it('skips password inputs', async () => {
    const input = document.createElement('input');
    input.type = 'password';
    input.value = 'secret';
    document.body.appendChild(input);
    input.focus();
    const t = new InputTranslator({ defaultTarget: 'zh-CN' });
    t.start();

    pressSpace(input);
    pressSpace(input);
    pressSpace(input);
    await tick();

    expect(translate).not.toHaveBeenCalled();
    t.stop();
  });

  it.each(['typing', 'clicking the reveal button'])('skips a password shown as text after %s', async (seen) => {
    const input = document.body.appendChild(document.createElement('input'));
    const reveal = document.body.appendChild(document.createElement('button'));
    input.type = 'password';
    input.value = 'secret';
    input.focus();
    const t = new InputTranslator({ defaultTarget: 'zh-CN' });
    t.start();
    try {
      if (seen === 'typing') pressSpace(input, { key: 'a' });
      else {
        const press = new PointerEvent('pointerdown', { bubbles: true });
        Object.defineProperty(press, 'isTrusted', { value: true });
        reveal.dispatchEvent(press);
      }
      input.type = 'text';
      input.focus();
      for (let i = 0; i < 3; i++) pressSpace(input);
      await tick();
      expect(translate).not.toHaveBeenCalled();
      expect(input.value).toBe('secret');
    } finally {
      t.stop();
    }
  });

  it.each(['pointerdown', 'keydown'])('remembers unfocused passwords before a %s reveals them', (type) => {
    const root = document.body.appendChild(document.createElement('div')).attachShadow({ mode: 'open' });
    const inner = root.appendChild(document.createElement('div')).attachShadow({ mode: 'open' });
    const reveal = inner.appendChild(document.createElement('button'));
    const fields = [document.body, root, inner].map((parent) => {
      const input = parent.appendChild(document.createElement('input'));
      input.type = 'password';
      return input;
    });
    const reads = fields.map((input) => vi.spyOn(input, 'value', 'get'));
    reveal.addEventListener(type, () => {
      for (const input of fields) input.type = 'text';
    });
    const t = new InputTranslator({ defaultTarget: 'zh-CN' });
    t.start();
    try {
      if (type === 'keydown') pressSpace(reveal, { key: 'Enter', composed: true });
      else {
        const press = new PointerEvent(type, { bubbles: true, composed: true });
        Object.defineProperty(press, 'isTrusted', { value: true });
        reveal.dispatchEvent(press);
      }
      expect(fields.map((input) => input.type)).toEqual(['text', 'text', 'text']);
      expect(fields.map(classifyEditable)).toEqual([null, null, null]);
      for (const read of reads) expect(read).not.toHaveBeenCalled();
    } finally {
      t.stop();
    }
  });

  it("Undo restores the editor's OWN markup, not the flattened text it read", async () => {
    const editable = document.createElement('div');
    editable.className = 'ck-content';
    editable.setAttribute('contenteditable', 'true');
    editable.innerHTML = '<p>hello <strong>world</strong></p>';
    document.body.appendChild(editable);
    editable.focus();
    translate.mockResolvedValue('你好世界');
    injectViaMainWorld.mockImplementationOnce(async (_el, _value, opts) => {
      opts?.onModelCommit?.('你好\n世界');
      return 'applied';
    });
    const t = new InputTranslator({ defaultTarget: 'zh-CN' });
    t.start();

    pressSpace(editable);
    pressSpace(editable);
    pressSpace(editable);
    await tick();

    // The translation itself still goes in as plain text, race guard armed.
    expect(injectViaMainWorld).toHaveBeenNthCalledWith(1, editable, '你好世界', {
      expectedBefore: 'hello world',
      expectedRich: richSnapshot,
      onModelCommit: expect.any(Function),
    });

    document.querySelector('aie-omt-input-hint')!.shadowRoot!.querySelector('button')!.click();
    await tick();

    // …and the restore carries the snapshot, so <strong> comes back. Restoring
    // `original` alone would put the draft back as one flat line of text.
    expect(injectViaMainWorld).toHaveBeenNthCalledWith(2, editable, 'hello world', {
      expectedBefore: '你好\n世界',
      undo: true,
      rich: richSnapshot,
    });
    t.stop();
  });
});

it.each(['failed', 'restored', 'failed after stop', 'failed during the next translation'])(
  'reports only an Undo that did not land (%s)',
  async (scenario) => {
    const editable = document.body.appendChild(document.createElement('div'));
    editable.className = 'ck-content';
    editable.contentEditable = 'true';
    editable.textContent = 'hello world';
    editable.focus();
    injectViaMainWorld.mockImplementationOnce(async (_el, value, opts) => {
      opts?.onModelCommit?.(value);
      return 'applied';
    });
    const t = new InputTranslator({ defaultTarget: 'zh-CN' });
    t.start();
    try {
      for (let i = 0; i < 3; i++) pressSpace(editable);
      await tick();
      const restore = Promise.withResolvers<'applied' | 'miss'>();
      injectViaMainWorld.mockReturnValueOnce(restore.promise);
      const shadow = () => document.querySelector('aie-omt-input-hint')?.shadowRoot;
      shadow()!.querySelector('button')!.click();
      expect(shadow()).toBeFalsy();
      if (scenario === 'failed after stop') t.stop();
      if (scenario === 'failed during the next translation') {
        translate.mockReturnValueOnce(new Promise(() => {}));
        for (let i = 0; i < 3; i++) pressSpace(editable);
        await tick();
      }
      restore.resolve(scenario === 'restored' ? 'applied' : 'miss');
      await tick();
      expect(shadow()?.querySelector('.fail')?.textContent).toBe(
        scenario === 'failed' ? m.input_restore_failed() : undefined
      );
    } finally {
      t.stop();
    }
  }
);

it.each(['success', 'failure'])(
  'ignores late %s from a cancelled request after restarting the same draft',
  async (outcome) => {
    const old = Promise.withResolvers<string>();
    const current = Promise.withResolvers<string>();
    translate.mockReturnValueOnce(old.promise).mockReturnValueOnce(current.promise);
    const input = document.body.appendChild(document.createElement('input'));
    input.value = 'original draft';
    input.focus();
    const t = new InputTranslator({ defaultTarget: 'zh-CN' });
    vi.useFakeTimers();
    try {
      const start = async () => {
        t.start();
        for (let i = 0; i < 3; i++) pressSpace(input);
        await vi.advanceTimersByTimeAsync(0);
      };
      await start();
      t.stop();
      expect(translate.mock.calls[0][1].aborted).toBe(true);
      await start();
      expect(translate.mock.calls.map(([req]) => req.text)).toEqual(['original draft', 'original draft']);
      if (outcome === 'success') old.resolve('stale');
      else old.reject(new Error('cancelled'));
      await vi.advanceTimersByTimeAsync(0);
      expect(input.value).toBe('original draft');
      const hint = () => document.querySelector('aie-omt-input-hint')?.shadowRoot;
      expect(hint()?.querySelector('.aie-omt-input-hint-spinner')).toBeTruthy();

      current.resolve('new translation');
      await vi.advanceTimersByTimeAsync(0);
      expect(input.value).toBe('new translation');
      hint()!.querySelector('button')!.click();
      expect(input.value).toBe('original draft');
      expect(hint()).toBeFalsy();
    } finally {
      t.stop();
      vi.useRealTimers();
    }
  }
);

describe('InputTranslator re-translate cutoff', () => {
  const field = () => {
    const input = document.createElement('input');
    input.value = 'hello';
    document.body.appendChild(input);
    input.focus();
    return input;
  };
  const trigger = (el: Element) => {
    pressSpace(el);
    pressSpace(el);
    pressSpace(el);
  };

  it('sends the cutoff it waited for', async () => {
    const input = field();
    let release!: (v: number) => void;
    const t = new InputTranslator({ defaultTarget: 'zh-CN', freshSince: () => new Promise((r) => (release = r)) });
    t.start();
    trigger(input);
    await tick();
    expect(translate).not.toHaveBeenCalled(); // still waiting for the frame's state
    release(1234);
    await tick();
    expect(translate.mock.calls[0][0]).toMatchObject({ text: 'hello', freshSince: 1234 });
    t.stop();
  });

  it('the wait for the cutoff spends the same deadline the background gets', async () => {
    vi.useFakeTimers();
    // AbortSignal.timeout runs on the real clock, so a slow machine could abort the wait.
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockImplementation((ms) => {
      const controller = new AbortController();
      setTimeout(() => controller.abort(new DOMException('timed out', 'TimeoutError')), ms);
      return controller.signal;
    });
    try {
      const input = field();
      let release!: (v: number) => void;
      const t = new InputTranslator({ defaultTarget: 'zh-CN', freshSince: () => new Promise((r) => (release = r)) });
      t.start();
      const before = Date.now();
      trigger(input);
      await vi.advanceTimersByTimeAsync(30); // the frame answers late
      expect(translate).not.toHaveBeenCalled();
      release(1234);
      await vi.advanceTimersByTimeAsync(0);
      // Fixed when the gesture started (budget 50ms in this suite), not when the request left.
      expect(Date.now()).toBe(before + 30);
      expect(translate.mock.calls[0][2]).toBe(before + 50);
      t.stop();
    } finally {
      timeout.mockRestore();
      vi.useRealTimers();
    }
  });

  it('omits the field when there is no cutoff', async () => {
    const input = field();
    const t = new InputTranslator({ defaultTarget: 'zh-CN', freshSince: async () => undefined });
    t.start();
    trigger(input);
    await tick();
    expect(translate.mock.calls[0][0]).not.toHaveProperty('freshSince');
    t.stop();
  });

  it('a stop during the wait sends nothing, even when the cutoff arrives later', async () => {
    const input = field();
    let release!: (v: number) => void;
    const t = new InputTranslator({ defaultTarget: 'zh-CN', freshSince: () => new Promise((r) => (release = r)) });
    t.start();
    trigger(input);
    await tick();
    t.stop();
    release(1);
    await tick();
    expect(translate).not.toHaveBeenCalled();
  });

  it('the wait counts toward the timeout, and a late cutoff after it sends nothing', async () => {
    const input = field();
    let release!: (v: number) => void;
    const t = new InputTranslator({ defaultTarget: 'zh-CN', freshSince: () => new Promise((r) => (release = r)) });
    t.start();
    trigger(input);
    await tick(80); // past the 50ms budget
    release(1);
    await tick();
    expect(translate).not.toHaveBeenCalled();
    t.stop();
  });
});
