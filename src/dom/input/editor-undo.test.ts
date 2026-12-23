import { history, historyKeymap, isolateHistory } from '@codemirror/commands';
import { EditorState as CMState, type Extension } from '@codemirror/state';
import { EditorView as CMView, Decoration, keymap, WidgetType } from '@codemirror/view';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import CodeMirror from 'codemirror';
import { history as pmHistory, undo } from 'prosemirror-history';
import { keymap as pmKeymap } from 'prosemirror-keymap';
import { Schema } from 'prosemirror-model';
import { schema } from 'prosemirror-schema-basic';
import { EditorState } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import Quill from 'quill';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { startResponder } from '@/entrypoints/editor-injector.content/responder';
import { InputTranslator } from './index';
import { closeInjectorPort, receiveInjectorPortOffer, resetInjectorPortForTests } from './port-handshake';
import { INJECT_ATTR } from './protocol';

const translate = vi.hoisted(() => vi.fn(async () => 'translated'));
vi.mock('@/services/stream/client', () => ({ translateInput: translate }));
vi.mock('@/services/stream', () => ({ INPUT_TRANSLATION_TIMEOUT_MS: 5000 }));

const undoButton = () => document.querySelector('aie-omt-input-hint')?.shadowRoot?.querySelector('button');

beforeEach(() => {
  // happy-dom omits transferred ports. Exercise the real bridge with asynchronous delivery.
  vi.spyOn(window, 'postMessage').mockImplementation(((data: unknown, origin: string, ports: MessagePort[]) => {
    queueMicrotask(() => window.dispatchEvent(new MessageEvent('message', { data, origin, source: window, ports })));
  }) as typeof window.postMessage);
  const stopReceiver = receiveInjectorPortOffer();
  const stopResponder = startResponder();
  const translator = new InputTranslator({ defaultTarget: 'en' });
  translator.start();
  return () => {
    translator.stop();
    stopReceiver();
    closeInjectorPort();
    stopResponder?.();
    resetInjectorPortForTests();
  };
});

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function press(el: Element, key: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, composed: true, ...init });
  Object.defineProperty(event, 'isTrusted', { value: true });
  if (key === 'z') Object.defineProperties(event, { keyCode: { value: 90 }, which: { value: 90 } });
  return el.dispatchEvent(event);
}

const ctrlZ = (el: Element) => press(el, 'z', { code: 'KeyZ', ctrlKey: true });

async function trigger(el: HTMLElement, read: () => string, expected = 'translated') {
  el.focus();
  for (let i = 0; i < 3; i++) press(el, ' ');
  await vi.waitFor(() => {
    expect(read()).toBe(expected);
    expect(el.hasAttribute(INJECT_ATTR)).toBe(false);
    expect(
      document.querySelector('aie-omt-input-hint')?.shadowRoot?.querySelector('.aie-omt-input-hint-spinner')
    ).toBeFalsy();
  });
}

async function clickIfOffered(el: HTMLElement) {
  const button = undoButton();
  button?.click();
  await vi.waitFor(() => expect(el.hasAttribute(INJECT_ATTR)).toBe(false));
  return button;
}

function quillEditor(initial: string) {
  vi.stubGlobal('Quill', Quill);
  const q = new Quill(document.body.appendChild(document.createElement('div')));
  q.setText(initial);
  q.history.clear();
  q.history.cutoff();
  return q;
}

it('keeps recent Quill typing on host Ctrl+Z', async () => {
  const q = quillEditor('draft');
  q.insertText(5, ' today  ', 'user');
  q.setSelection(13, 0, 'silent');
  await trigger(q.root, () => q.getText().trimEnd());
  q.setSelection(10, 0, 'silent');
  ctrlZ(q.root);
  expect(q.getText().trimEnd()).toBe('draft today');
});

