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
    expect(failure()).toBe(m.input_not_kept());
    expect(editor.state.doc).toBe(saved);
  });

  it.each([
    ['its text itself looks like a placeholder', [p(text('use {{0}} here'), mention('a'))]],
    ['only code is left', [{ type: 'codeBlock', content: [text('let a = 1;')] }]],
  ])('sends nothing and says so when %s', async (_name, content) => {
    const editor = tiptap(...content);
    const saved = editor.state.doc;
    await run(editor.view.dom);
    expect(failure()).toBe(m.input_not_kept());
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

  describe('with text only', () => {
    const content = [
      { type: 'heading', attrs: { level: 1 }, content: [text('one {{0}}')] },
      p(text('two', bold), { type: 'hardBreak' }, text('three')),
    ];

    it.each([
      ['the same lines', 'A\nB\nC', '<h1>A</h1><p><strong>B</strong><br>C</p>'],
      ['fewer lines', 'A\nB', '<p>A</p><p>B</p>'],
      ['more lines', 'A\nB\n\nC\nD', '<p>A</p><p>B</p><p></p><p>C</p><p>D</p>'],
    ])('takes a reply with %s, and restores the draft with Undo', async (_name, reply, after) => {
      const editor = tiptap(...content);
      const saved = editor.getJSON();
      translate.mockResolvedValueOnce(reply);
      await run(editor.view.dom);
      expect(sentText()).toEqual(['one {{0}}\ntwo\nthree']);
      expect(editor.getHTML()).toBe(after);
      hint()!.querySelector('button')!.click();
      await vi.waitFor(() => expect(editor.getJSON()).toEqual(saved));
    });

    it('offers Undo when the typed spaces come back in the first paragraph', async () => {
      const editor = tiptap(p(text('one  ')), p(text('two')));
      const saved = editor.getJSON();
      await run(editor.view.dom);
      expect(editor.getText({ blockSeparator: '\n' })).toBe('ONE  \nTWO');
      hint()!.querySelector('button')!.click();
      await vi.waitFor(() => expect(editor.getJSON()).toEqual(saved));
    });
  });
});

