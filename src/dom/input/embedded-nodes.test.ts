import { Editor, Mark, Node, type JSONContent } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Quill from 'quill';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startResponder } from '@/entrypoints/editor-injector.content/responder';
import { m } from '@/paraglide/messages.js';
import { InputTranslator } from './index';
import { applyToEditor, readEditor } from './main-world/apply';
import { closeInjectorPort, receiveInjectorPortOffer, resetInjectorPortForTests } from './port-handshake';
import { holdsEmbeddedContent, INJECT_ATTR } from './protocol';

/** Uppercases everything but the placeholders, as an engine that obeys the prompt would. */
const upper = (text: string) => text.replace(/[^{}]+(?![^{]*\}\})/g, (run) => run.toUpperCase());
const translate = vi.hoisted(() => vi.fn(async (request: { text: string }) => request.text));
vi.mock('@/services/stream/client', () => ({ translateInput: translate }));
vi.mock('@/services/stream', () => ({ INPUT_TRANSLATION_TIMEOUT_MS: 5000 }));

const cleanups: Array<() => void> = [];

beforeEach(() => {
  translate.mockReset().mockImplementation(async ({ text }) => upper(text));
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
const hint = () => document.querySelector('aie-omt-input-hint')?.shadowRoot;
const sentText = () => translate.mock.calls.map(([request]) => request.text);

function press(el: Element, key: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, composed: true, ...init });
  Object.defineProperty(event, 'isTrusted', { value: true });
  if (key === 'z') Object.defineProperties(event, { keyCode: { value: 90 }, which: { value: 90 } });
  el.dispatchEvent(event);
}

/** Triple-space in `el`, then wait for Undo or a failure notice. */
async function run(el: HTMLElement) {
  el.focus();
  for (let i = 0; i < 3; i++) press(el, ' ');
  await vi.waitFor(() => expect(hint()?.querySelector('.undo, .fail')).toBeTruthy());
  expect(el.hasAttribute(INJECT_ATTR)).toBe(false);
}

const failure = () => hint()?.querySelector('.fail')?.textContent;

const leaf = (name: string, inline = false, view = false) =>
  Node.create({
    name,
    group: inline ? 'inline' : 'block',
    inline,
    atom: true,
    addAttributes: () => ({ id: { default: null } }),
    parseHTML: () => [{ tag: `x-${name}` }],
    renderHTML: () => [`x-${name}`],
    ...(view
      ? {
          addNodeView: () => () => {
            const dom = document.createElement(`x-${name}`);
            dom.append(document.createElement('input'));
            return { dom, stopEvent: () => true, ignoreMutation: () => true };
          },
        }
      : {}),
  });
const callout = Node.create({
  name: 'callout',
  group: 'block',
  content: 'paragraph+',
  addAttributes: () => ({ tone: { default: 'info' } }),
  parseHTML: () => [{ tag: 'aside' }],
  renderHTML: () => ['aside', 0],
});
const link = Mark.create({
  name: 'link',
  addAttributes: () => ({ href: { default: null } }),
  parseHTML: () => [{ tag: 'a' }],
  renderHTML: () => ['a', 0],
});

const text = (value: string, ...marks: JSONContent[]): JSONContent => ({
  type: 'text',
  text: value,
  ...(marks.length ? { marks: marks as never } : {}),
});
const p = (...content: JSONContent[]): JSONContent => ({ type: 'paragraph', content });
const mention = (id: string): JSONContent => ({ type: 'mention', attrs: { id } });

function tiptap(...content: JSONContent[]): Editor {
  const editor = new Editor({
    element: mount(),
    extensions: [StarterKit, leaf('image'), leaf('widget', false, true), leaf('mention', true, true), callout, link],
    content: { type: 'doc', content },
  });
  cleanups.push(() => editor.destroy());
  return editor;
}