it('restores Quill formatting on Ctrl+Z with focus on Undo', async () => {
  const q = quillEditor('original');
  q.formatText(0, 3, 'bold', true);
  await trigger(q.root, () => q.getText().trimEnd());
  press(q.root, 'Tab');
  const button = undoButton()!;
  expect((button.getRootNode() as ShadowRoot).activeElement).toBe(button);
  ctrlZ(button);
  await vi.waitFor(() => expect(q.getText().trimEnd()).toBe('original'));
  expect(q.root.querySelector('strong')?.textContent).toBe('ori');
});

it('keeps recent TipTap typing on host Undo with StarterKit', async () => {
  const editor = new Editor({
    element: document.body.appendChild(document.createElement('div')),
    extensions: [StarterKit],
    content: '<p>hello from tiptap</p>',
  });
  try {
    const { view } = editor;
    view.dispatch(view.state.tr.insertText(' beta', view.state.doc.content.size - 1));
    await trigger(view.dom, () => editor.getText());
    ctrlZ(view.dom);
    expect(editor.getText()).toBe('hello from tiptap beta');
  } finally {
    editor.destroy();
  }
});

function proseMirror(initial: string, exposed = true, withHistory = false) {
  const pm = new EditorView(document.body, {
    state: EditorState.create({
      doc: schema.node('doc', null, [schema.node('paragraph', null, initial ? [schema.text(initial)] : [])]),
      plugins: withHistory ? [pmHistory(), pmKeymap({ 'Ctrl-z': undo })] : [],
    }),
  });
  if (exposed) Object.assign(pm.dom, { pmView: pm });
  pm.focus();
  return pm;
}

it('keeps recent ProseMirror typing on host Ctrl+Z', async () => {
  const pm = proseMirror('draft', true, true);
  try {
    pm.dispatch(pm.state.tr.insertText(' today  ', 6));
    await trigger(pm.dom, () => pm.state.doc.textContent);
    ctrlZ(pm.dom);
    expect(pm.state.doc.textContent.trimEnd()).toBe('draft today');
  } finally {
    pm.destroy();
  }
});

it.each([
  ['mention', 'immediate'],
  ['mention', 'delayed'],
  ['image', 'immediate'],
  ['image', 'delayed'],
])('preserves a collaborative ProseMirror %s on %s Undo', async (type, timing) => {
  const custom = new Schema({
    nodes: schema.spec.nodes.addBefore('text', 'mention', {
      group: 'inline',
      inline: true,
      atom: true,
      attrs: { id: {} },
      toDOM: (node) => ['span', { contenteditable: 'false' }, '@' + node.attrs.id],
    }),
    marks: schema.spec.marks,
  });
  const pm = new EditorView(document.body, {
    state: EditorState.create({
      doc: custom.node('doc', null, [custom.node('paragraph', null, [custom.text('original')])]),
    }),
  });
  Object.assign(pm.dom, { pmView: pm });
  try {
    await trigger(pm.dom, () => pm.state.doc.textContent);
    expect(undoButton()).toBeTruthy();
    const atom =
      type === 'mention' ? custom.node('mention', { id: 'Alice' }) : custom.node('image', { src: 'example.png' });
    pm.dispatch(pm.state.tr.insert(6, atom).setMeta('addToHistory', false));
    const saved = pm.state.doc;
    expect(saved.textBetween(0, saved.content.size, '\n')).toBe('translated');
    expect(pm.dom.innerText).toBe(type === 'mention' ? 'trans@Alicelated' : 'translated');
    // Also exercise a click before the mutation observer can dismiss Undo.
    if (timing === 'delayed') await new Promise((resolve) => setTimeout(resolve, 150));
    const button = await clickIfOffered(pm.dom);
    expect(pm.state.doc.toString()).toBe(saved.toString());
    if (timing === 'delayed') expect(button).toBeFalsy();
    else expect(button).toBeTruthy();
  } finally {
    pm.destroy();
  }
});

