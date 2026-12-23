/**
 * @module dom/input/indicator
 *
 * The transient hint shown next to an editable while its text is being
 * translated in place, the brief "undo" affordance offered afterwards, and a
 * short-lived failure notice (input translation must never fail silently, but
 * must not interrupt typing either).
 *
 * Unlike page-translation gloss (which lives in the host DOM and inherits its
 * styles), this is a floating overlay — so it speaks OUR manuscript language:
 * paper-raised ground, warm ink, kai label, cinnabar petal spinner. It follows the
 * HOST page's painted scheme (not the OS): a dark pill over a light page reads
 * as a glitch. Renders inside its own shadow root on a single
 * `<aie-omt-input-hint>` element, fully isolated and self-removing.
 *
 * It never steals focus: the spinner/fail phases are `pointer-events: none`,
 * and the undo affordance only takes a click after the edit is committed.
 */

import { PROJECT_PREFIX, Z_INDEX } from '@/constants';
import { RTL_UI_LANGS } from '@/data/models/lang';
import { getHostColorScheme, subscribeHostColorScheme } from '@/dom/host-scheme';
import { buildPetalCss, createPetalSpinner } from '@/dom/inject/petal-loader';
import { getUiLocale } from '@/i18n';
import { m } from '@/paraglide/messages.js';
import { getDeepActiveElement } from './active-element';

const HINT_TAG = `${PROJECT_PREFIX}-input-hint`;
const SPINNER_CLASS = `${PROJECT_PREFIX}-input-hint-spinner`;
const UNDO_MS = 4500; // how long the undo affordance lingers
const FAIL_MS = 4500;

/** `node` and everything around it, across shadow roots, innermost first. */
function* composedAncestors(node: Node): Generator<Node> {
  for (let n: Node | null = node; n; n = n instanceof ShadowRoot ? n.host : n.parentNode) yield n;
}

/** The innermost modal dialog around `node`, itself included. */
function modalAround(node: Node | null): HTMLDialogElement | null {
  if (node) {
    for (const el of composedAncestors(node)) if (el instanceof HTMLDialogElement && el.matches(':modal')) return el;
  }
  return null;
}

/**
 * Where the hint mounts: inside the modal dialog around the field, since
 * everything outside that is inert and covered by the top layer. Otherwise the
 * page, but never an editable <body>, where it would become part of the draft.
 */
function mountPoint(anchor: Element): Element {
  const dialog = modalAround(anchor.parentNode);
  if (dialog) return dialog;
  const { body, documentElement } = document;
  return body.isContentEditable || document.designMode === 'on' ? documentElement : body;
}

const CONTROL =
  'button, a[href], input, select, textarea, summary, label, [contenteditable]:not([contenteditable="false" i]), ' +
  '[role=button], [role=link], [role=menuitem], [role=tab], [role=checkbox], [role=switch], [role=combobox], ' +
  '[role=textbox], [role=radio], [role=option], [role=slider], [role=searchbox], [role=spinbutton], ' +
  '[role=menuitemcheckbox], [role=menuitemradio]';

/** Prefer below, then above, then the visible bottom end of the field. */
function positionHint(host: HTMLElement, anchor: Element): void {
  const r = anchor.getBoundingClientRect();
  const width = host.offsetWidth;
  const height = host.offsetHeight;
  const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
  const rtl = host.dir === 'rtl';
  const clamp = (value: number, max: number) => Math.round(Math.max(0, Math.min(value, max)));
  const maxTop = window.innerHeight - Math.max(40, height);
  let left = clamp(rtl ? r.right - width : r.left, viewportWidth - width);
  let top = clamp(r.bottom + 8, maxTop);

  function coversControl(): boolean {
    for (const x of [left + 1, left + width / 2, left + width - 1]) {
      for (const y of [top + 1, top + height / 2, top + height - 1]) {
        let hit = document.elementFromPoint(x, y);
        while (hit?.shadowRoot) {
          const inner = hit.shadowRoot.elementFromPoint?.(x, y);
          if (!inner || inner === hit) break;
          hit = inner;
        }
        if (!hit) continue;
        const path = [...composedAncestors(hit)];
        if (path.includes(anchor) || path.includes(host)) continue;
        // A control around the field, such as a combobox or label, is not one we would hide.
        if (path.some((node) => node instanceof Element && node.matches(CONTROL) && !node.contains(anchor)))
          return true;
      }
    }
    return false;
  }

  if (coversControl()) {
    top = clamp(r.top - height - 8, maxTop);
    if (coversControl()) {
      const end = rtl ? Math.max(0, r.left) + 6 : Math.min(r.right, viewportWidth) - width - 6;
      left = clamp(end, viewportWidth - width);
      top = clamp(r.bottom - height - 6, window.innerHeight - height - 6);
    }
  }
  host.style.left = `${left}px`;
  host.style.top = `${top}px`;
}

