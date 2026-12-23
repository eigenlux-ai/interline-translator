/**
 * @module dom/input/around-dom
 *
 * Translate a plain contenteditable around the images, chips, code and tables
 * it holds. The document is the DOM itself, so each changed piece of text is
 * selected and typed over: the host sees its usual beforeinput/input events and
 * no other node is touched. Every piece is an undo step of the browser; our own
 * Undo takes all of them back at once.
 */

import { aroundNodes, type Survey } from './main-world/embedded';
import { KEPT_SELECTOR, squashWhitespace } from './protocol';

/** Part of a text node. */
interface Piece {
  node: Text;
  from: number;
  to: number;
}

interface DomRun {
  text: string;
  pieces: Piece[];
  /** The kept elements around this run on its line. */
  after?: Node;
  before?: Node;
}

/** As rendered, and as an engine returns it: one ordinary space. */
const collapse = (text: string) => text.replace(/[ \t\r\n\u00a0]+/g, ' ');
const textOf = ({ node, from, to }: Piece) => collapse(node.data.slice(from, to)).trim();

/** The rendered lines of `el`, and every element that has to survive. */
function survey(el: HTMLElement): { lines: DomRun[][]; kept: Element[] } {
  const styleOf = (node: Element) => el.ownerDocument.defaultView!.getComputedStyle(node);
  const lines: DomRun[][] = [];
  const kept: Element[] = [];
  let line: DomRun[] = [{ text: '', pieces: [] }];
  const endLine = () => {
    for (const run of line) run.text = collapse(run.text);
    line[0].text = line[0].text.trimStart();
    line[line.length - 1].text = line[line.length - 1].text.trimEnd();
    lines.push(line);
    line = [{ text: '', pieces: [] }];
  };
  const addText = (node: Text, from: number, to: number) => {
    if (from === to) return;
    const run = line[line.length - 1];
    run.text += node.data.slice(from, to);
    run.pieces.push({ node, from, to });
  };
  const walk = (parent: Element) => {
    const keepsBreaks = /^(?:pre|break-spaces)/.test(styleOf(parent).whiteSpace);
    for (const child of parent.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        const node = child as Text;
        let from = 0;
        for (let at; keepsBreaks && (at = node.data.indexOf('\n', from)) >= 0; from = at + 1) {
          addText(node, from, at);
          endLine();
        }
        addText(node, from, node.length);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        const element = child as Element;
        const { display } = styleOf(element);
        const inline = /^(?:inline|contents|ruby)/.test(display);
        if (element.matches(KEPT_SELECTOR)) {
          kept.push(element);
          if (display === 'none') continue;
          if (inline) {
            line[line.length - 1].before = element;
            line.push({ text: '', pieces: [], after: element });
          } else endLine();
        } else if (element.localName === 'br') endLine();
        else if (display !== 'none') {
          if (!inline) endLine();
          walk(element);
          if (!inline) endLine();
        }
      }
    }
  };
  walk(el);
  endLine();
  return { lines, kept };
}

type Type = (text: string) => void;

/**
 * Type over the selection, through the browser's own editing path. Firefox
 * announces an extension's `execCommand` with beforeinput; other browsers send
 * none, so the host is asked here until a native event shows up. That first
 * native event is a duplicate, and stops before it reaches the host.
 */
function typist(el: HTMLElement): Type {
  const doc = el.ownerDocument;
  const win = doc.defaultView!;
  let native = false;
  return (text) => {
    const asked = !native;
    if (asked) {
      const inputType = text ? 'insertText' : 'deleteContentBackward';
      const init = { bubbles: true, cancelable: true, composed: true, inputType, data: text || null };
      if (!win.getSelection()!.focusNode!.dispatchEvent(new InputEvent('beforeinput', init)))
        throw new Error('edit rejected');
    }
    let announced: Event | undefined;
    const onBeforeInput = (event: Event) => {
      if (!event.isTrusted) return;
      native = true;
      announced = event;
      if (asked) event.stopImmediatePropagation();
    };
    win.addEventListener('beforeinput', onBeforeInput, true);
    try {
      if (!doc.execCommand(text ? 'insertText' : 'delete', false, text) || announced?.defaultPrevented)
        throw new Error('edit rejected');
    } finally {
      win.removeEventListener('beforeinput', onBeforeInput, true);
    }
  };
}