const paragraphs = (...lines: string[]) =>
  schema.node('doc', null, [
    schema.node('heading', { level: 2 }, [schema.text(lines[0])]),
    ...lines.slice(1).map((line) => {
      const marks = line === 'two' ? [schema.marks.strong.create()] : [];
      return schema.node('paragraph', null, line ? [schema.text(line, marks)] : []);
    }),
  ]);

it.each([
  [
    'the same lines',
    'ONE\nTWO\n\nTHREE',
    paragraphs('ONE', 'TWO', '', 'THREE').toString().replace('"TWO"', 'strong("TWO")'),
  ],
  ['fewer lines', 'ONE\nTWO THREE', 'doc(paragraph("ONE"), paragraph("TWO THREE"))'],
])('keeps the paragraphs of a ProseMirror draft when the reply has %s', async (_name, reply, after) => {
  const pm = proseMirror('');
  const saved = paragraphs('one', 'two', '', 'three');
  pm.dispatch(pm.state.tr.replaceWith(0, pm.state.doc.content.size, saved.content));
  translate.mockResolvedValueOnce(reply);
  try {
    await trigger(pm.dom, () => pm.state.doc.toString(), after);
    undoButton()!.click();
    await vi.waitFor(() => expect(pm.state.doc.toJSON()).toEqual(saved.toJSON()));
  } finally {
    pm.destroy();
  }
});

it('hands the text to a page whose browser ignores the clipboard data of a new event', async () => {
  // Firefox. What the extension sets with its own rights stays hidden from the page.
  class FirefoxEvent extends ClipboardEvent {
    readonly visible = new DataTransfer();
    override get clipboardData() {
      return this.visible;
    }
    get wrappedJSObject() {
      return this;
    }
  }
  vi.stubGlobal('ClipboardEvent', FirefoxEvent);
  const pm = proseMirror('original', false);
  try {
    const pasted: string[] = [];
    pm.dom.addEventListener('paste', (event) => pasted.push(event.clipboardData!.getData('text/plain')), true);
    await trigger(pm.dom, () => pm.state.doc.textContent);
    expect(pasted).toEqual(['translated']);
  } finally {
    pm.destroy();
  }
});

it.each(['update', 'apply'])('isolates ProseMirror history with deferred %s', async (phase) => {
  const pm = proseMirror('original', true, true);
  const errors: unknown[] = [];
  try {
    pm.setProps({
      dispatchTransaction(tr) {
        const next = phase === 'update' ? pm.state.apply(tr) : null;
        queueMicrotask(() => {
          try {
            pm.updateState(next ?? pm.state.apply(tr));
          } catch (error) {
            errors.push(error);
          }
        });
      },
    });
    await trigger(pm.dom, () => pm.state.doc.textContent);
    expect(errors).toEqual([]);
    expect(undoButton()).toBeTruthy();
  } finally {
    pm.destroy();
  }
});

it.each([true, false])('keeps an image added during the first ProseMirror read (exposed=%s)', async (exposed) => {
  const pm = proseMirror('original', exposed);
  try {
    translate.mockClear();
    for (let i = 0; i < 3; i++) press(pm.dom, ' ');
    expect(pm.dom.hasAttribute(INJECT_ATTR)).toBe(true);
    pm.dispatch(pm.state.tr.insert(5, schema.nodes.image.create({ src: 'upload.png' })));
    const saved = pm.state.doc;
    await vi.waitFor(() => expect(pm.dom.hasAttribute(INJECT_ATTR)).toBe(false));
    expect(translate).not.toHaveBeenCalled();
    expect(pm.state.doc.toJSON()).toEqual(saved.toJSON());
    expect(undoButton()).toBeFalsy();
  } finally {
    pm.destroy();
  }
});

