import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { startResponder } from '@/entrypoints/editor-injector.content/responder';
import { InputTranslator } from './index';
import { injectViaMainWorld, readViaMainWorld } from './injector-bridge';
import {
  closeInjectorPort,
  injectorPort,
  invalidateInjectorPort,
  receiveInjectorPortOffer,
  resetInjectorPortForTests,
} from './port-handshake';
import { INJECT_ATTR, INJECT_REQ, INJECT_RES } from './protocol';
import { replaceEditableText } from './replace';

let stopResponder: (() => void) | undefined;
let stopReceiver: (() => void) | undefined;
let initialWindowListeners: EventListenerOrEventListenerObject[];

vi.mock('@/services/stream/client', () => ({ translateInput: async () => 'translated' }));
vi.mock('@/services/stream', () => ({ INPUT_TRANSLATION_TIMEOUT_MS: 5000 }));

function keydown(target: Element, key: string, modifiers: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...modifiers });
  Object.defineProperty(event, 'isTrusted', { value: true });
  return target.dispatchEvent(event);
}

function startCodeMirror(collaborate = false) {
  const editor = document.createElement('div');
  editor.className = 'CodeMirror';
  const conduit = document.createElement('textarea');
  editor.appendChild(document.createElement('div')).append(conduit);
  document.body.append(editor);
  conduit.focus();
  const model = {
    value: 'original',
    getInputField: () => conduit,
    getValue: () => model.value,
    setValue: (value: string) => {
      model.value = value;
      if (collaborate && value === 'translated') {
        queueMicrotask(() => {
          model.value += ' plus collaborator edit';
        });
      }
    },
  };
  Object.assign(editor, { CodeMirror: model });
  const translator = new InputTranslator({ defaultTarget: 'en' });
  translator.start();
  for (let i = 0; i < 3; i++) keydown(conduit, ' ');
  return { translator, conduit, model };
}

const undoButton = () => document.querySelector('aie-omt-input-hint')?.shadowRoot?.querySelector('button');

it('protects a collaborator edit between CodeMirror commit and verification', async () => {
  const { translator, model, conduit } = startCodeMirror(true);
  try {
    await vi.waitFor(() => expect(model.value).toBe('translated plus collaborator edit'));
    await vi.waitFor(() => expect(conduit.hasAttribute(INJECT_ATTR)).toBe(false));
    const undo = undoButton();
    undo?.click();
    if (undo) await vi.waitFor(() => expect(conduit.hasAttribute(INJECT_ATTR)).toBe(false));
    expect(model.value).toBe('translated plus collaborator edit');
    expect(undo).toBeFalsy();
    // A write did land, so the failure notice claiming the original was kept is wrong too.
    expect(document.querySelector('aie-omt-input-hint')).toBeNull();
  } finally {
    translator.stop();
  }
});

it.each(['translated', 'translated plus collaborator edit'])(
  'checks a deferred CodeMirror commit of %s before allowing Undo',
  async (result) => {
    const editor = mountEditor();
    const dispatch = editor.view.dispatch.getMockImplementation()!;
    editor.view.dispatch.mockImplementationOnce(() => {
      queueMicrotask(() => dispatch({ changes: { insert: result } }));
    });
    editor.el.setAttribute('contenteditable', 'true');
    editor.el.focus();
    const paste = vi.fn();
    editor.el.addEventListener('paste', paste);
    const applied = await replaceEditableText(editor.el, 'contenteditable', 'translated', {
      expectedBefore: editor.value(),
    });
    expect(editor.value()).toBe(result);
    expect(paste).not.toHaveBeenCalled();
    expect(editor.el.textContent).toBe('Only the visible fragment');
    expect(applied).toBe(result === 'translated');
  }
);

it.each(['ctrlKey', 'metaKey'])('passes %s+Z to CodeMirror after a model-only edit', async (modifier) => {
  const { translator, model, conduit } = startCodeMirror();
  try {
    await vi.waitFor(() => expect(undoButton()).toBeTruthy());
    model.value += ' plus collaborator edit';
    const hostUndo = vi.fn();
    conduit.addEventListener('keydown', hostUndo);
    expect(keydown(conduit, 'z', { [modifier]: true })).toBe(true);
    expect(hostUndo).toHaveBeenCalledOnce();
    expect(model.value).toBe('translated plus collaborator edit');
  } finally {
    translator.stop();
  }
});

it('does not fall back to the DOM if CodeMirror can no longer verify a model Undo', async () => {
  const editor = mountEditor();
  editor.el.setAttribute('contenteditable', 'true');
  editor.el.focus();
  const original = editor.value();
  expect(await replaceEditableText(editor.el, 'contenteditable', 'translated', { expectedBefore: original })).toBe(
    true
  );
  const viewport = editor.el.innerText;
  Reflect.deleteProperty(editor.el, 'cmTile');
  const restored = await replaceEditableText(editor.el, 'contenteditable', original, {
    expectedDomBefore: viewport,
    expectedBefore: 'translated',
  });
  expect(editor.el.innerText).toBe(viewport);
  expect(restored).toBe(false);
});

it('keeps a model edit when a resumed legacy responder omits committed text', async () => {
  // Emulate the old wire contract on the existing port, including its permissive undo.
  const prototype: MessagePort = Object.getPrototypeOf((await injectorPort())!);
  const post = prototype.postMessage;
  vi.spyOn(prototype, 'postMessage').mockImplementation(function (this: MessagePort, data) {
    if (data.__omni === INJECT_RES && data.status === 'applied') delete data.text;
    if (data.__omni === INJECT_REQ) delete data.undo;
    post.call(this, data);
  });
  startResponder();
  const { translator, model, conduit } = startCodeMirror();
  try {
    await vi.waitFor(() => expect(model.value).toBe('translated'));
    await vi.waitFor(() => expect(conduit.hasAttribute(INJECT_ATTR)).toBe(false));
    model.value += ' ';
    const undo = undoButton();
    undo?.click();
    if (undo) await vi.waitFor(() => expect(conduit.hasAttribute(INJECT_ATTR)).toBe(false));
    expect(model.value).toBe('translated ');
    expect(undo).toBeFalsy();
    expect(document.querySelector('aie-omt-input-hint')).toBeNull();
    expect(keydown(conduit, 'z', { ctrlKey: true })).toBe(true);
  } finally {
    translator.stop();
  }
});