/** Replace the text of `pieces`, which are in document order between two kept elements, with `text`. */
function place(el: HTMLElement, type: Type, pieces: Piece[], text: string, after?: Node, before?: Node): void {
  const selection = el.ownerDocument.defaultView!.getSelection()!;
  const filled = pieces.filter(textOf);
  if (!filled.length) {
    if (!text.trim()) return;
    // Type next to the kept element, outside a link or format that wraps only it.
    let beside = (after ?? before)!;
    const edge = after ? 'nextSibling' : 'previousSibling';
    while (
      !beside[edge] &&
      beside.parentElement !== el &&
      beside.parentElement!.matches('a, b, i, u, em, strong, font, span')
    )
      beside = beside.parentElement!;
    const caret = el.ownerDocument.createRange();
    if (after) caret.setStartAfter(beside);
    else caret.setStartBefore(beside);
    selection.removeAllRanges();
    selection.addRange(caret);
    type(text);
    return;
  }

  // A link whose text comes back unchanged, such as an address, stays as it is.
  for (const [i, piece] of pieces.entries()) {
    const label = textOf(piece);
    const link = label && piece.node.parentElement!.closest('a[href]');
    if (!link || !el.contains(link) || collapse(link.textContent ?? '').trim() !== label) continue;
    const at = text.indexOf(label);
    if (at < 0 || text.indexOf(label, at + 1) >= 0) continue;
    place(el, type, pieces.slice(i + 1), text.slice(at + label.length), link, before);
    place(el, type, pieces.slice(0, i), text.slice(0, at), after, link);
    return;
  }

  // The least formatted piece takes the text, so a link or bold word does not spread over it.
  const depth = ({ node }: Piece) => {
    let levels = 0;
    for (let up = node.parentElement; up && up !== el; up = up.parentElement) levels++;
    return levels;
  };
  const target = filled.reduce((best, piece) => (depth(piece) < depth(best) ? piece : best));
  const select = (node: Text, from: number, to: number) => {
    if (!el.contains(node) || to > node.length) throw new Error('text moved');
    selection.setBaseAndExtent(node, from, node, to);
  };
  let { from, to } = target;
  let typed = text;
  const old = target.node.data.slice(from, to);
  // Spaces both sides share stay: typing from inside the node also keeps its format.
  if (/^\s/.test(old) && /^\s/.test(typed)) {
    from += old.search(/\S/);
    typed = typed.trimStart();
  }
  if (/\s$/.test(old) && /\s$/.test(typed)) {
    to = target.from + old.trimEnd().length;
    typed = typed.trimEnd();
  }
  if (!typed || (from > 0 && target.node.data[from - 1] !== '\n')) select(target.node, from, to);
  else {
    // Firefox drops a line break or space beside a text node that is emptied, even to retype it.
    const first = String.fromCodePoint(target.node.data.codePointAt(from)!).length;
    select(target.node, from + first, to);
    type(typed);
    typed = '';
    select(target.node, from, from + first);
  }
  type(typed);
  for (const { node, from: start, to: end } of pieces.toReversed()) {
    if (node === target.node) continue;
    select(node, start, end);
    type('');
  }
}

/** Remember the nodes of `el`; the returned function puts exactly those back without moving any that stayed. */
function remember(el: HTMLElement): () => void {
  const texts: [CharacterData, string][] = [];
  const parents: [Element, Node[]][] = [];
  const walk = (parent: Element) => {
    const children = [...parent.childNodes];
    parents.push([parent, children]);
    for (const child of children) {
      if (child.nodeType === Node.TEXT_NODE) texts.push([child as Text, (child as Text).data]);
      else if (child.nodeType === Node.ELEMENT_NODE && !(child as Element).matches(KEPT_SELECTOR))
        walk(child as Element);
    }
  };
  walk(el);
  return () => {
    for (const [parent, children] of parents) {
      const own = new Set(children);
      for (const child of [...parent.childNodes]) if (!own.has(child)) child.remove();
      for (let i = children.length - 1; i >= 0; i--) {
        const next = children[i + 1] ?? null;
        if (children[i].parentNode !== parent || children[i].nextSibling !== next)
          parent.insertBefore(children[i], next);
      }
    }
    for (const [node, data] of texts) if (node.data !== data) node.data = data;
  };
}

/** The translated run holding the caret, among the lines of `el` that have text. */
function caretRun(el: HTMLElement, lines: DomRun[][], focus: Node, offset: number): [number, number] | null {
  let node = focus;
  let at = offset;
  // Browsers may report a caret behind a text node as a position in its parent.
  while (node.nodeType === Node.ELEMENT_NODE && el.contains(node) && node.hasChildNodes()) {
    const child: Node = node.childNodes[Math.max(at - 1, 0)];
    at = at > 0 ? (child.nodeValue ?? child.childNodes).length : 0;
    node = child;
  }
  for (const [i, line] of lines.entries()) {
    const j = line.findIndex(({ pieces }) => pieces.some((p) => p.node === node && at >= p.from && at <= p.to));
    if (j >= 0) return line[j].text.trim() ? [i, j] : null;
  }
  return null;
}