describe('requests', () => {
  const plain = () => {
    const el = mount();
    el.contentEditable = 'true';
    el.innerHTML = '<p>hi</p><hr><p>there</p>';
    return el;
  };
  const image = { type: 'image', attrs: { id: 'one' } };
  it.each([
    ['TipTap with an image', () => tiptap(p(text('one')), image, p(text('two'))).view.dom, true],
    ['contenteditable with a divider', plain, true],
    ['TipTap with text only', () => tiptap(p(text('{{0}} one')), p(text('two'))).view.dom, undefined],
  ])('asks for an exact layout when embedded nodes have to stay in place: %s', async (_name, create, exact) => {
    await run(create());
    expect(translate).toHaveBeenCalledOnce();
    expect((translate.mock.calls[0][0] as { exactLayout?: boolean }).exactLayout).toBe(exact);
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

  const TEXT = [
    { insert: 'title' },
    { insert: '\n', attributes: { header: 2 } },
    { insert: 'bold', attributes: { bold: true } },
    { insert: ' text\n\nend\n' },
  ];

  it.each([
    [2, 5],
    [8, 15],
    [19, 21],
  ])('leaves the caret behind the translated line (from %i)', async (from, to) => {
    const q = quill(TEXT);
    q.setSelection(from, 0, 'silent');
    translate.mockResolvedValueOnce('TITLE\nBOLD TEXT\n\nEND!');
    await run(q.root);
    expect(q.getText()).toBe('TITLE\nBOLD TEXT\n\nEND!\n');
    expect(q.getSelection()).toEqual({ index: to, length: 0 });
    expect(q.getFormat(0, 5)).toEqual({ header: 2 });
  });

  it.each([
    ['fewer lines', 'TITLE\nTEXT END'],
    ['as many lines, counting blank ones', 'TITLE\nBOLD\nTEXT\nEND'],
  ])('takes a reply with %s, and restores the formats with Undo', async (_name, reply) => {
    const q = quill(TEXT);
    const saved = q.getContents().ops;
    translate.mockResolvedValueOnce(reply);
    await run(q.root);
    expect(q.getText()).toBe(`${reply}\n`);
    expect(q.getSelection()).toEqual({ index: reply.length, length: 0 });
    hint()!.querySelector('button')!.click();
    await vi.waitFor(() => expect(q.getContents().ops).toEqual(saved));
  });

  it('writes nothing when the reply duplicates a placeholder', async () => {
    const q = quill(ops);
    const saved = q.getContents().ops;
    translate.mockResolvedValueOnce('SEE {{0}} {{0}}\nDONE');
    await run(q.root);
    expect(failure()).toBe(m.input_not_kept());
    expect(q.getContents().ops).toEqual(saved);
  });
});

describe('plain contenteditable', () => {
  /** Browser editing commands: they edit the selection and send input, but no beforeinput. Undo is left to us. */
  const execCommand = vi.fn((command: string, _ui?: boolean, value = '') => {
    if (command === 'undo') return false;
    const range = getSelection()!.getRangeAt(0);
    const { startContainer: node, startOffset: at, endOffset } = range;
    let typed = node;
    if (node instanceof Text) node.replaceData(at, endOffset - at, value);
    else range.insertNode((typed = document.createTextNode(value)));
    getSelection()!.collapse(typed, typed === node ? at + value.length : value.length);
    document.activeElement!.dispatchEvent(new InputEvent('input', { bubbles: true, data: value }));
    return true;
  });
  beforeEach(() => {
    execCommand.mockClear();
    // happy-dom leaves the display of inline elements and table cells empty.
    const styleOf = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => {
      const style = styleOf(el);
      if (!style.display)
        Object.defineProperty(style, 'display', { value: el.matches('td') ? 'table-cell' : 'inline' });
      return style;
    });
    Object.defineProperty(document, 'execCommand', { configurable: true, value: execCommand });
    return () => Reflect.deleteProperty(document, 'execCommand');
  });

  const MAIL =
    '<div>hi <img src="a.png"> there</div><div><br></div>' +
    '<div>see <span contenteditable="false">report.pdf</span></div>' +
    '<table><tbody><tr><td><a href="https://example.com"><img src="logo.png"></a></td>' +
    '<td>Mail <a href="mailto:a@b.c">A@B.C</a> or <b>call</b><br>Sales</td></tr></tbody></table>' +
    '<blockquote><div>old message</div></blockquote>';
  const compose = (html = MAIL) => {
    const el = mount();
    el.contentEditable = 'true';
    el.innerHTML = html;
    return el;
  };
  const kept = (el: Element) => [...el.querySelectorAll('img, span, table, td, a, blockquote')];

  it.each(['button', 'shortcut'])('translates a mail around its embedded content and restores it (%s)', async (way) => {
    const el = compose();
    const nodes = kept(el);
    const events: string[] = [];
    for (const type of ['beforeinput', 'input']) el.addEventListener(type, () => events.push(type));
    await run(el);
    expect(sentText()).toEqual(['hi {{0}} there\nsee {{1}}\nMail A@B.C or call\nSales\nold message']);
    expect(el.textContent!.replace(/\s+/g, ' ')).toBe('HI THERESEE report.pdfMAIL A@B.C OR CALLSALESOLD MESSAGE');
    expect(el.querySelectorAll('br')).toHaveLength(2);
    expect(kept(el).every((node, i) => node === nodes[i])).toBe(true);
    expect(events.filter((type) => type === 'beforeinput')).toHaveLength(events.length / 2);
    if (way === 'button') hint()!.querySelector('button')!.click();
    else press(el, 'z', { code: 'KeyZ', ctrlKey: true });
    await vi.waitFor(() => expect(el.innerHTML).toBe(MAIL));
    expect(kept(el).every((node, i) => node === nodes[i])).toBe(true);
  });

  it.each([1, 3])('restores the draft when the host cancels edit %i', async (edit) => {
    const el = compose();
    let asked = 0;
    el.addEventListener('beforeinput', (event) => {
      if (++asked === edit) event.preventDefault();
    });
    const nodes = kept(el);
    await run(el);
    expect(failure()).toBe(m.input_failed());
    expect(asked).toBe(edit);
    expect(el.innerHTML).toBe(MAIL);
    expect(kept(el).every((node, i) => node === nodes[i])).toBe(true);
  });

  it.each([0, 1, 3])('asks the host once per edit when the browser asks too, cancelled at %i', async (cancelled) => {
    // Firefox announces execCommand from an extension, and honours a cancel.
    const edit = execCommand.getMockImplementation()!;
    execCommand.mockImplementation((command, ui, value) => {
      const event = new InputEvent('beforeinput', { bubbles: true, cancelable: true, data: value });
      Object.defineProperty(event, 'isTrusted', { value: true });
      if (command !== 'undo' && !document.activeElement!.dispatchEvent(event)) return false;
      return edit(command, ui, value);
    });
    cleanups.push(() => execCommand.mockImplementation(edit));
    const el = compose();
    const events: string[] = [];
    el.addEventListener('beforeinput', (event) => {
      events.push('beforeinput');
      if (events.filter((type) => type === 'beforeinput').length === cancelled) event.preventDefault();
    });
    el.addEventListener('input', () => events.push('input'));
    await run(el);
    if (cancelled) {
      expect(failure()).toBe(m.input_failed());
      expect(events.filter((type) => type === 'beforeinput')).toHaveLength(cancelled);
      expect(el.innerHTML).toBe(MAIL);
    } else {
      expect(events.length).toBeGreaterThan(4);
      expect(events.every((type, i) => type === (i % 2 ? 'input' : 'beforeinput'))).toBe(true);
    }
  });

  describe('when the host cancels an edit and may insert the text itself', () => {
    /** Cancel edit `at`, then insert its text at the caret after `delay` ms, if given. */
    const takeOver = (el: HTMLElement, at: number, delay?: number) => {
      const asked = vi.fn();
      const inserted = vi.fn();
      el.addEventListener('beforeinput', (event) => {
        asked();
        if (asked.mock.calls.length !== at) return;
        event.preventDefault();
        const insert = () => {
          const range = getSelection()!.getRangeAt(0);
          range.deleteContents();
          range.insertNode(document.createTextNode(event.data ?? ''));
          range.collapse();
          inserted();
        };
        if (delay) setTimeout(insert, delay);
        else if (delay === 0) insert();
      });
      return { asked, inserted };
    };
    const settle = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    it.each([
      [1, 0],
      [1, 30],
      [3, 0],
      [3, 30],
    ])('keeps the draft and its nodes (edit %i, after %i ms)', async (at, delay) => {
      const el = compose();
      const nodes = kept(el);
      const { asked, inserted } = takeOver(el, at, delay);
      await run(el);
      await settle(60);
      expect(inserted).toHaveBeenCalledOnce();
      expect(asked).toHaveBeenCalledTimes(at);
      expect(failure()).toBe(m.input_failed());
      expect(el.innerHTML).toBe(MAIL);
      expect(kept(el).every((node, i) => node === nodes[i])).toBe(true);
    });

    it.each([0, 30])('does not claim the draft was kept when the host writes again (%i ms)', async (delay) => {
      const el = compose();
      takeOver(el, 1, delay);
      el.addEventListener('input', () => setTimeout(() => el.append('again'), delay), { once: true });
      await run(el);
      expect(el.textContent).toContain('again');
      expect(failure()).toBe(m.input_restore_failed());
    });

    it('hands the original draft to a user who types meanwhile, and keeps what they type', async () => {
      const el = compose();
      const node = el.firstChild!.firstChild!;
      const { asked } = takeOver(el, 3);
      el.focus();
      getSelection()!.collapse(node, 2);
      for (let i = 0; i < 3; i++) press(el, ' ');
      await vi.waitFor(() => expect(asked).toHaveBeenCalledTimes(3), { interval: 1 });
      expect(el.innerHTML).not.toBe(MAIL);
      press(el, 'x');
      expect(el.innerHTML).toBe(MAIL);
      expect([getSelection()!.focusNode, getSelection()!.focusOffset]).toEqual([node, 2]);
      (node as Text).insertData(2, 'x');
      await vi.waitFor(() => expect(failure()).toBe(m.input_restore_failed()));
      expect(el.innerHTML).toBe(MAIL.replace('hi', 'hix'));
    });

    it('keeps what a user types right after the host inserted its text', async () => {
      const el = compose();
      const node = el.firstChild!.firstChild as Text;
      const { inserted } = takeOver(el, 1, 5);
      el.focus();
      getSelection()!.collapse(node, 2);
      for (let i = 0; i < 3; i++) press(el, ' ');
      await vi.waitFor(() => expect(inserted).toHaveBeenCalled(), { interval: 1 });
      await settle(12);
      press(el, 'x');
      node.insertData(2, 'x');
      await vi.waitFor(() => expect(failure()).toBe(m.input_restore_failed()));
      expect(el.innerHTML).toBe(MAIL.replace('hi', 'hix'));
    });

    it('does not take the focus back from another field', async () => {
      const el = compose();
      const other = document.body.appendChild(document.createElement('input'));
      const { asked } = takeOver(el, 3);
      el.focus();
      for (let i = 0; i < 3; i++) press(el, ' ');
      await vi.waitFor(() => expect(asked).toHaveBeenCalledTimes(3), { interval: 1 });
      other.focus();
      await vi.waitFor(() => expect(el.innerHTML).toBe(MAIL));
      expect(document.activeElement).toBe(other);
    });
  });

  it('neither sends nor changes text that is not visible', async () => {
    const el = compose('<div>one <span style="visibility: hidden">note</span>two <img src="1"></div>');
    await run(el);
    expect(sentText()).toEqual(['one two {{0}}']);
    expect(el.querySelector('span')!.textContent).toBe('note');
    expect(el.textContent!.replace(/\s+/g, ' ').trim()).toMatch(/^ONE TWO ?note$/);
  });

  it('puts the draft back when an edit takes unseen text with it, as in Chrome', async () => {
    const html = '<div>one<span style="visibility: hidden">note</span> <img src="1"> two</div>';
    const el = compose(html);
    el.addEventListener('input', () => el.querySelector('span')?.remove(), { once: true });
    await run(el);
    expect(failure()).toBe(m.input_failed());
    expect(el.innerHTML).toBe(html);
  });

  it('claims no Undo when the host edits the draft in response', async () => {
    const el = compose();
    el.addEventListener('input', () => setTimeout(() => (el.firstElementChild!.className = 'dirty')), { once: true });
    el.focus();
    for (let i = 0; i < 3; i++) press(el, ' ');
    await vi.waitFor(() => expect(el.querySelector('.dirty')).toBeTruthy());
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(hint()?.querySelector('.undo, .fail') ?? null).toBeNull();
    expect(el.textContent).toContain('OLD MESSAGE');
  });

  // `|` marks the caret, before and after the translation.
  it.each([
    ['the end', '<div>one two|</div><img src="1">', 'ONE TWO', '<div>ONE TWO|</div><img src="1">'],
    ['the middle', '<div>one| two</div><img src="1">', 'ONE TWO', '<div>ONE TWO|</div><img src="1">'],
    [
      'another line',
      '<div>one</div><div>two|</div><img src="1"><div>end</div>',
      'ONE\nTWO\nEND',
      '<div>ONE</div><div>TWO|</div><img src="1"><div>END</div>',
    ],
    ['before an image', '<p>one |<img src="1"> two</p>', 'ONE {{0}} TWO', '<p>ONE |<img src="1"> TWO</p>'],
    [
      'before a kept link',
      '<p>o|ne <a href="https://a.b">A.B</a><img src="1"></p>',
      'ONE A.B{{0}}',
      '<p>ONE <a href="https://a.b">A.B|</a><img src="1"></p>',
    ],
    ['a removed piece', '<p>one <b>two|</b></p><img src="1">', 'ONE TWO', '<p>ONE TWO|<b></b></p><img src="1">'],
    ['a run left empty', '<p><img src="1"> one|</p>', 'ONE {{0}}', '<p>ONE <img src="1">|</p>'],
    ['a blank line', '<div>one</div><div> |</div><img src="1">', 'ONE', '<div>ONE</div><div> |</div><img src="1">'],
  ])('leaves the caret where typing goes on: %s', async (_name, html, reply, after) => {
    const el = compose(html);
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (!walker.currentNode.nodeValue?.includes('|')) walker.nextNode();
    const node = walker.currentNode as Text;
    const at = node.data.indexOf('|');
    node.deleteData(at, 1);
    el.focus();
    getSelection()!.collapse(node, at);
    translate.mockResolvedValueOnce(reply);
    await run(el);
    getSelection()!.getRangeAt(0).cloneRange().insertNode(document.createTextNode('|'));
    expect(el.innerHTML).toBe(after);
  });

  it('puts the caret back with Undo', async () => {
    const el = compose('<div>one two</div><img src="1">');
    const node = el.firstChild!.firstChild!;
    el.focus();
    getSelection()!.collapse(node, 3);
    await run(el);
    hint()!.querySelector('button')!.click();
    await vi.waitFor(() => expect(el.textContent).toBe('one two'));
    expect([getSelection()!.focusNode, getSelection()!.focusOffset]).toEqual([node, 3]);
  });

  describe('with text only', () => {
    const TEXT = '<p>one <b>two</b></p><p>three</p>';
    /** The whole draft is typed over, and loses its own blocks and formats. */
    const flatten = (el: Element) => {
      const edit = execCommand.getMockImplementation()!;
      execCommand.mockImplementation((command, _ui, value = '') => {
        if (command === 'undo') return false;
        el.innerHTML = value.replace(/.+\n?/g, (line: string) => `<div>${line.trim()}</div>`);
        return true;
      });
      cleanups.push(() => execCommand.mockImplementation(edit));
    };

    it('offers Undo when the browser breaks lines differently, as Chrome does between paragraphs', async () => {
      const el = compose(TEXT);
      const edit = execCommand.getMockImplementation()!;
      execCommand.mockImplementation((command) => {
        if (command === 'undo') return false;
        el.innerHTML = '<p>ONE</p><p>TWO</p><p>THREE</p>';
        return true;
      });
      cleanups.push(() => execCommand.mockImplementation(edit));
      await run(el);
      hint()!.querySelector('button')!.click();
      await vi.waitFor(() => expect(el.innerHTML).toBe(TEXT));
    });

    it('restores a draft that a paste handler emptied first', async () => {
      // Firefox hides the clipboard data of an extension from the page.
      const el = compose(TEXT);
      flatten(el);
      el.addEventListener('paste', () => (el.innerHTML = '<p></p>'), { once: true });
      await run(el);
      hint()!.querySelector('button')!.click();
      await vi.waitFor(() => expect(el.innerHTML).toBe(TEXT));
    });

    it.each(['button', 'shortcut'])('restores the original markup and nodes with Undo (%s)', async (way) => {
      const el = compose(TEXT);
      const nodes = [...el.querySelectorAll('*')];
      flatten(el);
      await run(el);
      expect(el.querySelector('p')).toBeNull();
      if (way === 'button') hint()!.querySelector('button')!.click();
      else press(el, 'z', { code: 'KeyZ', ctrlKey: true });
      await vi.waitFor(() => expect(el.innerHTML).toBe(TEXT));
      expect([...el.querySelectorAll('*')].every((node, i) => node === nodes[i])).toBe(true);
    });

    it('leaves the draft alone when the host cancels beforeinput', async () => {
      const el = compose(TEXT);
      flatten(el);
      el.addEventListener('paste', () => (el.innerHTML = '<p></p>'));
      el.addEventListener('beforeinput', (event) => event.preventDefault());
      await run(el);
      expect(failure()).toBe(m.input_failed());
      expect(el.innerHTML).toBe(TEXT);
      expect(execCommand).not.toHaveBeenCalled();
    });

    it('gives the caret back to a user who types while a cancelled edit may still land', async () => {
      const el = compose('<p>one</p>');
      const node = el.querySelector('p')!.firstChild!;
      const asked = new Promise<void>((resolve) =>
        el.addEventListener('beforeinput', (event) => {
          event.preventDefault();
          resolve();
        })
      );
      el.focus();
      getSelection()!.collapse(node, 2);
      for (let i = 0; i < 3; i++) press(el, ' ');
      await asked;
      expect(getSelection()!.isCollapsed).toBe(false);
      press(el, 'x');
      expect(getSelection()!.isCollapsed).toBe(true);
      expect([getSelection()!.focusNode, getSelection()!.focusOffset]).toEqual([node, 2]);
      await vi.waitFor(() => expect(failure()).toBe(m.input_failed()));
    });

    it.each([0, 40])(
      'accepts a host that cancels beforeinput and applies the text itself after %i ms',
      async (delay) => {
        const el = compose('<p>one</p>');
        flatten(el);
        el.addEventListener('beforeinput', (event) => {
          event.preventDefault();
          const apply = () => (el.innerHTML = `<p>${event.data}</p>`);
          if (delay) setTimeout(apply, delay);
          else apply();
        });
        await run(el);
        expect(failure()).toBeUndefined();
        expect(el.innerHTML).toBe('<p>ONE</p>');
        expect(execCommand).not.toHaveBeenCalled();
      }
    );

    it('still writes to an editor it cannot reach that cancels beforeinput for good', async () => {
      const el = compose('<p>one</p>');
      el.className = 'ProseMirror';
      const edit = execCommand.getMockImplementation()!;
      execCommand.mockImplementation(() => false);
      cleanups.push(() => execCommand.mockImplementation(edit));
      const asked = vi.fn();
      el.addEventListener('beforeinput', asked);
      await run(el);
      expect(el.textContent).toBe('ONE');
      expect(asked).not.toHaveBeenCalled();
    });
  });

  it('writes nothing when the reply swaps two images', async () => {
    const html = '<p>a <img src="1"> b <img src="2"></p>';
    const el = compose(html);
    translate.mockResolvedValueOnce('B {{1}} A {{0}}');
    await run(el);
    expect(failure()).toBe(m.input_not_kept());
    expect(el.innerHTML).toBe(html);
    expect(execCommand).not.toHaveBeenCalled();
  });

  it('takes an unchanged reply as success', async () => {
    const el = compose();
    translate.mockImplementationOnce(async ({ text }) => text);
    await run(el);
    expect(failure()).toBeUndefined();
    expect(el.innerHTML).toBe(MAIL);
  });

  it('writes text on the side of an image that had none', async () => {
    const el = compose('<p><b><img src="1"></b> done</p>');
    translate.mockResolvedValueOnce('fertig {{0}}');
    await run(el);
    expect(el.innerHTML).toBe('<p>fertig <b><img src="1"></b></p>');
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
    ['plain contenteditable with only code', '', '<pre>let a = 1;</pre>'],
    ['ProseMirror without a reachable view', 'ProseMirror', '<p>hi</p><hr>'],
  ])('refuses %s without a request', async (_name, className, html) => {
    const el = editable(className, html);
    await run(el);
    expect(failure()).toBe(m.input_not_kept());
    expect(translate).not.toHaveBeenCalled();
    expect(el.innerHTML).toBe(html);
  });

  it('refuses CKEditor 5 before the request and again before the write', async () => {
    const el = editable('ck-content', '<p>hi</p>');
    const setData = vi.fn();
    Object.assign(el, { ckeditorInstance: { getData: () => el.innerHTML, setData } });
    el.append(document.createElement('hr'));
    await run(el);
    expect(failure()).toBe(m.input_not_kept());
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
