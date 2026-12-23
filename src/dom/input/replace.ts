/**
 * @module dom/input/replace
 *
 * Replace an editable's text with the translation. Routing:
 *
 *   1. Main-world editors (selector in ./protocol — editable BODIES and hidden
 *      conduits only, never container chrome) go through the injector bridge:
 *      the editor's own instance API applies the write, atomically guarded by
 *      `expectedBefore`. 'raced' aborts outright — the user kept typing.
 *      On 'miss', native-field conduits (Monaco's / CM5's hidden textareas)
 *      return false rather than fake success by writing an invisible textarea;
 *      contenteditable bodies degrade to the DOM chain below.
 *
 *   2. input/textarea → setNativeValue: call the prototype value setter (bypasses
 *      React's value tracker) + dispatch input/change so frameworks see it.
 *
 *   3. contenteditable → degradation chain: simulated paste first, then
 *      execCommand('insertText'), then Range replacement — each verified by
 *      read-back before the next runs. Synthetic paste leads because it has
 *      no default DOM mutation without editor acceptance, ensuring reliable read-back.
 *      execCommand follows for editors without paste model listeners.
 *
 * An identity write (the field already contains the target value) reports success
 * as a no-op without escalating to destructive DOM rewrites.
 */

import { hasFocus, readEditableText, type EditableKind } from './active-element';
import { snapshotDraft } from './draft-snapshot';
import { confirmModelMiss, injectViaMainWorld, isMainWorldEditor } from './injector-bridge';
import { CODE_EDITOR_SELECTOR, squashWhitespace, stripTriggerSpaces, type RichSnapshot } from './protocol';
import { typist } from './typist';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function matchesDom(el: Element, text: string, html?: string): boolean {
  return readEditableText(el) === text && (html === undefined || el.innerHTML === html);
}

// A plain-text read of a rich editor can omit content such as ProseMirror mentions.
export function needsDomCheck(el: Element, model?: string, rich?: RichSnapshot): boolean {
  return model === undefined || (!rich && !el.matches(CODE_EDITOR_SELECTOR));
}

/** Set a native field's value via the prototype setter, bypassing React's tracker. */
export function setNativeValue(el: HTMLInputElement | HTMLTextAreaElement, value: string): string {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  if (setter) setter.call(el, value);
  else el.value = value;
  // Read browser normalization before host listeners can restore a different draft.
  const committed = el.value;
  // `composed`: every native input/change is composed, and this module writes
  // into fields nested in shadow DOM (see ./active-element) — an uncomposed
  // event stops at the root and a framework listener delegated outside it never
  // learns the value changed.
  el.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  el.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  return committed;
}

function selectAllContent(el: HTMLElement): void {
  el.focus();
  const range = el.ownerDocument.createRange();
  range.selectNodeContents(el);
  const sel = el.ownerDocument.defaultView?.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(range);
}

/**
 * The field now reads as exactly the translation, or shows the translation with
 * the original gone — i.e. the strategy REPLACED rather than appended (or
 * failed). This read-back is what lets one chain cover many editors without
 * knowing which is which.
 */
function replaced(el: HTMLElement, value: string, before: string): boolean {
  // Whitespace-squashed containment: the editor re-blocks a multi-line paste
  // however it likes (each line its own <div>/<p>), and textContent then glues
  // those blocks — an exact includes() would false-miss a good write and send
  // the chain on to a MORE destructive strategy.
  const now = squashWhitespace(el.textContent ?? '');
  const wanted = squashWhitespace(value);
  const prior = squashWhitespace(before);
  if (wanted === '') return false; // nothing checkable — never claim success
  // Exact match first: the field holds the translation and NOTHING else, so
  // whether the translation happens to contain the original is irrelevant. The
  // containment test below cannot tell "the model echoed the source / kept a
  // proper noun / emitted source (translation)" apart from "the write appended after the
  // original", and reading a clean write as an append escalated the chain into
  // an editor that was already correct.
  if (now === wanted) return true;
  return now.includes(wanted) && (prior === '' || wanted === prior || !now.includes(prior));
}

