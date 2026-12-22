/**
 * @module dom/rendered-text
 *
 * The text a selection and its neighboring paragraphs send to the engine: what
 * the page renders, minus our own translations. Reads the live DOM, since a
 * cloned fragment has no computed styles to tell hidden or block content by.
 */

import { DATA_OMNI } from '@/constants';
import { isInlineElement, isNonContent } from './filter';
import { DROP_FROM_GLOSS, NEWLINE_PRESERVING } from './policy';
import { isHidden, isVisuallyHidden } from './visibility';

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

/**
 * The selected text, with a line break wherever a block or `<br>` starts a new
 * line. Reading stops soon after `limit` characters: the caller rejects anything longer.
 */
export function selectionSourceText(sel: Selection, limit = Infinity): string {
  return readRanges(
    Array.from({ length: sel.rangeCount }, (_, i) => sel.getRangeAt(i)),
    limit,
    false
  );
}

/** The text of `el` on a single line, at most `max` characters; empty when it is not rendered. */
export function renderedLine(el: Element, max: number): string {
  if (isLeftOut(el)) return '';
  const range = el.ownerDocument.createRange();
  range.selectNodeContents(el);
  return readRanges([range], max, true).slice(0, max);
}

/** `singleLine` folds every whitespace run and line break into one space. */
function readRanges(ranges: Range[], limit: number, singleLine: boolean): string {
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
    if (singleLine || !parent || !NEWLINE_PRESERVING.has(getComputedStyle(parent).whiteSpace)) {
      part = part.replace(singleLine ? /\s+/g : /[ \t\r\n\f]+/g, ' ');
      if (!text || breaks || /\s$/.test(text)) part = part.replace(/^ /, '');
    }
    if (!part) return;
    if (text && breaks) text = text.replace(/[ \t\n]+$/, '') + (singleLine ? ' ' : '\n'.repeat(Math.min(breaks, 2)));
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

  for (const range of ranges) {
    startLine();
    read(range.commonAncestorContainer, range);
  }
  return text.trim();
}