it('restores a verified ProseMirror paste without an exposed view', async () => {
  const pm = proseMirror('original', false);
  try {
    await trigger(pm.dom, () => pm.state.doc.textContent);
    await vi.waitFor(() => expect(undoButton()).toBeTruthy());
    expect(undoButton()!.querySelector('.kbd')).toBeNull();
    undoButton()!.click();
    await vi.waitFor(() => expect(pm.state.doc.textContent).toBe('original'));
  } finally {
    pm.destroy();
  }
});

it.each(['  ', '\u00a0\u00a0'])('pastes no extra paragraph on Undo after typed spaces (%j)', async (spaces) => {
  const el = document.body.appendChild(document.createElement('div'));
  el.className = 'ProseMirror';
  el.contentEditable = 'true';
  el.innerHTML = `<p>original${spaces}<br></p>`;
  Object.defineProperty(el, 'innerText', { get: () => el.textContent + (el.querySelector('br') ? '\n' : '') });
  const pasted: string[] = [];
  el.addEventListener('paste', (event) => {
    pasted.push(event.clipboardData!.getData('text/plain'));
    el.innerHTML = `<p>${pasted.at(-1)}</p>`;
  });
  await trigger(el, () => el.textContent!);
  undoButton()!.click();
  await vi.waitFor(() => expect(pasted).toEqual(['translated', 'original']));
});

it.each(['bold', 'image'])('preserves a ProseMirror %s added before DOM Undo', async (change) => {
  const pm = proseMirror('original', false);
  try {
    await trigger(pm.dom, () => pm.state.doc.textContent);
    const tr = pm.state.tr;
    if (change === 'bold') tr.addMark(1, 4, schema.marks.strong.create());
    else tr.insert(5, schema.nodes.image.create({ src: 'example.png' }));
    pm.dispatch(tr.setMeta('addToHistory', false));
    const saved = pm.state.doc;
    expect(pm.dom.innerText).toBe('translated');
    const paste = vi.fn();
    pm.dom.addEventListener('paste', paste);
    undoButton()!.click();
    // Allow the selection wait and model-miss check to finish.
    await new Promise((resolve) => setTimeout(resolve, 250));
    expect(pm.state.doc.toString()).toBe(saved.toString());
    expect(paste).not.toHaveBeenCalled();
  } finally {
    pm.destroy();
  }
});

it('refuses DOM Undo when a ProseMirror view becomes readable after the paste', async () => {
  const pm = proseMirror('original', false);
  try {
    await trigger(pm.dom, () => pm.state.doc.textContent);
    const paste = vi.fn();
    pm.dom.addEventListener('paste', paste);
    Object.assign(pm.dom, { pmView: pm });
    const read = vi.spyOn(pm.state.doc, 'descendants');
    undoButton()!.click();
    await vi.waitFor(() => {
      expect(read).toHaveBeenCalled();
      expect(pm.dom.hasAttribute(INJECT_ATTR)).toBe(false);
    });
    expect(paste).not.toHaveBeenCalled();
    expect(pm.state.doc.textContent).toBe('translated');
  } finally {
    pm.destroy();
  }
});

function cm6(initial: string, withHistory = false, deferred = false, extra: Extension = []) {
  // happy-dom emits synchronous selectionchange inside the view update.
  const suppress = (event: Event) => event.stopImmediatePropagation();
  document.addEventListener('selectionchange', suppress, true);
  const view = new CMView({
    parent: document.body,
    state: CMState.create({
      doc: initial,
      extensions: [
        withHistory ? [history(), keymap.of(historyKeymap)] : [],
        deferred ? CMState.lineSeparator.of('\r\n') : [],
        extra,
      ],
    }),
    dispatchTransactions: deferred ? (transactions, v) => queueMicrotask(() => v.update(transactions)) : undefined,
  });
  return {
    view,
    el: view.contentDOM,
    read: () => view.state.doc.toString(),
    destroy() {
      view.destroy();
      document.removeEventListener('selectionchange', suppress, true);
    },
  };
}