/** Dispatch a synthetic paste carrying `value` as text/plain. */
function dispatchPaste(el: HTMLElement, value: string, own: (event: Event) => void): void {
  const dt = new DataTransfer();
  dt.setData('text/plain', value);
  const event = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true, composed: true });
  own(event);
  el.dispatchEvent(event);
}

/** What a user does next must not meet a draft we have selected whole. */
const EDITING_EVENTS = ['keydown', 'beforeinput', 'paste', 'cut', 'compositionstart', 'blur'] as const;

/** Keep the editor's throttled selection sync, but yield the selection before
 * a user's next editing event can replace the entire draft. */
async function preparePasteSelection(el: HTMLElement, signal?: AbortSignal, verifyFallback = false) {
  const selection = el.ownerDocument.defaultView?.getSelection();
  const original = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
  const backward =
    !!original && selection?.anchorNode === original.endContainer && selection.anchorOffset === original.endOffset;
  const snapshot = readEditableText(el);
  const html = el.innerHTML;
  let interrupted = false;
  let owned: Range | null = null;
  // Editors such as ProseMirror normalize a DIV-wide selection to its first
  // and last text nodes. Lift boundary points without crossing any content so
  // equivalent selections still belong to us; a moved caret/partial selection
  // must continue to abort the write.
  const boundary = (node: Node, offset: number): [Node, number] => {
    while (node !== el && el.contains(node) && node.parentNode) {
      const length = node.nodeType === Node.TEXT_NODE ? (node.textContent?.length ?? 0) : node.childNodes.length;
      if (offset !== 0 && offset !== length) break;
      const parent = node.parentNode;
      const index = Array.prototype.indexOf.call(parent.childNodes, node) as number;
      offset = index + (offset === 0 ? 0 : 1);
      node = parent;
    }
    return [node, offset];
  };
  const ownsSelection = () => {
    if (!owned || !selection?.rangeCount) return false;
    const current = selection.getRangeAt(0);
    const [start, startOffset] = boundary(current.startContainer, current.startOffset);
    const [end, endOffset] = boundary(current.endContainer, current.endOffset);
    const [ownedStart, ownedStartOffset] = boundary(owned.startContainer, owned.startOffset);
    const [ownedEnd, ownedEndOffset] = boundary(owned.endContainer, owned.endOffset);
    return start === ownedStart && startOffset === ownedStartOffset && end === ownedEnd && endOffset === ownedEndOffset;
  };
  const restore = () => {
    if (!ownsSelection() || !selection) return;
    selection.removeAllRanges();
    if (original && el.contains(original.commonAncestorContainer)) {
      selection.setBaseAndExtent(
        backward ? original.endContainer : original.startContainer,
        backward ? original.endOffset : original.startOffset,
        backward ? original.startContainer : original.endContainer,
        backward ? original.startOffset : original.endOffset
      );
    } else {
      const caret = el.ownerDocument.createRange();
      caret.selectNodeContents(el);
      caret.collapse(false);
      selection.addRange(caret);
    }
  };
  let ownPaste: Event | undefined;
  let dispatchingPaste = false;
  const interrupt = (event: Event) => {
    if (event === ownPaste) return;
    // Editors may announce their own paste insertion with synthetic beforeinput,
    // synchronously or after awaiting model work. Real browser editing events
    // remain guarded, as do synthetic typing events outside our paste dispatch.
    if (
      event.type === 'beforeinput' &&
      !event.isTrusted &&
      ownPaste &&
      (dispatchingPaste || (event instanceof InputEvent && event.inputType === 'insertFromPaste'))
    )
      return;
    interrupted = true;
    restore();
  };
  for (const event of EDITING_EVENTS) el.addEventListener(event, interrupt, true);
  signal?.addEventListener('abort', interrupt, { once: true });
  const dispose = () => {
    for (const event of EDITING_EVENTS) el.removeEventListener(event, interrupt, true);
    signal?.removeEventListener('abort', interrupt);
    restore();
  };
  let retained = false;
  try {
    selectAllContent(el);
    owned = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
    await sleep(120);
    if (verifyFallback && !(await confirmModelMiss(el))) return null;
    if (interrupted || signal?.aborted || !matchesDom(el, snapshot, html) || !hasFocus(el) || !ownsSelection()) {
      restore();
      return null;
    }
    retained = true;
    return {
      dispose,
      interrupted: () => interrupted,
      paste: (value: string) => {
        dispatchingPaste = true;
        try {
          dispatchPaste(el, value, (event) => {
            ownPaste = event;
          });
        } finally {
          dispatchingPaste = false;
        }
      },
    };
  } finally {
    if (!retained) dispose();
  }
}

