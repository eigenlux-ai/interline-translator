import { EditorState as CMState } from '@codemirror/state';
import { EditorView as CMView } from '@codemirror/view';
import { Editor, Node } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import CodeMirror from 'codemirror';
import Quill from 'quill';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { startResponder } from '@/entrypoints/editor-injector.content/responder';
import { InputTranslator } from './index';
import { closeInjectorPort, receiveInjectorPortOffer, resetInjectorPortForTests } from './port-handshake';

const translate = vi.hoisted(() => vi.fn(async (_request: { text: string }) => 'translated'));
vi.mock('@/services/stream/client', () => ({ translateInput: translate }));
vi.mock('@/services/stream', () => ({ INPUT_TRANSLATION_TIMEOUT_MS: 5000 }));

const cleanups: Array<() => void> = [];

beforeEach(() => {
  translate.mockClear();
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
  for (const cleanup of cleanups.splice(0).reverse()) cleanup();
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const mount = () => document.body.appendChild(document.createElement('div'));

function press(el: HTMLElement) {
  el.focus();
  expect(document.activeElement).toBe(el);
  for (let i = 0; i < 3; i++) {
    const event = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true, composed: true });
    Object.defineProperty(event, 'isTrusted', { value: true });
    el.dispatchEvent(event);
  }
}

/** Triple-space in `el`, then wait until the field it stands for reads as the translation. */
async function translateFrom(el: HTMLElement, read: () => string) {
  press(el);
  await vi.waitFor(() => expect(read()).toBe('translated'));
}

const sentText = () => translate.mock.calls.map(([request]) => request.text);

/** TipTap with a node view (contenteditable=false, as ProseMirror sets it) holding `widget`. */
function tiptapAround(widget: HTMLElement): Editor {
  const block = Node.create({
    name: 'widget',
    group: 'block',
    atom: true,
    parseHTML: () => [{ tag: 'figure' }],
    renderHTML: () => ['figure'],
    addNodeView: () => () => {
      const dom = document.createElement('figure');
      dom.append(widget);
      return { dom, stopEvent: () => true, ignoreMutation: () => true };
    },
  });
  const editor = new Editor({
    element: mount(),
    extensions: [StarterKit, block],
    content: '<p>outer document</p><figure></figure>',
  });
  cleanups.push(() => editor.destroy());
  expect(editor.view.dom.contains(widget)).toBe(true);
  return editor;
}

function quillAround(widget: HTMLElement): Quill {
  const BlockEmbed = Quill.import('blots/block/embed') as unknown as {
    new (...args: never[]): object;
    create(value?: unknown): HTMLElement;
  };
  class Widget extends BlockEmbed {
    static blotName = 'widget';
    static tagName = 'figure';
    static override create(value?: unknown) {
      const dom = super.create(value);
      dom.contentEditable = 'false';
      dom.append(widget);
      return dom;
    }
    static value() {
      return true;
    }
  }
  Quill.register('formats/widget', Widget as never, true);
  vi.stubGlobal('Quill', Quill);
  const quill = new Quill(mount());
  quill.setText('outer document\n');
  quill.insertEmbed(15, 'widget', true);
  expect(quill.root.contains(widget)).toBe(true);
  return quill;
}

function nativeField(tag: 'input' | 'textarea') {
  const field = document.createElement(tag);
  field.value = 'caption';
  return field;
}

it.each(['input', 'textarea'] as const)('translates only an <%s> inside a TipTap node view', async (tag) => {
  const field = nativeField(tag);
  const editor = tiptapAround(field);
  const saved = editor.getJSON();
  await translateFrom(field, () => field.value);
  expect(sentText()).toEqual(['caption']);
  expect(editor.getJSON()).toEqual(saved);
  expect(field.isConnected).toBe(true);
});

it.each(['input', 'textarea'] as const)('translates only an <%s> inside a Quill embed', async (tag) => {
  const field = nativeField(tag);
  const quill = quillAround(field);
  const saved = quill.getContents().ops;
  await translateFrom(field, () => field.value);
  expect(sentText()).toEqual(['caption']);
  expect(quill.getContents().ops).toEqual(saved);
  expect(field.isConnected).toBe(true);
});

it('keeps the TipTap document when focus moves into its nested <input> during the request', async () => {
  const field = nativeField('input');
  const editor = tiptapAround(field);
  const saved = editor.getJSON();
  const pending = Promise.withResolvers<string>();
  translate.mockReturnValueOnce(pending.promise);
  press(editor.view.dom);
  await vi.waitFor(() => expect(sentText()).toEqual(['outer document']));
  field.focus();
  pending.resolve('translated');
  await vi.waitFor(() => expect(document.querySelector('aie-omt-input-hint')).toBeNull());
  expect(editor.getJSON()).toEqual(saved);
  expect(document.activeElement).toBe(field);
});

it('translates only a CodeMirror 6 block inside TipTap', async () => {
  // happy-dom emits synchronous selectionchange inside the view update.
  const suppress = (event: Event) => event.stopImmediatePropagation();
  document.addEventListener('selectionchange', suppress, true);
  cleanups.push(() => document.removeEventListener('selectionchange', suppress, true));
  const parent = document.createElement('div');
  const cm = new CMView({ parent, state: CMState.create({ doc: 'code comment' }) });
  cleanups.push(() => cm.destroy());
  const editor = tiptapAround(parent);
  const saved = editor.getJSON();
  await translateFrom(cm.contentDOM, () => cm.state.doc.toString());
  expect(sentText()).toEqual(['code comment']);
  expect(editor.getJSON()).toEqual(saved);
  expect(cm.dom.isConnected).toBe(true);
});

it('translates only a CodeMirror 5 block inside TipTap', async () => {
  const parent = document.createElement('div');
  const cm = CodeMirror(parent, { value: 'code comment' });
  const editor = tiptapAround(parent);
  const saved = editor.getJSON();
  await translateFrom(cm.getInputField(), () => cm.getValue());
  expect(sentText()).toEqual(['code comment']);
  expect(editor.getJSON()).toEqual(saved);
});

it('translates only a <textarea> in a CodeMirror 5 line widget', async () => {
  const cm = CodeMirror(mount(), { value: 'outer document' });
  const field = nativeField('textarea');
  cm.addLineWidget(0, field);
  await translateFrom(field, () => field.value);
  expect(sentText()).toEqual(['caption']);
  expect(cm.getValue()).toBe('outer document');
});
