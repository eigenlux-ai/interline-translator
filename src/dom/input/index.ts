/**
 * @module dom/input
 *
 * Input-box translation controller. Watches keydown (capture phase), fires on
 * the N-space trigger, translates the focused field's text, and replaces it in
 * place — with the guards the deep-dive + probe demanded:
 *   - IME composition (isComposing / keyCode 229) is never interrupted (CJK);
 *   - auto-repeat (key.repeat) ignored;
 *   - shadow-piercing active element (Gemini/Discord);
 *   - password, verification-code, card and non-textual inputs skipped (security);
 *   - async race re-check: if the user kept typing while we waited, abort;
 *   - site blacklist for editors known to fight synthetic edits.
 */

import type { LangCode, SourceLang } from '@/data/models';
import { watchDocumentRoot } from '@/dom/document-root';
import { m } from '@/paraglide/messages.js';
import { INPUT_TRANSLATION_TIMEOUT_MS } from '@/services/stream';
import { translateInput } from '@/services/stream/client';
import {
  classifyEditable,
  getDeepActiveElement,
  hasFocus,
  noteFocusedPassword,
  readEditableText,
  type EditableKind,
} from './active-element';
import { aroundDom, type AroundDom } from './around-dom';
import { InputHint } from './indicator';
import { isMainWorldEditor, readViaMainWorld } from './injector-bridge';
import { editorMessageOrigin } from './message-origin';
import { CODE_EDITOR_SELECTOR, holdsEmbeddedContent, stripTriggerSpaces, type RichSnapshot } from './protocol';
import { matchesDom, needsDomCheck, replaceEditableText, type DomSnapshot } from './replace';
import { parseInputCommand, SpaceTrigger, type SpaceTriggerOptions } from './triggers';

/**
 * The hostname that policy checks (site control) should judge. In an
 * about:blank / srcdoc iframe (TinyMCE's iframe mode, many embeds)
 * `location.hostname` is empty. Walk accessible parents first: Firefox 140–147
 * has no ancestorOrigins. Unresolvable frames return an empty hostname and
 * must remain disabled rather than falling through to the default site rule.
 */
export function effectiveHostname(win: Window = window): string {
  let frame = win;
  try {
    while (!frame.location.hostname && frame.parent !== frame) frame = frame.parent;
    if (frame.location.hostname) return frame.location.hostname;
  } catch {
    // Cross-origin parents may be unreadable; use the browser's origin list.
  }
  // A top-level about:blank window (window.open('') compose popups) has no
  // parent to walk, but it inherits its opener's origin.
  const inherited = editorMessageOrigin(win);
  if (inherited) return new URL(inherited).hostname;
  const ancestor = win.location.ancestorOrigins?.[0];
  if (ancestor) {
    try {
      return new URL(ancestor).hostname;
    } catch {
      /* opaque ancestor origin — fall through */
    }
  }
  return '';
}

export interface InputTranslatorOptions extends SpaceTriggerOptions {
  source?: SourceLang;
  defaultTarget: LangCode;
  /**
   * The page's re-translate cutoff, read per request. Async because a
   * sub-frame first waits for the top frame's state (page-translate.content).
   */
  freshSince?: () => Promise<number | undefined>;
}

export class InputTranslator {
  private readonly trigger: SpaceTrigger;
  private readonly hint = new InputHint();
  private busy = false;
  private pending: AbortController | null = null;
  private stopFn: (() => void) | null = null;
  /**
   * The last in-place edit, kept so the undo affordance can restore the original.
   * `rich` is the editor's own serialization of that original when the adapter
   * had one — without it a restore writes back plain text, which silently
   * destroys the bold/links/lists the draft came with.
   */
  private lastEdit: {
    el: Element;
    kind: EditableKind;
    original: string;
    modelAfter?: string;
    richAfter?: RichSnapshot;
    domFallback: boolean;
    domAfter: string;
    htmlAfter?: string;
    rich?: RichSnapshot;
    /** Takes back an edit made in the DOM itself, markup included. */
    undoDom?: () => boolean;
    onHostUndo: () => void;
  } | null = null;

