/**
 * @module dom/selection-context
 *
 * Neighboring-paragraph extraction for selection translation. A lone selection has
 * no self-context — the sentence before and after are what disambiguate
 * pronouns, ellipses and terminology — so we climb from the selection to its
 * containing block and take the visible text of the adjacent block siblings.
 *
 * The containing block is found by a fixed block-tag list, not `display`. The
 * neighbor text follows the same rules as the selection itself (./rendered-text):
 * computed styles keep hidden content out, and our own translations are skipped
 * so a translated page doesn't feed them back as "context".
 */

import { renderedLine } from './rendered-text';

/** Tags treated as the selection's containing "paragraph". */
const BLOCK_TAGS = new Set([
  'P',
  'LI',
  'DD',
  'DT',
  'BLOCKQUOTE',
  'PRE',
  'TD',
  'TH',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'ARTICLE',
  'SECTION',
  'DIV',
]);

/** Per-neighbor text cap — context, not content; keep the prompt lean. */
const NEIGHBOR_MAX_CHARS = 240;

const DRAFT_SELECTOR = '[contenteditable]:not([contenteditable="false"])';

/** A selection longer than this carries enough of its own context already. */
const SELECTION_SELF_SUFFICIENT_CHARS = 1000;

/** The nearest block-ish ancestor of a node (null when only body/html qualify). */
function containingBlock(node: Node | null): Element | null {
  let el: Element | null = node instanceof Element ? node : (node?.parentElement ?? null);
  while (el && el !== el.ownerDocument.body) {
    if (BLOCK_TAGS.has(el.tagName)) return el;
    el = el.parentElement;
  }
  return null;
}

/**
 * The paragraphs immediately before and after the selection (either may be
 * absent), capped per entry. Empty array when the selection is long enough to
 * be its own context, or when no containing block is found.
 */
export function selectionNeighbors(selection: Selection): string[] {
  if (selection.rangeCount === 0) return [];
  if (selection.toString().length > SELECTION_SELF_SUFFICIENT_CHARS) return [];
  const block = containingBlock(selection.getRangeAt(0).commonAncestorContainer);
  if (!block) return [];
  const out: string[] = [];
  for (const sibling of [block.previousElementSibling, block.nextElementSibling]) {
    // A draft beside the selected text is nobody's context.
    if (!sibling || sibling.matches(DRAFT_SELECTOR) || sibling.querySelector(DRAFT_SELECTOR)) continue;
    const text = renderedLine(sibling, NEIGHBOR_MAX_CHARS);
    if (text) out.push(text);
  }
  return out;
}
