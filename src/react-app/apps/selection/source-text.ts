/**
 * @module react-app/apps/selection/source-text
 *
 * The text a selection sends to the engine: what the page renders, with a line
 * break wherever a block or `<br>` starts a new line. Reads the live DOM, since
 * a cloned fragment has no computed styles to tell hidden or block content by.
 */

import { DATA_OMNI } from '@/constants';
import { isInlineElement, isNonContent } from '@/dom/filter';
import { DROP_FROM_GLOSS, NEWLINE_PRESERVING } from '@/dom/policy';
import { isHidden, isVisuallyHidden } from '@/dom/visibility';

/** Formulas and chart labels are readable text here, though page translation never rebuilds them. */
const READABLE = new Set(['SVG', 'MATH']);

/** Descendants whose text the reader does not see, plus our own injected translations. */
function isLeftOut(el: Element): boolean {
  const tag = el.tagName.toUpperCase();
  return (
    el.hasAttribute(DATA_OMNI.translated) ||
    isNonContent(el) ||
    (DROP_FROM_GLOSS.has(tag) && !READABLE.has(tag)) ||
    (el.parentElement?.matches('details:not([open])') === true && tag !== 'SUMMARY') ||
    isVisuallyHidden(el) ||
    isHidden(el)
  );
}

/** Reading stops soon after `limit` characters: the caller rejects anything longer. */
export function selectionSourceText(sel: Selection, limit = Infinity): string {
  let text = '';
  /** Line breaks owed before the next text, so leading and trailing ones are never written. */
  let breaks = 0;
  const startLine = () => {
    breaks = Math.max(breaks, 1);
  };

  const readText = (node: Text, range: Range) => {
    const start = node === range.startContainer ? range.startOffset : 0;
    const end = node === range.endContainer ? range.endOffset : node.data.length;
    let part = node.data.slice(start, end);
    const parent = node.parentElement;
    if (!parent || !NEWLINE_PRESERVING.has(getComputedStyle(parent).whiteSpace)) {
      part = part.replace(/[ \t\r\n\f]+/g, ' ');
      if (!text || breaks || /\s$/.test(text)) part = part.replace(/^ /, '');
    }
    if (!part) return;
    if (text && breaks) text = text.replace(/[ \t\n]+$/, '') + '\n'.repeat(Math.min(breaks, 2));
    breaks = 0;
    text += part;
  };

  const read = (node: Node, range: Range) => {
    if (node.nodeType === Node.TEXT_NODE) return readText(node as Text, range);
    for (const child of node.childNodes) {
      if (text.length > limit) return;
      if (!range.intersectsNode(child)) continue;
      if (child.nodeType !== Node.ELEMENT_NODE) {
        if (child.nodeType === Node.TEXT_NODE) readText(child as Text, range);
        continue;
      }
      const el = child as Element;
      if (el.tagName === 'BR') {
        breaks++;
        continue;
      }
      if (isLeftOut(el)) continue;
      const block = !isInlineElement(el);
      if (block) startLine();
      read(el, range);
      if (block) startLine();
    }
  };

  for (let i = 0; i < sel.rangeCount; i++) {
    const range = sel.getRangeAt(i);
    startLine();
    read(range.commonAncestorContainer, range);
  }
  return text.trim();
}