  constructor(private readonly opts: InputTranslatorOptions) {
    this.trigger = new SpaceTrigger(opts);
  }

  start(): void {
    if (this.stopFn) return;
    // No host blacklist: the injector tries the editor's own instance API first,
    // and every DOM-chain fallback read-back-verifies before committing — a write
    // that can't land fails silently (never a partial/desync'd edit), so there is
    // nothing to pre-emptively opt out. Site-level opt-out lives in siteControl.
    const onKeyDown = (e: KeyboardEvent) => this.onKeyDown(e);
    // A mouse click is the other way to "move on" (clicking the SEND button
    // instead of Enter) — it ends the undo window too. Clicks on the pill
    // itself are its own trigger, not a dismissal.
    const onPointerDown = (e: PointerEvent) => {
      noteFocusedPassword();
      if (!e.isTrusted || !this.lastEdit || this.hint.ownsEvent(e)) return;
      this.lastEdit = null;
      this.hint.hide();
    };
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('pointerdown', onPointerDown, true);
    const stopWatchingRoot = watchDocumentRoot(() => {
      // document.open() erases these listeners as well as the editor bridge.
      // Drop pending work/undo for the old document before accepting input.
      this.stop();
      this.start();
    });
    this.stopFn = () => {
      stopWatchingRoot();
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
    };
  }

  stop(): void {
    this.pending?.abort();
    this.pending = null;
    this.busy = false;
    this.trigger.reset();
    this.stopFn?.();
    this.stopFn = null;
    this.hint.dispose();
    this.lastEdit = null;
  }

  private onKeyDown(e: KeyboardEvent): void {
    // Synthetic keydowns must not drive the trigger: a page could fabricate
    // the whole space sequence and fire a translation with no user gesture.
    if (!e.isTrusted) return;
    noteFocusedPassword();
    // Cmd/Ctrl+Z restores DOM writes (setNativeValue clears native history).
    // Main-world editors own their shortcut: checking the model requires
    // an asynchronous round trip, possible only for the Undo button. A real edit
    // ends the window: typing more or Enter-to-send both mean
    // "accepted, moved on". Bare modifiers pass through — Cmd+Z arrives as a
    // Meta keydown first, and eating the window there would kill the shortcut.
    if (this.lastEdit) {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z') {
        const { modelAfter, domFallback, el, domAfter, htmlAfter } = this.lastEdit;
        if (!this.hint.ownsEvent(e)) {
          // Focus is in another field: the shortcut belongs to that one.
          if (!hasFocus(el)) return;
          if (modelAfter !== undefined || domFallback) {
            this.lastEdit.onHostUndo();
            return;
          }
          if (!matchesDom(el, domAfter, htmlAfter)) {
            this.hint.hide();
            return;
          }
        }
        e.preventDefault();
        e.stopPropagation(); // the page's own undo must not also fire
        this.restoreLast();
        return;
      }
      // The hint lives at the end of the document. Tab to it directly from the
      // translated draft, and resume the draft's tab order when leaving it.
      const plainTab = e.key === 'Tab' && !e.ctrlKey && !e.altKey && !e.metaKey;
      const draft = this.lastEdit.el;
      if (this.hint.ownsEvent(e)) {
        if (!plainTab && e.key !== 'Escape') return;
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
        }
        if (draft instanceof HTMLElement) draft.focus({ preventScroll: true });
        if (e.shiftKey) e.preventDefault();
      } else if (plainTab && !e.shiftKey && hasFocus(draft) && this.hint.focusUndo()) {
        e.preventDefault();
        return;
      }
      if (!['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) {
        this.lastEdit = null;
        this.hint.hide();
      }
    }
    // Never interfere with IME composition (CJK input would lose characters).
    if (e.isComposing || e.keyCode === 229) {
      this.trigger.reset();
      return;
    }
    if (e.repeat) return;
    // Chorded space is a COMMAND, not typing: Ctrl+Space toggles IMEs on
    // Windows, Alt/Cmd+Space are launchers — none may count toward the streak.
    if (e.ctrlKey || e.altKey || e.metaKey) {
      this.trigger.reset();
      return;
    }
    if (e.key !== ' ') {
      this.trigger.reset();
      return;
    }
    const el = getDeepActiveElement();
    const kind = classifyEditable(el);
    if (!el || !kind) {
      this.trigger.reset();
      return;
    }
    if (!this.trigger.space(now())) return;