it.each(['shown', 'collapsed'])('keeps Undo with a CodeMirror 6 selection counter widget (%s)', async (when) => {
  class Counter extends WidgetType {
    toDOM() {
      return Object.assign(document.createElement('span'), { textContent: '3 selected' });
    }
  }
  const counter = CMView.decorations.compute(['selection'], (state) => {
    const selection = state.selection.main;
    return selection.empty
      ? Decoration.none
      : Decoration.set([Decoration.widget({ widget: new Counter(), side: 1 }).range(selection.to)]);
  });
  const cm = cm6('original', false, false, counter);
  try {
    await trigger(cm.el, cm.read);
    expect(undoButton()).toBeTruthy();
    cm.view.dispatch({ selection: { anchor: 1, head: 4 } });
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(cm.el.innerText).toContain('3 selected');
    expect(cm.read()).toBe('translated');
    if (when === 'collapsed') {
      cm.view.dispatch({ selection: { anchor: 1 } });
      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(cm.el.textContent).toBe('translated');
    }
    expect(undoButton()).toBeTruthy();
    undoButton()!.click();
    await vi.waitFor(() => expect(cm.read()).toBe('original'));
  } finally {
    cm.destroy();
  }
});

it.each(['Quill', 'CodeMirror 6'])('hides Undo after host Ctrl+Z in %s', async (editor) => {
  const cm = editor === 'CodeMirror 6' ? cm6('original', true) : null;
  const q = cm ? null : quillEditor('original');
  const el = cm?.el ?? q!.root;
  const read = cm?.read ?? (() => q!.getText().trimEnd());
  try {
    await trigger(el, read);
    expect(undoButton()).toBeTruthy();
    q?.setSelection(10, 0, 'silent');
    ctrlZ(el);
    expect(read()).toBe('original');
    await vi.waitFor(() => expect(undoButton()).toBeFalsy(), { timeout: 500 });
  } finally {
    cm?.destroy();
  }
});

it.each(['CodeMirror 6', 'ProseMirror'])(
  'keeps a clickable Undo after Ctrl+Z in %s without history',
  async (editor) => {
    const cm = editor === 'CodeMirror 6' ? cm6('original') : null;
    const pm = cm ? null : proseMirror('original');
    const el = cm?.el ?? pm!.dom;
    const read = cm?.read ?? (() => pm!.state.doc.textContent);
    try {
      await trigger(el, read);
      const button = undoButton()!;
      expect(button).toBeTruthy();
      ctrlZ(el);
      undoButton()?.click();
      await vi.waitFor(() => expect(read()).toBe('original'));
      expect(button.querySelector('.kbd')).toBeNull();
    } finally {
      cm?.destroy();
      pm?.destroy();
    }
  }
);

it.each(['ctrlKey', 'metaKey'])('restores CodeMirror 6 on %s+Z with focus on Undo', async (modifier) => {
  const cm = cm6('original', true);
  try {
    await trigger(cm.el, cm.read);
    press(cm.el, 'Tab');
    const button = undoButton()!;
    expect((button.getRootNode() as ShadowRoot).activeElement).toBe(button);
    press(button, 'z', { [modifier]: true });
    await vi.waitFor(() => expect(cm.read()).toBe('original'));
  } finally {
    cm.destroy();
  }
});

it('undoes a deferred CodeMirror 6 CRLF translation', async () => {
  const cm = cm6('original', false, true);
  try {
    translate.mockResolvedValueOnce('first\r\nsecond');
    await trigger(cm.el, cm.read, 'first\nsecond');
    undoButton()?.click();
    await vi.waitFor(() => expect(cm.read()).toBe('original'));
  } finally {
    cm.destroy();
  }
});

it.each([false, true])('keeps recent CodeMirror 6 typing on Ctrl+Z with isolateHistory exposed=%s', async (exposed) => {
  const cm = cm6('draft', true);
  try {
    if (exposed) Object.assign(cm.view, { isolateHistory });
    cm.view.dispatch({ changes: { from: 5, insert: ' today  ' }, userEvent: 'input.type' });
    await trigger(cm.el, cm.read);
    ctrlZ(cm.el);
    expect(cm.read()).toBe('draft today  ');
  } finally {
    cm.destroy();
  }
});