export interface DomSnapshot {
  text: string;
  html: string;
}

interface ReplaceOptions {
  expectedBefore?: string;
  expectedDomBefore?: string;
  expectedHtmlBefore?: string;
  onModelCommit?: (text: string, rich?: RichSnapshot) => void;
  onDomCommit?: (text: string, html?: string, beforePaste?: DomSnapshot) => void;
  /** The write went into the DOM itself: `undo` restores the original markup, not only its text. */
  onDomEdit?: (undo: () => boolean) => void;
  domFallback?: boolean;
  expectedRich?: RichSnapshot;
  /** The draft changed under us, so it is unknown whether the original was kept. */
  onModelRace?: () => void;
  /** The text would replace embedded content, so nothing was written. */
  onRefused?: () => void;
  rich?: RichSnapshot;
  signal?: AbortSignal;
}

async function replaceContentEditable(el: HTMLElement, value: string, opts: ReplaceOptions): Promise<boolean> {
  const { signal } = opts;
  const before = el.textContent ?? '';
  const canWrite = () =>
    opts.expectedDomBefore === undefined || matchesDom(el, opts.expectedDomBefore, opts.expectedHtmlBefore);
  // A block paste can convert CRLF to LF. Remember the actual representation
  // once and require exact text and markup from then on.
  const exact = (text: string) => text === value || text === value.replace(/\r\n/g, '\n');
  const commit = (beforePaste?: DomSnapshot) => {
    const text = readEditableText(el);
    if (exact(text)) opts.onDomCommit?.(text, el.innerHTML, beforePaste);
    return true;
  };
  // Identity no-op: the field (minus trigger-space residue) already reads as
  // the translation — success, and nothing to write.
  if (before === value || stripTriggerSpaces(before) === value) return commit();

  // Before anything is written: a paste handler may already change the draft.
  const draft = snapshotDraft(el);

  // 1) Simulated paste — model-managed editors route it through their model,
  //    and a synthetic paste has NO default DOM mutation, so a passing
  //    read-back here is trustworthy (model and DOM moved together).
  try {
    // Slate-family editors sync selection on a throttled listener (~100ms).
    // The guard restores the user's caret synchronously if they resume editing.
    const guard = await preparePasteSelection(el, signal, opts.domFallback);
    if (!guard) return false;
    try {
      if (signal?.aborted || !canWrite()) return false;
      const beforeText = readEditableText(el);
      const beforeHtml = el.innerHTML;
      guard.paste(value);
      const pastedSnapshot = readEditableText(el);
      const pastedHtml = el.innerHTML;
      const landed = replaced(el, value, before);
      // A deferred paste can be followed by a separate edit before the timer
      // fires. Only the first exact landing can establish an Undo baseline.
      let first: DomSnapshot | undefined;
      let changed = false;
      const observer = landed
        ? null
        : new MutationObserver((records) => {
            if (first) {
              changed = true;
              return;
            }
            const text = readEditableText(el);
            if (!exact(text)) return;
            first = { text, html: el.innerHTML };
            // Separate block additions can form one paste. Replacing a block
            // already added in this batch obscures the first landing.
            const added = new Set<Node>();
            changed = records.some((record) => {
              if (record.target !== records[0].target) return true;
              for (const node of record.removedNodes) if (added.has(node)) return true;
              for (const node of record.addedNodes) added.add(node);
              return false;
            });
          });
      observer?.observe(el, { subtree: true, childList: true, characterData: true, attributes: true });
      // Async paste handlers may read Selection after their first await. Keep
      // our selection and editing guards alive until that work has settled.
      try {
        await sleep(15);
      } finally {
        observer?.disconnect();
      }
      if (signal?.aborted) return false;
      if (guard.interrupted()) return landed || !!first;
      if (!hasFocus(el)) return false;
      // Never retry a synchronous landing. A full rollback means rejection,
      // while any other subsequent edit belongs to the host and gets no Undo.
      const current = readEditableText(el);
      if (landed) {
        if (current === beforeText && el.innerHTML === beforeHtml) return false;
        if (current !== pastedSnapshot || el.innerHTML !== pastedHtml) return true;
        return commit({ text: beforeText, html: beforeHtml });
      }
      if (first) {
        if (!changed && matchesDom(el, first.text, first.html)) opts.onDomCommit?.(first.text, first.html);
        return true;
      }
      if (replaced(el, value, before)) return true;
      if (current !== pastedSnapshot || el.innerHTML !== pastedHtml) return false;
    } catch (error) {
      if (guard.interrupted() || signal?.aborted) return false;
      throw error;
    } finally {
      guard.dispose();
    }
  } catch {
    /* ClipboardEvent/DataTransfer unavailable — fall through */
  }

  // 2) execCommand insertText — the browser's own editing path, with the widest
  //    reach on plain/paste-less editors. Its default DOM mutation can fool the
  //    read-back on editors that ignore beforeinput — which is why it no longer
  //    leads the chain.
  // An editor we could not reach has a document of its own: its beforeinput
  // handler expects real typing, and Undo gives it text instead of nodes.
  const managed = isMainWorldEditor(el);
  const commitEdit = (edits: number) => {
    if (!managed && squashWhitespace(el.textContent ?? '') === squashWhitespace(value)) {
      // Browsers may add an empty line between blocks. The nodes come back either way.
      opts.onDomEdit?.(() => draft.restore(edits));
      opts.onDomCommit?.(readEditableText(el), el.innerHTML);
      return true;
    }
    return commit();
  };
  try {
    selectAllContent(el);
    if (!canWrite()) return false;
    const html = el.innerHTML;
    const outcome = typist(el, !managed)(value);
    if (outcome === 'typed' && replaced(el, value, before)) return commitEdit(1);
    if (outcome === 'cancelled') {
      // The host refused the text, or writes it itself, maybe on a later render.
      for (const event of EDITING_EVENTS) el.addEventListener(event, draft.caretBack, true);
      for (let i = 0; i < 6 && el.innerHTML === html; i++) await sleep(15);
      for (const event of EDITING_EVENTS) el.removeEventListener(event, draft.caretBack, true);
      if (el.innerHTML !== html) {
        await sleep(15);
        if (!signal?.aborted && replaced(el, value, before)) return commit();
        opts.onModelRace?.();
        return false;
      }
      if (signal?.aborted || !hasFocus(el)) return false;
      if (!managed) {
        draft.restore(0); // a paste handler may have changed it
        return false;
      }
    }
  } catch {
    /* execCommand unsupported here — fall through */
  }

  // 3) Range replacement (last resort) + input event so listeners react.
  selectAllContent(el);
  if (!canWrite()) return false;
  const sel = el.ownerDocument.defaultView?.getSelection();
  const range = sel?.rangeCount ? sel.getRangeAt(0) : null;
  if (range) {
    range.deleteContents();
    range.insertNode(el.ownerDocument.createTextNode(value));
    sel?.removeAllRanges();
  } else {
    el.textContent = value;
  }
  el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertText', data: value }));
  return replaced(el, value, before) && commitEdit(0);
}

