/**
 * DOM changes owned by one translation. Keep the actual nodes: neither a
 * document query nor a source-subtree query reaches every detached row,
 * clipped sibling or moved segment. Never keep a detached source alive past
 * retirement.
 */
import { DATA_OMNI } from '@/constants';
import { EDITOR_SELECTOR } from '../policy';
import type { TranslationUnit } from '../traversal';
import { NL_RUN_SOURCE, type InjectMode, type NewlineRun } from './wrapper';

interface SplitRun {
  head: Text;
  parent: Element;
  before: ChildNode | null;
  prefix: string;
  tails: { node: Text; original: string }[];
}

/**
 * After our glosses leave, an untouched split is a contiguous sequence of
 * Text nodes. A framework writing a whole new post to its original Text
 * leaves that sequence intact. A highlighter, linkifier or another editor
 * can break it up, wrap fragments or move them elsewhere. In that case we
 * no longer own the boundaries and must leave the host's text alone.
 */
function restoreRun(source: Element, { head, parent, before, prefix, tails }: SplitRun): void {
  if (head.parentElement !== parent || !source.contains(parent) || parent.closest(EDITOR_SELECTOR)) return;
  let previous = head;
  for (const { node } of tails) {
    if (previous.nextSibling !== node) return;
    previous = node;
  }

  // An append to paragraph one still needs the remaining paragraphs. Only
  // treat a direct replacement as a whole-run write if ALL continuations
  // are unchanged. Never discard a host edit to a later paragraph.
  const breaks = (s: string) => s.match(new RegExp(NL_RUN_SOURCE, 'g'))?.length ?? 0;
  const replaced =
    head.previousSibling === before &&
    head.data !== prefix &&
    (!head.data.startsWith(prefix) || breaks(head.data) !== breaks(prefix)) &&
    tails.every(({ node, original }) => node.data === original);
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
    this.splits = [...groups].map(([head, tails]) => ({
      head,
      parent: head.parentElement!,
      before: head.previousSibling,
      prefix: head.data,
      tails: tails.reverse(),
    }));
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