describe('TipTap', () => {
  const bold = { type: 'bold' };
  const rich = [
    { type: 'heading', attrs: { level: 2 }, content: [text('title')] },
    p(text('ask '), mention('ann'), text(' and '), mention('bob'), text(' today', bold)),
    { type: 'image', attrs: { id: 'one' } },
    { type: 'codeBlock', attrs: { language: 'js' }, content: [text('let a = 1;')] },
    { type: 'widget', attrs: { id: 'w' } },
    { type: 'callout', attrs: { tone: 'warn' }, content: [p(text('careful'), { type: 'hardBreak' }, text('now'))] },
    { type: 'horizontalRule' },
    p(mention('cy')),
    { type: 'bulletList', content: [{ type: 'listItem', content: [p(text('item'))] }] },
  ];
  const views = (editor: Editor) => [...editor.view.dom.querySelectorAll('x-image, x-widget, x-mention')];

  it('translates around embedded nodes in one request and keeps their views', async () => {
    const editor = tiptap(...rich);
    const nodes = views(editor);
    nodes[0].querySelector('input')!.value = 'unsaved';
    await run(editor.view.dom);
    expect(sentText()).toEqual(['title\nask {{0}} and {{1}} today\ncareful\nnow\nitem']);
    const expected = JSON.parse(JSON.stringify(tiptapJson(rich)), (key, value) =>
      key === 'text' && value !== 'let a = 1;' ? value.toUpperCase() : value
    );
    expect(editor.getJSON()).toEqual(expected);
    expect(views(editor)).toEqual(nodes);
    expect(views(editor).every((node, i) => node === nodes[i])).toBe(true);
    expect(nodes[0].querySelector('input')!.value).toBe('unsaved');
  });

  const tiptapJson = (content: JSONContent[]) => tiptap(...content).getJSON();

  it.each(['button', 'host shortcut'])('restores the exact document and views with one Undo (%s)', async (way) => {
    const editor = tiptap(...rich);
    editor.commands.insertContentAt(1, 'typed ');
    const saved = editor.getJSON();
    const nodes = views(editor);
    await run(editor.view.dom);
    expect(editor.getJSON()).not.toEqual(saved);
    if (way === 'button') hint()!.querySelector('button')!.click();
    else press(editor.view.dom, 'z', { code: 'KeyZ', ctrlKey: true });
    await vi.waitFor(() => expect(editor.getJSON()).toEqual(saved));
    expect(views(editor).every((node, i) => node === nodes[i])).toBe(true);
  });

  it.each([
    ['loses a placeholder', 'ASK {{0}} AND\nEND'],
    ['duplicates a placeholder', 'ASK {{0}} AND {{1}} {{1}}\nEND'],
    ['swaps placeholders', 'ASK {{1}} AND {{0}}\nEND'],
    ['moves a placeholder to another line', 'ASK {{0}} AND\n{{1}} END'],
    ['breaks a placeholder', 'ASK {{0}} AND {{1}\nEND'],
    ['merges lines', 'ASK {{0}} AND {{1}} END'],
    ['splits a line', 'ASK {{0}}\nAND {{1}}\nEND'],
  ])('writes nothing and says so when the reply %s', async (_name, reply) => {
    const editor = tiptap(p(text('ask '), mention('a'), text(' and '), mention('b')), p(text('end')));
    const saved = editor.state.doc;
    translate.mockResolvedValueOnce(reply);
    await run(editor.view.dom);
    expect(failure()).toBe(m.input_failed());
    expect(editor.state.doc).toBe(saved);
  });

  it.each([
    ['its text itself looks like a placeholder', [p(text('use {{0}} here'), mention('a'))]],
    ['only code is left', [{ type: 'codeBlock', content: [text('let a = 1;')] }]],
  ])('sends nothing and says so when %s', async (_name, content) => {
    const editor = tiptap(...content);
    const saved = editor.state.doc;
    await run(editor.view.dom);
    expect(failure()).toBe(m.input_failed());
    expect(editor.state.doc).toBe(saved);
    expect(translate).not.toHaveBeenCalled();
  });

  it('keeps marks that cover a whole run, and accepts blank lines between lines', async () => {
    const href = { type: 'link', attrs: { href: 'https://example.com' } };
    const editor = tiptap(p(text('docs', href), mention('a'), text('bold', bold), text(' plain')), p(text('end')));
    translate.mockResolvedValueOnce('DOCS{{0}}BOLD PLAIN\n\nEND\n');
    await run(editor.view.dom);
    const line = editor.getJSON().content![0].content!;
    expect(line[0]).toMatchObject({ text: 'DOCS', marks: [href] });
    expect(line[2]).toEqual({ type: 'text', text: 'BOLD PLAIN' });
  });

  it('writes documents without embedded nodes as before', async () => {
    const editor = tiptap(
      { type: 'heading', attrs: { level: 1 }, content: [text('one {{0}}')] },
      p(text('two', bold), { type: 'hardBreak' }, text('three'))
    );
    translate.mockResolvedValueOnce('A\nB');
    await run(editor.view.dom);
    expect(sentText()).toEqual(['one {{0}}\ntwo\nthree']);
    expect(editor.getHTML()).toBe('<p>A</p><p>B</p>');
  });
});