export class InputHint {
  private host: HTMLElement | null = null;
  private shadow: ShadowRoot | null = null;
  private undoDraft: HTMLElement | null = null;
  private readonly pendingReleases = new Map<string, AbortController>();
  private onUndoEnd?: () => void;
  private status: HTMLSpanElement | null = null;
  private announcementFrame: number | null = null;
  private hideTimer: ReturnType<typeof setTimeout> | null = null;
  private offScroll: (() => void) | null = null;
  private offScheme: (() => void) | null = null;
  private offClose: (() => void) | null = null;

  /**
   * The pill is viewport-fixed and does NOT track its anchor: after a scroll
   * (a chat box jumping on send, the user reading on) it would float over
   * unrelated content. Terminal states (undo/fail) remove the pill on the first
   * scroll that moves the anchor; the spinner keeps its place (a translation is
   * in flight — losing the indicator would read as a silent failure). Only the
   * pill goes: the hide timer keeps running, and the Undo shortcut with it.
   */
  private dismissOnScroll(anchor: Element): void {
    this.offScroll?.();
    const onScroll = (event: Event) => {
      // Scrolling to the caret after a long replacement moves the draft's
      // contents, but the field anchoring Undo stays in place.
      const scroller = event.target;
      if (scroller !== anchor && [...composedAncestors(anchor)].includes(scroller as Node)) this.removePill();
    };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    this.offScroll = () => document.removeEventListener('scroll', onScroll, { capture: true });
  }

  /** Does this event originate inside the hint (the pill's own interactions)? */
  ownsEvent(e: Event): boolean {
    return this.host !== null && e.composedPath().includes(this.host);
  }

  focusUndo(): boolean {
    const button = this.shadow?.querySelector('button');
    if (!button) return false;
    button.focus({ preventScroll: true });
    return this.shadow?.activeElement === button;
  }

