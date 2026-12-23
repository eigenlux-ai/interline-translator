/**
 * @module dom/input/draft-snapshot
 *
 * Remember a plain contenteditable draft before writing to it, and put back
 * exactly that: the same nodes, caret and scroll position.
 */

import { KEPT_SELECTOR } from './protocol';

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

/** What a user does next must not meet a draft we have selected or edited. */
export const EDITING_EVENTS = ['keydown', 'beforeinput', 'paste', 'cut', 'compositionstart', 'blur'] as const;

/**
 * A host that cancels an edit refuses the text, or writes it itself, maybe on a
 * later render. Resolves to whether `el` came to differ from `html`; a host that
 * takes longer than this wait goes unnoticed.
 */
export async function hostWrites(el: HTMLElement, html: string, onEditing: (event: Event) => void): Promise<boolean> {
  const sleep = () => new Promise((resolve) => setTimeout(resolve, 15));
  for (const type of EDITING_EVENTS) el.addEventListener(type, onEditing, true);
  for (let i = 0; i < 6 && el.innerHTML === html; i++) await sleep();
  const wrote = el.innerHTML !== html;
  if (wrote) await sleep(); // the host may write in several steps
  for (const type of EDITING_EVENTS) el.removeEventListener(type, onEditing, true);
  return wrote;
}

export interface DraftSnapshot {
  /** Take back up to `edits` steps of the browser's history, then whatever still differs. */
  restore: (edits: number) => boolean;
  /** Put the nodes back without taking the focus or the caret. */
  putBack: () => void;
  caretBack: () => void;
  /** Undo the scrolling that editing commands do to show the caret. */
  holdStill: () => void;
}

export function snapshotDraft(el: HTMLElement): DraftSnapshot {
  const selection = () => el.ownerDocument.defaultView!.getSelection()!;
  const html = el.innerHTML;
  const reset = remember(el);
  const putBack = () => {
    if (el.innerHTML === html) return;
    reset();
    el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'historyUndo' }));
  };
  const { anchorNode, anchorOffset, focusNode, focusOffset } = selection();
  const scrolled: [Element, number, number][] = [];
  for (let up: Element | null = el; up; up = up.parentElement) scrolled.push([up, up.scrollLeft, up.scrollTop]);

  const holdStill = () => {
    for (const [node, left, top] of scrolled) {
      if (node.scrollLeft !== left) node.scrollLeft = left;
      if (node.scrollTop !== top) node.scrollTop = top;
    }
  };
  const caretBack = () => {
    if (!anchorNode?.isConnected || !focusNode?.isConnected) return;
    try {
      selection().setBaseAndExtent(anchorNode, anchorOffset, focusNode, focusOffset);
    } catch {
      /* the host normalised its text nodes: keep the caret where it is */
    }
  };
  const restore = (edits: number) => {
    el.focus({ preventScroll: true });
    // The browser's own steps first, so that its history stays usable.
    for (let i = 0; i < edits && el.innerHTML !== html; i++) if (!el.ownerDocument.execCommand('undo')) break;
    putBack();
    caretBack();
    holdStill();
    return el.innerHTML === html;
  };
  return { restore, putBack, caretBack, holdStill };
}
