/**
 * DOM changes owned by one translation. Keep the actual nodes: neither a
 * document query nor a source-subtree query reaches every detached row,
 * clipped sibling or moved segment. Never keep a detached source alive past
 * retirement.
 */
import { DATA_OMNI } from '@/constants';
import { EDITOR_SELECTOR } from '../policy';
import type { TranslationUnit } from '../traversal';
import type { InjectMode, NewlineRun } from './wrapper';

interface SplitRun {
  head: Text;
  parent: Element;
  before: ChildNode | null;
  span: Range;
  prefix: string;
  tails: { node: Text; original: string }[];
}

/** A framework can assign .data even for a one-word correction. Treat
 * this as a possible edit if the unchanged prefix and suffix account for
 * at least half the shorter text (including pure insertions/deletions).
 * This is a veto on discarding prose, never evidence of a full write. */
function resemblesEdit(previous: string, current: string): boolean {
  const normalize = (s: string) => s.replace(/\s+/g, ' ').trim();
  const a = normalize(previous);
  const b = normalize(current);
  // Reflow alone never replaces the post. Check it before treating a
  // multi-paragraph write as a full post that may repeat its first line.
  if (a === b) return true;
  if (current.trim().includes('\n')) return false;
  const limit = Math.min(a.length, b.length);
  let start = 0;
  let end = 0;
  while (start < limit && a[start] === b[start]) start++;
  while (start + end < limit && a.at(-1 - end) === b.at(-1 - end)) end++;
  return (start + end) * 2 >= limit;
}

/**
 * After our glosses leave, an untouched split is a contiguous sequence of
 * Text nodes. A framework writing a whole new post to its original Text
 * leaves that sequence intact. A highlighter, linkifier or another editor
 * can break it up, wrap fragments or move them elsewhere. In that case we
 * no longer own the boundaries and must leave the host's text alone.
 */
function restoreRun(source: Element, { head, parent, before, span, prefix, tails }: SplitRun): void {
  if (head.parentElement !== parent || !source.contains(parent) || parent.closest(EDITOR_SELECTOR)) return;
  let previous = head;
  for (const { node } of tails) {
    if (previous.nextSibling !== node) return;
    previous = node;
  }

  // A live Range follows edits. Replacing all character data collapses it
  // at offset zero, whereas replaceData/insertData on a fragment leaves a
  // span. A detached or moved node can relocate the Range outside the Text.
  // Require positive evidence of a full write before dropping any suffix.
  const replaced =
    span.endContainer === head &&
    span.endOffset === 0 &&
    head.previousSibling === before &&
    tails.every(({ node, original }) => node.data === original) &&
    !resemblesEdit(prefix, head.data);
  if (!replaced) head.appendData(tails.map(({ node }) => node.data).join(''));
  for (const { node } of tails) node.remove();
}

export class UnitLayout {
  primary?: HTMLElement;
  segments: HTMLElement[] = [];
  private splits: SplitRun[] = [];

  constructor(
    readonly unit: TranslationUnit,
    readonly mode: InjectMode
  ) {}

  ownsGloss(node: Element): boolean {
    return node === this.primary || this.segments.some((seg) => seg === node);
  }

  /** Split right-to-left to keep every source offset valid, then record
   * the resulting pieces in document order, grouped by original Text. */
  split(runs: NewlineRun[]): Text[] {
    const anchors: Text[] = [];
    const groups = new Map<Text, SplitRun['tails']>();
    for (const { node: head, start } of [...runs].reverse()) {
      // A separator at an existing boundary already has an insertion anchor.
      if (start === 0) {
        anchors.push(head);
        continue;
      }
      const node = head.splitText(start);
      anchors.push(node);
      const tails = groups.get(head) ?? [];
      groups.set(head, tails);
      tails.push({ node, original: node.data });
    }
    this.splits = [...groups].map(([head, tails]) => {
      const span = head.ownerDocument.createRange();
      span.selectNodeContents(head);
      return {
        head,
        parent: head.parentElement!,
        before: head.previousSibling,
        span,
        prefix: head.data,
        tails: tails.reverse(),
      };
    });
    if (this.splits.length) this.unit.element.setAttribute(DATA_OMNI.split, '');
    return anchors.reverse();
  }

  /** Used both when rebuilding a cached layout and when retiring it. */
  reset(): void {
    for (const seg of this.segments) seg.remove();
    this.segments = [];
    if (!this.splits.length) return;
    for (const group of this.splits) restoreRun(this.unit.element, group);
    this.splits = [];
    this.unit.element.removeAttribute(DATA_OMNI.split);
  }

  remove(): void {
    this.primary?.remove();
    this.primary = undefined;
    this.reset();
  }
}

/** Also applies to sources waiting for intersection or language detection. */
export function unmarkSource(el: Element): void {
  el.removeAttribute(DATA_OMNI.walked);
  el.removeAttribute(DATA_OMNI.walkId);
  el.removeAttribute(DATA_OMNI.clipped);
  el.removeAttribute(DATA_OMNI.split);
}