  private ensure(anchor: Element): ShadowRoot {
    if (!this.host) {
      const host = document.createElement(HINT_TAG);
      // Inline `all` also beats page rules for [popover].
      host.style.cssText = `all:initial;position:fixed;width:max-content;z-index:${Z_INDEX.popover};margin:0;padding:0;border:0;background:none;pointer-events:none`;
      host.contentEditable = 'false'; // designMode makes even <html> children editable
      // A press on the pill is not a click on the page, such as a dialog's backdrop.
      for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
        host.addEventListener(type, (event) => event.stopPropagation());
      }
      const shadow = host.attachShadow({ mode: 'open' });
      const style = document.createElement('style');
      // Manuscript tokens (theme.other), hand-mirrored: this overlay is
      // deliberately React/Mantine-free to stay in the lean content bundle.
      style.textContent = `
        :host::backdrop { display: none !important; }
        @keyframes pillIn {
          from { opacity: 0; transform: translateY(2px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .pill {
          display: inline-flex; align-items: center; gap: 8px;
          font: 13px/1.5 "LXGW WenKai", "Kaiti SC", "Noto Serif SC", serif;
          color: #3A332A; background: rgba(255,253,248,0.90);
          border: 1px solid rgba(33,28,21,0.14); border-radius: 8px;
          padding: 4px 12px; box-shadow: 0 1px 2px rgba(33,28,21,.06), 0 4px 12px -4px rgba(33,28,21,.12);
          backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
          box-sizing: border-box; max-width: calc(100vw - 24px); overflow-wrap: anywhere;
          white-space: normal;
          animation: pillIn 120ms cubic-bezier(0.2, 0, 0, 1);
        }
        :host(.dark) .pill {
          color: #D8CFBE; background: rgba(30,26,20,0.90);
          border-color: rgba(236,228,214,0.16);
          box-shadow: 0 1px 2px rgba(0,0,0,.3), 0 4px 12px -4px rgba(0,0,0,.5);
        }
        .sr {
          position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%);
        }
        .undo { pointer-events: auto; cursor: pointer; }
        .undo:hover, .undo:focus-visible { color: #A73522; }
        .undo:active { transform: scale(0.98); }
        .undo:focus-visible { outline: 2px solid currentColor; outline-offset: -2px; }
        :host(.dark) .undo:hover, :host(.dark) .undo:focus-visible { color: #F28B76; }
        .fail { color: #A81D2D; }
        :host(.dark) .fail { color: #E97B87; }
        .kbd {
          font: 12px/1.4 "Spline Sans Mono", ui-monospace, monospace;
          padding: 0 4px; border: 1px solid currentColor; border-radius: 4px;
        }
        @media (prefers-reduced-motion: reduce) {
          .pill { animation: none; }
          .undo:active { transform: none; }
        }
        .${SPINNER_CLASS} { color: #C2402A; }
        :host(.dark) .${SPINNER_CLASS} { color: #E2614A; }
        ${buildPetalCss(SPINNER_CLASS)}
      `;
      this.status = document.createElement('span');
      this.status.className = 'sr';
      this.status.setAttribute('role', 'status');
      shadow.append(style, this.status);
      this.host = host;
      this.shadow = shadow;
      // Track the host's painted scheme for as long as the pill lives — a
      // spinner can outlive a host theme switch (translation in flight).
      // ONE subscription per host lifetime (started here, not per showing);
      // hide() tears it down with the host.
      this.offScheme = subscribeHostColorScheme((scheme) => this.host?.classList.toggle('dark', scheme === 'dark'));
    }
    // The page may have removed the host since the previous state.
    const mount = mountPoint(anchor);
    this.offClose?.();
    this.offClose = null;
    if (this.host.parentNode !== mount) mount.append(this.host);
    if (mount instanceof HTMLDialogElement) {
      // The dialog would clip a fixed child, or offset it when transformed. The
      // top layer avoids both; a manual popover takes no focus and closes nothing.
      this.host.popover = 'manual';
      this.raise(mount);
      this.followClose(mount);
    } else this.host.removeAttribute('popover');
    // Follow the HOST page's painted scheme, synced per showing (the
    // subscription above only fires on CHANGES while the pill is up).
    this.host.classList.toggle('dark', getHostColorScheme() === 'dark');
    this.host.lang = getUiLocale();
    this.host.dir = RTL_UI_LANGS[getUiLocale()] ? 'rtl' : 'ltr';
    return this.shadow!;
  }

  /** Put the hint above its dialog, unless the focus is in another modal dialog on top of that one. */
  private raise(dialog: HTMLDialogElement): void {
    const current = modalAround(getDeepActiveElement());
    if (!this.host || (current && current !== dialog)) return;
    if (this.host.matches(':popover-open')) this.host.hidePopover();
    this.host.showPopover?.();
  }

  /**
   * Drop the pill with its dialog; as after a scroll, the Undo shortcut stays.
   * `close` fires in a later task: a dialog open again by then is above the pill.
   */
  private followClose(dialog: HTMLDialogElement): void {
    const onClose = (event: Event) => {
      if (event.target !== dialog) return;
      if (dialog.open) this.raise(dialog);
      else this.removePill();
    };
    dialog.addEventListener('close', onClose);
    this.offClose = () => dialog.removeEventListener('close', onClose);
  }

  private clearAnnouncement(): void {
    if (this.announcementFrame !== null) cancelAnimationFrame(this.announcementFrame);
    this.announcementFrame = null;
    if (this.status) this.status.textContent = '';
  }

  private announce(text: string): void {
    // Update after the empty live region has had a chance to enter the accessibility tree.
    this.announcementFrame = requestAnimationFrame(() => {
      this.announcementFrame = requestAnimationFrame(() => {
        this.announcementFrame = null;
        if (this.status) this.status.textContent = text;
      });
    });
  }

  private swapPill(pill: HTMLElement, anchor: Element): ShadowRoot {
    this.clearAnnouncement();
    if (this.hideTimer) {
      clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
    // Each state arms its own dismissal — the spinner must not inherit a
    // previous undo pill's scroll listener.
    this.offScroll?.();
    this.offScroll = null;
    const shadow = this.ensure(anchor);
    this.onUndoEnd?.();
    this.onUndoEnd = undefined;
    this.undoDraft = null;
    shadow.querySelector('.pill')?.remove();
    pill.className = 'pill';
    shadow.append(pill);
    return shadow;
  }

  /** Show the "Translating…" spinner pill next to `anchor`. */
  spinner(anchor: Element): void {
    const pill = document.createElement('span');
    const shadow = this.swapPill(pill, anchor);
    // The spinner's `<use href="#…">` layers resolve only inside their OWN
    // tree, so the shared geometry must live in this shadow root — built
    // against `document`, every layer points at nothing and the spinner
    // renders as an empty box.
    const spin = createPetalSpinner(shadow);
    spin.setAttribute('class', SPINNER_CLASS);
    spin.setAttribute('aria-hidden', 'true');
    pill.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.textContent = m.common_translating();
    pill.append(spin, label);
    positionHint(this.host!, anchor);
    this.announce(label.textContent);
  }

  /**
   * A brief failure notice, then gone. Input translation fails QUIETLY, not
   * silently: the user pressed the gesture and deserves to know it didn't land.
   * By default their draft is untouched, so nothing needs doing — no button, no
   * nag. A failed Undo passes its own message, since it cannot promise that.
   */
  fail(anchor: Element, message = m.input_failed()): void {
    const pill = document.createElement('span');
    this.swapPill(pill, anchor);
    pill.classList.add('fail');
    pill.setAttribute('aria-hidden', 'true');
    pill.textContent = message;
    positionHint(this.host!, anchor);
    this.announce(pill.textContent);
    this.dismissOnScroll(anchor);
    this.hideTimer = setTimeout(() => this.hide(), FAIL_MS);
  }

  /**
   * Swap the spinner for a clickable "undo" affordance that restores the
   * original text. Auto-dismisses after {@link UNDO_MS}.
   */
  undo(anchor: Element, onUndo: () => void, onEnd?: () => void, showShortcut = true): void {
    const pill = document.createElement('button');
    this.swapPill(pill, anchor);
    this.onUndoEnd = onEnd;
    this.undoDraft = anchor instanceof HTMLElement ? anchor : null;
    pill.type = 'button';
    const arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↩';
    pill.append(arrow, m.input_undo());
    // The controller handles Cmd/Ctrl+Z for DOM writes. Model editors handle their own shortcut.
    if (showShortcut) {
      const kbd = document.createElement('span');
      kbd.className = 'kbd';
      kbd.textContent = /mac/i.test(navigator.platform) ? '⌘Z' : 'Ctrl+Z';
      pill.append(kbd);
    }
    positionHint(this.host!, anchor);
    // Enable pointer events only after hit testing the page underneath.
    pill.classList.add('undo');
    // Keep pointer focus in the draft. Native click also covers keyboard and AT activation.
    pill.addEventListener('pointerdown', (event) => event.preventDefault());
    const isolateActivation = (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
    };
    pill.addEventListener('keydown', (event) => {
      isolateActivation(event);
      if (!event.isTrusted || event.key !== 'Enter' || event.repeat) return;
      // The native click removes the button on keydown. Its keyup then targets the draft.
      const code = event.code;
      this.pendingReleases.get(code)?.abort();
      const release = new AbortController();
      this.pendingReleases.set(code, release);
      release.signal.addEventListener('abort', () => this.pendingReleases.delete(code));
      window.addEventListener(
        'keydown',
        (down) => {
          if (down.isTrusted && !down.repeat && down.key === 'Enter' && down.code === code) release.abort();
        },
        { capture: true, signal: release.signal }
      );
      window.addEventListener(
        'keyup',
        (up) => {
          if (!up.isTrusted || up.key !== 'Enter' || up.code !== code) return;
          up.preventDefault();
          up.stopImmediatePropagation();
          release.abort();
        },
        { capture: true, signal: release.signal }
      );
      window.addEventListener('blur', () => release.abort(), { signal: release.signal });
    });
    pill.addEventListener('keyup', isolateActivation);
    pill.addEventListener('click', () => {
      onUndo();
      this.hide();
    });
    this.dismissOnScroll(anchor);
    this.hideTimer = setTimeout(() => this.hide(), UNDO_MS);
  }

  dispose(): void {
    for (const release of this.pendingReleases.values()) release.abort();
    this.hide();
  }

  hide(): void {
    if (this.hideTimer) {
      clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
    this.removePill();
    this.onUndoEnd?.();
    this.onUndoEnd = undefined;
    this.undoDraft = null;
  }

  private removePill(): void {
    this.clearAnnouncement();
    this.offScroll?.();
    this.offScroll = null;
    this.offScheme?.();
    this.offScheme = null;
    this.offClose?.();
    this.offClose = null;
    // If keyboard focus was on the disappearing button (activation, shortcut, or timeout),
    // return it to the draft. Pointer-only hints never take focus.
    if (this.shadow?.activeElement && this.undoDraft?.isConnected) this.undoDraft.focus({ preventScroll: true });
    this.host?.remove();
    this.host = null;
    this.shadow = null;
    this.status = null;
  }
}