/**
 * Replace `el`'s text with `value`. Returns true on success.
 *
 * `expectedBefore` (trigger-space-stripped snapshot from the same read that
 * sourced the translation) guards the native write and the main-world atomic
 * update. DOM fallback writes also recheck text and focus across their awaits.
 * `signal` invalidates pending fallback work when the feature stops. Undo uses the committed
 * translation as its baseline.
 *
 * `rich` is undo's snapshot of the document as the EDITOR serialized it, so a
 * restore puts the bold/links/lists back instead of the flattened text. Only
 * the main-world route can honour it — the DOM chain below simulates typing and
 * has no way to say "this run of characters was bold", so it restores plain
 * text (which is what the whole undo did before). Writing the markup into the
 * host DOM ourselves is exactly the model≠DOM desync this chain exists to
 * avoid: the editors reaching it are the ones whose instance we could NOT find.
 */
export async function replaceEditableText(
  el: Element,
  kind: EditableKind,
  value: string,
  opts: ReplaceOptions = {}
): Promise<boolean> {
  if (opts.signal?.aborted) return false;
  // Undo may have a different DOM representation from the model (virtualized editors).
  const { expectedDomBefore } = opts;
  const undo = expectedDomBefore !== undefined;
  if (
    undo &&
    needsDomCheck(el, opts.expectedBefore, opts.expectedRich) &&
    !matchesDom(el, expectedDomBefore, opts.expectedHtmlBefore)
  )
    return false;
  const current = expectedDomBefore ?? readEditableText(el);
  const mainWorld = isMainWorldEditor(el);
  // Undo must verify the same kind of state that the translation committed.
  if (undo && opts.domFallback) {
    if (!mainWorld || kind !== 'contenteditable' || opts.expectedBefore !== undefined) return false;
    return replaceContentEditable(el as HTMLElement, value, opts);
  }
  if (undo && mainWorld !== (opts.expectedBefore !== undefined)) return false;
  if (mainWorld) {
    const outcome = await injectViaMainWorld(el, value, {
      ...(opts.expectedBefore !== undefined ? { expectedBefore: opts.expectedBefore } : {}),
      ...(opts.rich ? { rich: opts.rich } : {}),
      ...(opts.expectedRich ? { expectedRich: opts.expectedRich } : {}),
      ...(undo ? { undo } : {}),
      onModelCommit: opts.onModelCommit,
    });
    if (outcome === 'applied') return true;
    if (outcome === 'raced') {
      opts.onModelRace?.();
      return false; // never clobber, never fall back
    }
    if (outcome === 'refused') {
      opts.onRefused?.();
      return false;
    }
    // 'miss': a native field matching the main-world list is a hidden conduit
    // (Monaco/CM5) — writing IT would change nothing visible while reporting
    // success. Only the original adapter can verify a rich document.
    if (undo || opts.expectedRich || kind !== 'contenteditable') return false;
    if (opts.signal?.aborted || !hasFocus(el) || !matchesDom(el, current, opts.expectedHtmlBefore)) return false;
  } else if (
    !undo &&
    opts.expectedBefore !== undefined &&
    current !== opts.expectedBefore &&
    stripTriggerSpaces(current) !== opts.expectedBefore
  )
    return false;
  if (kind === 'input' || kind === 'textarea') {
    const field = el as HTMLInputElement | HTMLTextAreaElement;
    const committed = field.value === value ? value : setNativeValue(field, value);
    opts.onDomCommit?.(committed);
    return true;
  }
  return replaceContentEditable(el as HTMLElement, value, opts);
}