it('hides Undo after CodeMirror 5 Ctrl+Z with an empty textarea', async () => {
  const cm = CodeMirror(document.body, { value: 'original' });
  const el = cm.getInputField();
  try {
    await trigger(el, () => cm.getValue());
    expect(undoButton()).toBeTruthy();
    expect(el.value).toBe('');
    ctrlZ(el);
    expect(cm.getValue()).toBe('original');
    expect(el.value).toBe('');
    await vi.waitFor(() => expect(undoButton()).toBeFalsy(), { timeout: 500 });
  } finally {
    el.blur();
  }
});

it('keeps recent CodeMirror 5 typing on Ctrl+Z', async () => {
  const cm = CodeMirror(document.body, { value: 'draft' });
  cm.replaceRange(' today  ', { line: 0, ch: 5 }, undefined, '+input');
  const el = cm.getInputField();
  try {
    await trigger(el, () => cm.getValue());
    ctrlZ(el);
    expect(cm.getValue()).toBe('draft today  ');
  } finally {
    el.blur();
  }
});

it('keeps a synchronous CodeMirror 5 change callback edit', async () => {
  const cm = CodeMirror(document.body, { value: 'original' });
  cm.on('change', () => {
    if (cm.getValue() === 'translated') cm.replaceRange(' plus sync', { line: 0, ch: 10 });
  });
  const el = cm.getInputField();
  try {
    await trigger(el, () => cm.getValue(), 'translated plus sync');
    const button = await clickIfOffered(el);
    expect(cm.getValue()).toBe('translated plus sync');
    expect(button).toBeFalsy();
  } finally {
    el.blur();
  }
});

it('preserves Quill formatting added during translation and restores it on the next Undo', async () => {
  const q = quillEditor('original');
  const pending = Promise.withResolvers<string>();
  translate.mockClear().mockReturnValueOnce(pending.promise);
  q.root.focus();
  for (let i = 0; i < 3; i++) press(q.root, ' ');
  await vi.waitFor(() => expect(translate).toHaveBeenCalledOnce());
  q.formatText(0, 3, 'bold', true, 'user');
  pending.resolve('stale');
  await vi.waitFor(() =>
    expect(
      document.querySelector('aie-omt-input-hint')?.shadowRoot?.querySelector('.aie-omt-input-hint-spinner')
    ).toBeFalsy()
  );
  expect(q.getText().trimEnd()).toBe('original');
  expect(q.root.querySelector('strong')?.textContent).toBe('ori');
  expect(undoButton()).toBeFalsy();

  await trigger(q.root, () => q.getText().trimEnd());
  undoButton()!.click();
  await vi.waitFor(() => expect(q.getText().trimEnd()).toBe('original'));
  expect(q.root.querySelector('strong')?.textContent).toBe('ori');
});

it.each(['bold', 'image'])('hides Undo after a Quill %s edit with unchanged text', async (change) => {
  const q = quillEditor('original');
  await trigger(q.root, () => q.getText().trimEnd());
  expect(undoButton()).toBeTruthy();
  q.setSelection(2, 0, 'silent');
  if (change === 'bold') q.formatText(0, 3, 'bold', true, 'api');
  else q.insertEmbed(2, 'image', 'https://example.org/x.png', 'api');
  expect(q.getText().trimEnd()).toBe('translated');
  await vi.waitFor(() => expect(undoButton()).toBeFalsy(), { timeout: 500 });
});