/** Place the caret where typing continues `run`. */
function caretAfter(el: HTMLElement, { pieces, after, before }: DomRun): void {
  const caret = el.ownerDocument.createRange();
  const last = pieces.filter(textOf).pop();
  if (last) {
    const text = last.node.data.slice(last.from, last.to);
    // Spaces before an element are part of the text; at the end of a line they are not shown.
    caret.setStart(last.node, last.from + (before ? text : text.trimEnd()).length);
  } else if (after) caret.setStartAfter(after);
  else if (before) caret.setStartBefore(before);
  else return;
  const selection = el.ownerDocument.defaultView!.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(caret);
}

export interface AroundDom {
  /** The text to translate, with a placeholder for each kept inline element. */
  read: () => string;
  refuses: (reply?: string) => boolean;
  /**
   * Write the reply. Null when the draft is back to, or still at, its original;
   * otherwise `undo`, unless the host edited the draft as well.
   */
  write: (reply: string) => Promise<{ undo?: () => boolean } | null>;
}

export function aroundDom(el: HTMLElement): AroundDom {
  let edits = 0;
  const selection = () => el.ownerDocument.defaultView!.getSelection()!;
  const filled = () => survey(el).lines.filter((runs) => runs.some((run) => run.text.trim()));
  const take = (): Survey<DomRun> => ({
    lines: survey(el).lines,
    fill: (runs) => {
      const type = typist(el);
      for (const { pieces, replacement, after, before } of runs.toReversed()) {
        if (!pieces.some(textOf) && !replacement.trim()) continue;
        edits += pieces.length + 2;
        place(el, type, pieces, replacement, after, before);
      }
    },
  });
  const handle = aroundNodes(take, { readRich: () => '', writeRich: () => {} });

  const write: AroundDom['write'] = async (reply) => {
    const html = el.innerHTML;
    const { kept } = survey(el);
    const lines = (text: string) => text.split('\n').map(squashWhitespace).join('\n');
    const expected = lines(handle.normalize!(reply));
    const putBack = remember(el);
    const { anchorNode, anchorOffset, focusNode, focusOffset } = selection();
    const scrolled: [Element, number, number][] = [];
    for (let up: Element | null = el; up; up = up.parentElement) scrolled.push([up, up.scrollLeft, up.scrollTop]);
    const holdStill = () => {
      for (const [node, left, top] of scrolled) {
        if (node.scrollLeft !== left) node.scrollLeft = left;
        if (node.scrollTop !== top) node.scrollTop = top;
      }
    };
    const original = filled();
    const typedIn = focusNode && caretRun(el, original, focusNode, focusOffset);
    edits = 0;

    const caretBack = () => {
      if (!anchorNode?.isConnected || !focusNode?.isConnected) return;
      try {
        selection().setBaseAndExtent(anchorNode, anchorOffset, focusNode, focusOffset);
      } catch {
        /* the host normalised its text nodes: keep the caret where it is */
      }
    };

    const undo = () => {
      el.focus({ preventScroll: true });
      // The browser's own steps first, so that its history stays usable.
      for (let i = 0; i < edits && el.innerHTML !== html; i++) if (!el.ownerDocument.execCommand('undo')) break;
      if (el.innerHTML !== html) {
        putBack();
        el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'historyUndo' }));
      }
      caretBack();
      holdStill();
      return el.innerHTML === html;
    };

    let landed = false;
    try {
      handle.write(reply);
      const now = survey(el).kept;
      landed =
        lines(handle.read()) === expected && now.length === kept.length && now.every((node, i) => node === kept[i]);
    } catch {
      /* the host rejected an edit */
    }
    if (landed) {
      const run = typedIn && filled()[typedIn[0]][typedIn[1]];
      if (run && run.text !== original[typedIn[0]][typedIn[1]].text) caretAfter(el, run);
      else caretBack(); // on a blank line or in text that came back unchanged
      holdStill();
    } else if (el.innerHTML !== html) undo();
    const settled = el.innerHTML;
    // Hosts may answer an edit on their next render.
    await new Promise((resolve) => setTimeout(resolve, 15));
    // A reply equal to the draft needs no edit, and is no failure.
    if (el.innerHTML === html && !(landed && !edits)) return null;
    return landed && el.innerHTML === settled ? { undo } : {};
  };
  return { read: handle.read, refuses: handle.refuses!, write };
}