    // Trigger fired: swallow this space and translate the field.
    e.preventDefault();
    void this.translateField(el, kind);
  }

  private async translateField(el: Element, kind: EditableKind): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    const controller = new AbortController();
    this.pending = controller;
    const signal = controller.signal;
    try {
      // The final trigger key was prevented. Any further spaces are edits,
      // so strip the gesture only from the translation and Undo source.
      const localRaw = readEditableText(el);
      // Capture both before the first await. An upload can complete even
      // while the bridge is still looking up the editor.
      const localHtml = kind === 'contenteditable' && !el.matches(CODE_EDITOR_SELECTOR) ? el.innerHTML : undefined;

      // The translation source AND the undo original. Virtualized editors
      // (CodeMirror/Monaco) render only the viewport into the DOM, so the DOM
      // read is a fragment — prefer the MODEL text via the main-world injector;
      // everything else (and injector miss) uses the DOM read. The same read
      // brings back the rich snapshot undo restores from.
      const mainWorld = isMainWorldEditor(el);
      const model = mainWorld ? await readViaMainWorld(el) : null;
      if (signal.aborted || (mainWorld && !matchesDom(el, localRaw, localHtml))) return;
      if (model === 'refused') {
        this.hint.fail(el, m.input_not_kept());
        return;
      }
      // The DOM chain replaces everything the field holds. Images and other
      // embedded content are translated around, or keep the draft as it is
      // when the field has an editor we cannot reach.
      const embedded =
        !model && kind === 'contenteditable' && !el.matches(CODE_EDITOR_SELECTOR) && holdsEmbeddedContent(el);
      const around = embedded && !mainWorld ? aroundDom(el as HTMLElement) : null;
      if (embedded && (!around || around.refuses())) {
        this.hint.fail(el, m.input_not_kept());
        return;
      }
      const baseline = stripTriggerSpaces(model?.text ?? around?.read() ?? localRaw);
      const { target, text } = parseInputCommand(baseline);
      if (!text.trim()) return;

      this.hint.spinner(el);
      // A sub-frame first learns the page's re-translate cutoff from the top
      // frame. The wait shares the request's time budget and ends on cancel
      // (stop / invalidation), so a late answer never sends a request for a
      // gesture that already failed or was cancelled.
      // One absolute deadline for the whole gesture, fixed now: the background
      // gets the same instant, so the wait below never extends its budget.
      const deadline = Date.now() + INPUT_TRANSLATION_TIMEOUT_MS;
      const budget = AbortSignal.any([signal, AbortSignal.timeout(INPUT_TRANSLATION_TIMEOUT_MS)]);
      const freshSince = await untilAborted(this.opts.freshSince?.(), budget);
      const translated = await translateInput(
        {
          text,
          source: this.opts.source ?? 'auto',
          target: target ?? this.opts.defaultTarget,
          // The background supplies the frame domain for per-site PromptStyle rules.
          context: { title: document.title.trim().slice(0, 200) || undefined },
          ...(freshSince !== undefined ? { freshSince } : {}),
          ...(around || model?.exactLayout ? { exactLayout: true } : {}),
        },
        budget,
        deadline
      );
      if (signal.aborted) return;
      // Empty output guard: engines legitimately return '' (think-only LLM
      // output, untranslatable scraps). Writing '' isn't a no-op — the replace
      // chains CLEAR the field first and only then fail verification, wiping
      // the draft with no undo affordance. Nothing to show → keep the draft.
      if (!translated.trim()) {
        this.hint.fail(el);
        return;
      }
      // Once we have a rich snapshot the editor can check its own document
      // atomically, without treating decoration changes as draft edits.
      if (isMainWorldEditor(el) !== mainWorld || !matchesDom(el, localRaw, model?.rich ? undefined : localHtml)) {
        this.hint.hide();
        return;
      }
      // Focus re-check: the user moved on to another field (or away entirely)
      // while we awaited. Writing would yank focus back mid-typing — and the
      // DOM chain's select-all would put their next keystroke over the WHOLE
      // field. A translation nobody is looking at is safe to drop.
      if (!hasFocus(el)) {
        this.hint.hide();
        return;
      }
      let modelAfter: string | undefined;
      let richAfter: RichSnapshot | undefined;
      let domCommit: string | undefined;
      let htmlAfter: string | undefined;
      let beforePaste: DomSnapshot | undefined;
      let raced = false;
      let refused = false;
      let uncertain = false;
      let undoDom: (() => boolean) | undefined;
      const writeAround = async (dom: AroundDom) => {
        refused = dom.refuses(translated);
        if (refused) return false;
        const written = await dom.write(translated);
        uncertain = written === 'uncertain';
        if (!written || written === 'uncertain') return false;
        undoDom = written.undo;
        if (undoDom) {
          domCommit = readEditableText(el);
          htmlAfter = el.innerHTML;
        }
        return true;
      };
      const applied = around
        ? await writeAround(around)
        : await replaceEditableText(el, kind, translated, {
            expectedBefore: baseline,
            expectedRich: model?.rich,
            expectedHtmlBefore: localHtml,
            signal,
            onModelCommit: (text, rich) => {
              modelAfter = text;
              richAfter = rich;
            },
            onDomCommit: (text, html, before) => {
              domCommit = text;
              htmlAfter = html;
              beforePaste = before;
            },
            onDomEdit: (undo) => {
              undoDom = undo;
            },
            onModelRace: () => {
              raced = true;
            },
            onRefused: () => {
              refused = true;
            },
          });
      if (signal.aborted) return;
      if (raced) {
        // The translation may already have landed. Don't claim the original was kept.
        this.hint.hide();
      } else if (applied) {
        // Only a verified DOM write without an original model can use DOM Undo.
        // An applied model write without a receipt must never take this path.
        if (modelAfter === undefined && (model || domCommit === undefined || !matchesDom(el, domCommit, htmlAfter))) {
          this.hint.hide();
          return;
        }
        const domAfter = domCommit ?? readEditableText(el);
        const checkDom = needsDomCheck(el, modelAfter, richAfter);
        // Inline images and marks may be invisible in both plain-text reads.
        if (modelAfter !== undefined && checkDom) htmlAfter = el.innerHTML;
        const domFallback = mainWorld && modelAfter === undefined;
        // Some hosts reject a synchronous paste on a later render. A user
        // edit or host Undo ends that attribution even if it restores the draft.
        const endConfirmation = () => {
          beforePaste = undefined;
        };
        const confirmation = beforePaste && setTimeout(endConfirmation, 85); // 100 ms including paste settlement
        const edit = {
          el,
          kind,
          // A line that ends with a space also needs a <br> in Firefox, which reads as a line break.
          original: domFallback ? baseline.replace(/[ \u00a0]+\n$/, '') : baseline,
          modelAfter,
          richAfter,
          domFallback,
          domAfter,
          htmlAfter,
          rich: model?.rich,
          undoDom,
          onHostUndo: () => {
            endConfirmation();
            if (modelAfter !== undefined) checkDraft();
          },
        };
        this.lastEdit = edit;
        // The bridge uses one request marker per element. A mutation during
        // a read needs a fresh check once that read finishes.
        let modelCheck: ReturnType<typeof setTimeout> | undefined;
        let changedDuringRead = false;
        const checkModel = async () => {
          changedDuringRead = false;
          const current = await readViaMainWorld(el);
          modelCheck = undefined;
          if (this.lastEdit !== edit) return;
          if (
            current === 'refused' ||
            current?.text !== modelAfter ||
            (richAfter && (current?.rich?.adapter !== richAfter.adapter || current.rich.data !== richAfter.data))
          ) {
            this.hint.hide();
          } else if (changedDuringRead) checkDraft();
        };
        const checkDraft = () => {
          if (this.lastEdit !== edit) return;
          if (checkDom && !matchesDom(el, domAfter, htmlAfter)) {
            if (beforePaste && matchesDom(el, beforePaste.text, beforePaste.html)) this.hint.fail(el);
            else this.hint.hide();
          } else if (modelAfter !== undefined) {
            // Let host key handlers finish. Decoration text alone says
            // nothing about a virtualized editor's document.
            changedDuringRead = true;
            modelCheck ??= setTimeout(checkModel, 0);
          }
        };
        const onInput = (event: Event) => {
          // A host can announce our own paste to its validator before rejecting it.
          if (
            beforePaste &&
            !event.isTrusted &&
            event instanceof InputEvent &&
            event.inputType === 'insertFromPaste' &&
            event.data === translated &&
            matchesDom(el, domAfter, htmlAfter)
          )
            return;
          endConfirmation();
          if (event.type === 'input') checkDraft();
        };
        if (beforePaste) el.addEventListener('beforeinput', onInput);
        el.addEventListener('input', onInput);
        const observer =
          kind === 'contenteditable'
            ? new MutationObserver((records) => {
                // Ignore root attributes, including the bridge's own request marker.
                if (records.some((r) => r.type !== 'attributes' || r.target !== el)) checkDraft();
              })
            : null;
        observer?.observe(el, { childList: true, characterData: true, subtree: true, attributes: true });
        this.hint.undo(
          el,
          () => this.restoreLast(),
          () => {
            clearTimeout(confirmation);
            clearTimeout(modelCheck);
            el.removeEventListener('beforeinput', onInput);
            el.removeEventListener('input', onInput);
            observer?.disconnect();
            if (this.lastEdit === edit) this.lastEdit = null;
          },
          !mainWorld
        );
      } else {
        // The write didn't land (editor fought every strategy). Say briefly
        // whether the draft is intact instead of vanishing the spinner wordlessly.
        this.hint.fail(el, refused ? m.input_not_kept() : uncertain ? m.input_restore_failed() : undefined);
      }
    } catch {
      if (signal.aborted) return;
      // Quietly, not silently: the user pressed the gesture — a brief notice
      // ("Translation failed; original unchanged") acknowledges it without interrupting typing.
      this.hint.fail(el);
    } finally {
      if (this.pending === controller) {
        this.pending = null;
        this.busy = false;
      }
    }
  }

  /** Restore the original text of the most recent in-place translation. */
  private restoreLast(): void {
    const e = this.lastEdit;
    if (!e) return;
    const session = this.stopFn;
    const report = (restored: boolean) => {
      // A stop or a newer gesture owns the hint by now.
      if (restored || this.stopFn !== session || this.busy || this.lastEdit) return;
      this.hint.fail(e.el, m.input_restore_failed());
    };
    const { undoDom } = e;
    const restored = undoDom
      ? Promise.resolve(matchesDom(e.el, e.domAfter, e.htmlAfter)).then((unedited) => unedited && undoDom())
      : replaceEditableText(e.el, e.kind, e.original, {
          expectedBefore: e.modelAfter,
          expectedDomBefore: e.domAfter,
          expectedHtmlBefore: e.htmlAfter,
          domFallback: e.domFallback,
          expectedRich: e.richAfter,
          rich: e.rich,
        });
    void restored.then(report, () => report(false));
    this.lastEdit = null;
    this.hint.hide();
  }
}

function now(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

/** Settles with `p`, or rejects as soon as `signal` aborts. */
function untilAborted<T>(p: Promise<T> | T, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(new Error('[input] translation cancelled'));
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(new Error('[input] translation cancelled'));
    signal.addEventListener('abort', onAbort, { once: true });
    Promise.resolve(p).then(
      (v) => {
        signal.removeEventListener('abort', onAbort);
        resolve(v);
      },
      (e) => {
        signal.removeEventListener('abort', onAbort);
        reject(e);
      }
    );
  });
}
