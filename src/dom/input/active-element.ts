/**
 * @module dom/input/active-element
 *
 * Find the genuinely-focused editable, piercing shadow roots (Gemini, Discord,
 * and other web-component editors nest the real field inside shadow DOM), and
 * classify what kind of editable it is — which decides the replacement strategy
 * (per the beforeinput probe: native fields → setNativeValue; contenteditable →
 * beforeinput/execCommand/Range).
 */

import { anyShadowRoot } from '../shadow';

export type EditableKind = 'input' | 'textarea' | 'contenteditable';

/**
 * The deepest activeElement, descending through shadow roots — open AND closed
 * (`anyShadowRoot`: content scripts see closed roots via Firefox's element
 * property / Chromium's chrome.dom, so an editor inside a closed root is still
 * findable even though its key events reach us retargeted to the host).
 */
export function getDeepActiveElement(root: Document | ShadowRoot = document): Element | null {
  let el: Element | null = root.activeElement;
  for (;;) {
    const inner = el && anyShadowRoot(el)?.activeElement;
    if (!inner) return el;
    el = inner;
  }
}

/** Elements that take typing for themselves, whatever editor surrounds them. */
const FIELD_SELECTOR = 'input, textarea, select, iframe, [contenteditable]:not([contenteditable="false"])';

/**
 * Has a readable parent page moved focus off this frame? The frame's own
 * activeElement never changes then. Parents keep pointing at the frame when
 * the user merely switches windows or tabs, unlike `document.hasFocus()`.
 */
function parentTookFocus(): boolean {
  try {
    for (let win: Window = window; win.parent !== win; win = win.parent) {
      const frame = win.frameElement;
      if (!frame) return false; // cross-origin parent
      if ((frame.getRootNode() as Document | ShadowRoot).activeElement !== frame) return true;
    }
  } catch {
    // Unreadable parent: only this frame's own focus is known.
  }
  return false;
}

/** Is `el` still being edited? Focus in another field nested inside it has moved away. */
export function hasFocus(el: Element): boolean {
  const active = getDeepActiveElement();
  if (!active || !el.contains(active) || parentTookFocus()) return false;
  const field = active === el ? el : active.closest(FIELD_SELECTOR);
  return !field || field === el || !el.contains(field);
}

/** Text-bearing <input> types we translate (skip password/email/number/etc.). */
const TEXTUAL_INPUT_TYPES = new Set(['text', 'search', 'url', '']);

/** Autofill hints for passwords, verification codes and payment cards. */
const SECRET_AUTOCOMPLETE = /(?:^|\s)(?:current-password|new-password|one-time-code|cc-\S+)(?=\s|$)/i;

/** Fields seen as type=password. A "show password" button turns them into plain text fields. */
const passwords = new WeakSet<Element>();

/** A reveal button can show an autofilled password that never had focus. */
export function notePasswords(event: Event): void {
  // Use the live input list and only query shadow roots on the event path.
  for (const input of document.getElementsByTagName('input')) {
    if (input.type === 'password') passwords.add(input);
  }
  for (const root of event.composedPath()) {
    if (!(root instanceof ShadowRoot)) continue;
    for (const input of root.querySelectorAll('input[type="password" i]')) passwords.add(input);
  }
  // A focused field can also be inside a closed root, absent from the path.
  const el = getDeepActiveElement();
  if (el instanceof HTMLInputElement && el.type === 'password') passwords.add(el);
}

function isSecret(el: Element): boolean {
  return passwords.has(el) || SECRET_AUTOCOMPLETE.test(el.getAttribute('autocomplete') ?? '');
}

/** Classify an editable element, or null if it isn't a translatable field. */
export function classifyEditable(el: Element | null): EditableKind | null {
  if (!el) return null;

  if (el instanceof HTMLTextAreaElement) {
    return el.readOnly || el.disabled || isSecret(el) ? null : 'textarea';
  }
  if (el instanceof HTMLInputElement) {
    if (el.readOnly || el.disabled || isSecret(el)) return null;
    // NEVER touch a password field (security) or non-textual inputs.
    return TEXTUAL_INPUT_TYPES.has(el.type) ? 'input' : null;
  }

  const editable = (el as HTMLElement).isContentEditable;
  if (editable) return 'contenteditable';

  return null;
}

/** Read the current text of an editable. */
export function readEditableText(el: Element): string {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return el.value;
  // innerText, not textContent: textContent glues block boundaries
  // ("<div>a</div><div>b</div>" → "ab"), so a multi-line draft would reach the
  // translation engine as run-together words — and poison the undo baseline
  // and race snapshots read through here. innerText renders blocks as newlines
  // (its forced layout is fine for a per-gesture read).
  if (el instanceof HTMLElement) return el.innerText;
  return el.textContent ?? '';
}