it('keeps a synchronous Quill text-change callback edit', async () => {
  const q = quillEditor('original');
  q.once('text-change', () => q.insertText(10, ' plus sync', 'api'));
  await trigger(q.root, () => q.getText().trimEnd(), 'translated plus sync');
  const button = await clickIfOffered(q.root);
  expect(q.getText().trimEnd()).toBe('translated plus sync');
  expect(button).toBeFalsy();
});

it.each(['bold', 'image'])('keeps a synchronous Quill %s edit in text-change', async (change) => {
  const q = quillEditor('original');
  q.once('text-change', () => {
    if (change === 'bold') q.formatText(0, 3, 'bold', true, 'api');
    else q.insertEmbed(2, 'image', 'https://example.org/x.png', 'api');
  });
  await trigger(q.root, () => q.getText().trimEnd());
  const button = await clickIfOffered(q.root);
  if (change === 'bold') expect(q.root.querySelector('strong')?.textContent).toBe('tra');
  else expect(q.root.querySelector('img')).toBeTruthy();
  expect(button).toBeFalsy();
});

it.each(['microtask', 'before click'])('keeps Quill bold formatting added after commit (%s)', async (when) => {
  const q = quillEditor('original');
  const bold = () => q.formatText(0, 3, 'bold', true, 'api');
  if (when === 'microtask') q.once('text-change', () => queueMicrotask(bold));
  await trigger(q.root, () => q.getText().trimEnd());
  if (when === 'before click') {
    expect(undoButton()).toBeTruthy();
    bold();
  }
  const button = await clickIfOffered(q.root);
  expect(q.root.querySelector('strong')?.textContent).toBe('tra');
  if (when === 'microtask') expect(button).toBeFalsy();
});

// Monaco's ESM graph is large; a cold import under the full parallel suite can
// exceed the default test timeout, so load it once up front.
let monaco: typeof import('monaco-editor/esm/vs/editor/editor.api.js');
beforeAll(async () => {
  monaco = await import('monaco-editor/esm/vs/editor/editor.api.js');
}, 60_000);

it.each(['recent typing', 'synchronous callback edit'])('preserves Monaco %s', async (scenario) => {
  // Monaco measures text on a canvas, which happy-dom does not implement.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    new Proxy(
      { measureText: () => ({ width: 10 }) },
      { get: (t, key) => Reflect.get(t, key) ?? (() => {}) }
    ) as unknown as CanvasRenderingContext2D
  );
  vi.stubGlobal('monaco', monaco);
  const div = document.body.appendChild(document.createElement('div'));
  const editor = monaco.editor.create(div, {
    value: 'draft',
    minimap: { enabled: false },
    dimension: { width: 480, height: 120 },
  });
  const model = editor.getModel()!;
  const el = div.querySelector<HTMLTextAreaElement>('textarea.inputarea')!;
  try {
    editor.focus();
    editor.setPosition({ lineNumber: 1, column: 6 });
    editor.trigger('keyboard', 'type', { text: ' today' });
    el.addEventListener('keydown', (event) => {
      if (event.key === ' ') event.preventDefault();
    });
    const sync = scenario === 'synchronous callback edit';
    if (sync)
      editor.onDidChangeModelContent(() => {
        if (editor.getValue() === 'translated')
          model.applyEdits([{ range: new monaco.Range(1, 11, 1, 11), text: ' plus sync' }]);
      });
    await trigger(el, () => editor.getValue(), sync ? 'translated plus sync' : 'translated');
    if (sync) {
      const button = await clickIfOffered(el);
      expect(editor.getValue()).toBe('translated plus sync');
      expect(button).toBeFalsy();
    } else {
      expect(undoButton()).toBeTruthy();
      // The model implements undo, though Monaco omits it from ITextModel.
      if (ctrlZ(el)) await (model as typeof model & { undo(): Promise<void> }).undo();
      expect(editor.getValue()).toBe('draft today');
      await vi.waitFor(() => expect(undoButton()).toBeFalsy(), { timeout: 500 });
    }
  } finally {
    editor.dispose();
    model.dispose();
  }
});