function mountEditor(parent: Node = document.body) {
  const el = document.createElement('div');
  el.className = 'cm-content';
  el.textContent = 'Only the visible fragment';
  let value = 'The complete editor model';
  const view = {
    state: {
      get doc() {
        return { toString: () => value, length: value.length };
      },
    },
    dispatch: vi.fn((tr: { changes: { insert: string } }) => {
      value = tr.changes.insert;
    }),
  };
  Object.assign(el, { cmTile: { view } });
  parent.appendChild(el);
  return { el, view, value: () => value };
}

beforeEach(() => {
  resetInjectorPortForTests();
  document.body.innerHTML = '';
  // happy-dom drops transferred ports. Preserve the browser event shape and
  // asynchronous delivery while exercising both real protocol endpoints.
  vi.spyOn(window, 'postMessage').mockImplementation(((data: unknown, origin: string, ports?: MessagePort[]) => {
    queueMicrotask(() =>
      window.dispatchEvent(
        new MessageEvent('message', {
          data,
          origin,
          source: window,
          ports: ports ?? [],
        })
      )
    );
  }) as typeof window.postMessage);
  stopReceiver = receiveInjectorPortOffer();
  const added = vi.spyOn(window, 'addEventListener');
  stopResponder = startResponder();
  initialWindowListeners = added.mock.calls.filter(([type]) => type === 'message').map(([, listener]) => listener);
});
afterEach(() => {
  stopReceiver?.();
  closeInjectorPort();
  stopResponder?.();
  resetInjectorPortForTests();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

it('keeps early closed roots and a healthy port across repeated late bootstraps', async () => {
  const host = document.createElement('div');
  document.body.append(host);
  const shadow = host.attachShadow({ mode: 'closed' });
  const editor = mountEditor(shadow);
  const first = await injectorPort();
  const hook = Element.prototype.attachShadow;
  startResponder();
  startResponder();
  expect(Element.prototype.attachShadow).toBe(hook);
  expect(await injectorPort()).toBe(first);
  expect(await readViaMainWorld(editor.el)).toEqual({ text: editor.value() });
});

it('reconnects a closed cached port and ignores later invalidation of its predecessor', async () => {
  const editor = mountEditor();
  const first = await injectorPort();
  expect(first).not.toBeNull();
  first!.close();
  expect(await readViaMainWorld(editor.el)).toEqual({ text: editor.value() });
  const replacement = await injectorPort();
  expect(replacement).not.toBe(first);
  invalidateInjectorPort(first!);
  expect(await injectorPort()).toBe(replacement);
});

it('repairs erased window listeners after document root replacement', async () => {
  const first = await injectorPort();
  first!.close();
  for (const listener of initialWindowListeners) window.removeEventListener('message', listener);
  const root = document.createElement('html');
  root.append(document.createElement('body'));
  document.documentElement.remove();
  document.append(root);
  const editor = mountEditor();
  // The observer stays attached to Document, not the root that was removed.
  await new Promise((resolve) => setImmediate(resolve));
  expect(await readViaMainWorld(editor.el)).toEqual({ text: editor.value() });
});

it('can read and apply after missing the entire early receiver', async () => {
  stopReceiver?.();
  const editor = mountEditor();
  expect(await readViaMainWorld(editor.el)).toEqual({ text: editor.value() });
  expect(await injectViaMainWorld(editor.el, 'Translated model', { expectedBefore: editor.value() })).toBe('applied');
  expect(editor.value()).toBe('Translated model');
  expect(editor.view.dispatch).toHaveBeenCalledOnce();
});

it('preserves a CodeMirror 5 model-only trailing space on Undo', async () => {
  const editor = document.createElement('div');
  editor.className = 'CodeMirror';
  const conduit = document.createElement('textarea');
  editor.appendChild(document.createElement('div')).append(conduit);
  document.body.append(editor);
  let model = 'original  ';
  const setValue = vi.fn((value: string) => {
    model = value;
  });
  Object.assign(editor, { CodeMirror: { getInputField: () => conduit, getValue: () => model, setValue } });

  const onModelCommit = vi.fn();
  expect(
    await replaceEditableText(conduit, 'textarea', 'translated', { expectedBefore: 'original', onModelCommit })
  ).toBe(true);
  expect(onModelCommit).toHaveBeenCalledWith('translated', undefined);
  expect(model).toBe('translated');
  model += ' ';
  expect(
    await replaceEditableText(conduit, 'textarea', 'original', {
      expectedDomBefore: conduit.value,
      expectedBefore: 'translated',
    })
  ).toBe(false);
  expect(setValue).toHaveBeenCalledTimes(1);
  expect(model).toBe('translated ');
});

it('cancels an in-flight handshake without adopting its queued offer after teardown', async () => {
  const pending = injectorPort();
  closeInjectorPort();
  expect(await pending).toBeNull();
  for (let i = 0; i < 3; i++) await new Promise((resolve) => setImmediate(resolve));
  stopResponder?.();
  stopResponder = startResponder();
  // A new bootstrap gets a fresh generation; teardown did not leave the
  // previous pending promise or unsolicited offer cached.
  expect(await injectorPort()).not.toBeNull();
});