describe('Quill', () => {
  function quill(ops: object[]) {
    vi.stubGlobal('Quill', Quill);
    const q = new Quill(mount(), { formats: undefined });
    q.setContents(ops as never);
    q.history.clear();
    return q;
  }
  const image = { insert: { image: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' } };
  const ops = [
    { insert: 'see ' },
    image,
    { insert: ' here', attributes: { bold: true } },
    { insert: '\n' },
    { insert: { video: 'https://example.com/v' } },
    { insert: 'let a = 1;' },
    { insert: '\n', attributes: { 'code-block': 'plain' } },
    { insert: 'done' },
    { insert: '\n', attributes: { list: 'checked' } },
  ];

  it.each(['button', 'host shortcut'])('translates around embeds and restores them (%s)', async (way) => {
    const q = quill(ops);
    const saved = q.getContents().ops;
    const nodes = [...q.root.querySelectorAll('img, iframe')];
    expect(nodes).toHaveLength(2);
    await run(q.root);
    expect(sentText()).toEqual(['see {{0}} here\ndone']);
    expect(q.getContents().ops).toEqual(
      saved.map((op) =>
        typeof op.insert === 'string' && op.insert !== 'let a = 1;' ? { ...op, insert: op.insert.toUpperCase() } : op
      )
    );
    const kept = () => [...q.root.querySelectorAll('img, iframe')].every((node, i) => node === nodes[i]);
    expect(kept()).toBe(true);
    if (way === 'button') hint()!.querySelector('button')!.click();
    else {
      q.setSelection(1, 0, 'silent');
      press(q.root, 'z', { code: 'KeyZ', ctrlKey: true });
    }
    await vi.waitFor(() => expect(q.getContents().ops).toEqual(saved));
    expect(kept()).toBe(true);
  });

  it('writes nothing when the reply duplicates a placeholder', async () => {
    const q = quill(ops);
    const saved = q.getContents().ops;
    translate.mockResolvedValueOnce('SEE {{0}} {{0}}\nDONE');
    await run(q.root);
    expect(failure()).toBe(m.input_failed());
    expect(q.getContents().ops).toEqual(saved);
  });
});

describe('editors that cannot keep embedded content', () => {
  const editable = (className: string, html: string) => {
    const el = mount();
    el.className = className;
    el.contentEditable = 'true';
    el.innerHTML = html;
    return el;
  };

  it.each([
    ['plain contenteditable', '', '<p>hi <img src="a.png"></p>'],
    ['plain contenteditable', '', '<p>hi <span contenteditable="false">@ann</span></p>'],
    ['ProseMirror without a reachable view', 'ProseMirror', '<p>hi</p><hr>'],
  ])('refuses %s without a request', async (_name, className, html) => {
    const el = editable(className, html);
    await run(el);
    expect(failure()).toBe(m.input_failed());
    expect(translate).not.toHaveBeenCalled();
    expect(el.innerHTML).toBe(html);
  });

  it('refuses CKEditor 5 before the request and again before the write', async () => {
    const el = editable('ck-content', '<p>hi</p>');
    const setData = vi.fn();
    Object.assign(el, { ckeditorInstance: { getData: () => el.innerHTML, setData } });
    el.append(document.createElement('hr'));
    await run(el);
    expect(failure()).toBe(m.input_failed());
    expect(translate).not.toHaveBeenCalled();
    expect(setData).not.toHaveBeenCalled();
  });

  it.each([
    ['void', '<span data-slate-void="true" contenteditable="false">@ann</span>', true],
    ['image', '<div contenteditable="false"><img></div>', true],
    ['list marker', '<span contenteditable="false">1.</span>', false],
  ])('tells Slate content from its decorations: %s', (_name, html, holds) => {
    const el = editable('', `<div data-slate-node="element">${html}hi</div>`);
    el.setAttribute('data-slate-editor', 'true');
    expect(holdsEmbeddedContent(el)).toBe(holds);
  });

  it.each([
    ['cursor helpers of ProseMirror', 'ProseMirror', '<p>hi<img class="ProseMirror-separator" alt=""></p>'],
    [
      'list markers of an unreachable Quill',
      'ql-editor',
      '<ol><li data-list="bullet"><span class="ql-ui" contenteditable="false"></span>hi</li></ol>',
    ],
  ])('ignores the %s', async (_name, className, html) => {
    const el = editable(className, html);
    el.addEventListener('paste', () => (el.innerHTML = '<p>HI</p>'));
    await run(el);
    expect(failure()).toBeUndefined();
    expect(sentText()).toEqual(['hi']);
  });

  it('refuses a Lexical document whose mentions are token text', async () => {
    const el = editable('', '<p><span>@ann</span> hi</p>');
    el.setAttribute('data-lexical-editor', 'true');
    let mode = 'token';
    const setEditorState = vi.fn();
    const state = () => ({
      root: { children: [{ type: 'paragraph', children: [{ type: 'text', mode, text: '@ann hi' }] }] },
    });
    Object.assign(el, {
      __lexicalEditor: {
        getEditorState: () => ({ toJSON: state, read: (fn: () => unknown) => fn() }),
        parseEditorState: vi.fn(),
        setEditorState,
        update: vi.fn(),
      },
    });
    expect(readEditor(el)).toBe('refused');
    expect(await applyToEditor(el, 'HI')).toMatchObject({ status: 'refused' });
    expect(setEditorState).not.toHaveBeenCalled();
    mode = 'normal';
    expect(readEditor(el)).not.toBe('refused');
  });
});
