/**
 * @module dom/input/protocol
 *
 * The ONE definition of the isolated↔main editor-injector wire protocol —
 * imported by BOTH worlds (injector-bridge in the isolated world, the
 * editor-injector content script in the page's main world), so the message
 * keys, the marker attribute, and the editor selector list can never drift
 * apart between the two bundles. Everything here must stay side-effect-free
 * and extension-API-free: it is compiled into the MAIN-world bundle.
 *
 * Requests and replies travel over a dedicated MessagePort, not window
 * broadcasts. The handshake carries no editor text. The MAIN world belongs
 * to the page; neither early injection nor a transferred port authenticates it.
 */

import { DATA_OMNI, PROJECT_PREFIX } from '@/constants';

/** Port message keys (PROJECT_PREFIX-derived, collision-free against host pages). */
export const INJECT_REQ = `${PROJECT_PREFIX}:inject-req`;
export const INJECT_RES = `${PROJECT_PREFIX}:inject-res`;

/**
 * Handshake keys, the only two that ride `window`. INJECT_PORT offers a port;
 * INJECT_HELLO asks for a replacement after a missed offer or broken channel.
 */
export const INJECT_PORT = `${PROJECT_PREFIX}:inject-port`;
export const INJECT_HELLO = `${PROJECT_PREFIX}:inject-hello`;

/**
 * ACK selects the active port, closing its predecessors. PING/PONG checks a
 * cached port without sending editor data. BYE tears down the responder.
 */
export const INJECT_ACK = `${PROJECT_PREFIX}:inject-ack`;
export const INJECT_BYE = `${PROJECT_PREFIX}:inject-bye`;
export const INJECT_PING = `${PROJECT_PREFIX}:inject-ping`;
export const INJECT_PONG = `${PROJECT_PREFIX}:inject-pong`;

/** Nonce attribute marking the target editable (host DOM marker → DATA_OMNI). */
export const INJECT_ATTR = DATA_OMNI.injectId;

/**
 * Editor operations. Channel health checks use separate control messages and
 * never inspect the document or call editor adapters.
 */
export type InjectOp = 'read' | 'apply';

/** Outcome of an `apply` (also reused as the generic reply status). */
export type InjectStatus = 'applied' | 'raced' | 'refused' | 'miss' | 'ok';

/**
 * An adapter's OWN serialization of its document, taken before we overwrite it
 * so undo can put back what was really there — bold, links, lists and all. The
 * payload is opaque and adapter-PRIVATE: CKEditor/TinyMCE/wangEditor hand back
 * their HTML, Quill semantic HTML, Lexical a serialized editor state. Nothing
 * on either side of the wire parses `data`; `adapter` is compared against the
 * adapter that resolves at write time, so a snapshot can never be fed to an
 * editor that cannot read it (a remount could swap the reachable instance).
 */
export interface RichSnapshot {
  adapter: string;
  data: string;
}

/**
 * Validate a `RichSnapshot` off the wire. Both worlds share one window, so a
 * hostile page can post a malformed reply/request — a shape check here keeps
 * that from reaching an editor API as `undefined.data`.
 */
export function asRichSnapshot(v: unknown): RichSnapshot | undefined {
  const r = v as Partial<RichSnapshot> | null | undefined;
  return r && typeof r.adapter === 'string' && typeof r.data === 'string'
    ? { adapter: r.adapter, data: r.data }
    : undefined;
}

export interface InjectRequest {
  __omni: typeof INJECT_REQ;
  id: string;
  op: InjectOp;
  /** apply: the replacement text. */
  text?: string;
  /** apply: expected model text. Only an initial translation tolerates trigger spaces. */
  before?: string;
  /** apply: document to verify before translating or restoring the original. */
  expectedRich?: RichSnapshot;
  undo?: boolean;
  /** apply: restore this rich snapshot instead of `text` (undo only). */
  rich?: RichSnapshot;
}

export interface InjectResponse {
  __omni: typeof INJECT_RES;
  id: string;
  status: InjectStatus;
  /** The editor's model text from a read or the verification of an applied write. */
  text?: string;
  /** The editor's own rich serialization at read or verified commit. */
  rich?: RichSnapshot;
  /** read: a translation has to come back with the lines and placeholders of `text`. */
  exactLayout?: boolean;
}

/** Code editor models cover the full document, including text outside the viewport. */
export const CODE_EDITOR_SELECTOR = [
  '.cm-content', // CodeMirror 6 (content only — search panel lives outside it)
  '.monaco-editor textarea.inputarea', // Monaco's OWN input conduit only
  '.CodeMirror > div:not([class]) > textarea', // CodeMirror 5 hidden conduit only, not dialog or widget fields
].join(',');

/**
 * Editable BODIES owned by main-world-instance editors. Deliberately the
 * content nodes, NOT the container chrome: auxiliary native inputs living in
 * the chrome (Monaco's find widget, Quill's link tooltip in `.ql-container`,
 * CodeMirror's search panel in `.cm-editor`/`.CodeMirror-dialog`) must NOT be
 * routed here — their correct handling is a plain setNativeValue on the input
 * itself, while these selectors would anchor to the surrounding editor and
 * clobber the whole document.
 *
 * Kept beside the adapter registry contract (`main-world/apply` builds one
 * adapter per entry family) so adding an editor means touching this one list.
 */
export const MAIN_WORLD_EDITOR_SELECTOR = [
  '[data-slate-editor]', // Slate, WangEditor (Slate-core)
  '[data-lexical-editor]', // Lexical
  '.public-DraftEditor-content', // Draft.js (content body only)
  '.ql-editor', // Quill (content body only)
  '.ck-editor__editable', // CKEditor 5
  '.ck-content',
  '.mce-content-body', // TinyMCE (inline)
  '.ProseMirror', // ProseMirror, TipTap
  CODE_EDITOR_SELECTOR,
].join(',');

/**
 * The editor body or conduit that `el` stands for, or null when `el` belongs
 * to no main-world editor. Only the NEAREST editor counts, and only while no
 * other field sits between it and `el`: a native input or an editing host of
 * its own inside a node view (image caption, embedded code block) holds its own
 * text, and resolving it to the editor around it would replace that whole
 * document. A focused descendant without its own editing host is edited by the
 * editor, so it still resolves. Both worlds use this one rule: the bridge to
 * route, the adapters to pick the instance they may write to.
 */
export function owningEditor(el: Element): Element | null {
  const root = el.closest(MAIN_WORLD_EDITOR_SELECTOR);
  const field = el.closest('input, textarea, [contenteditable]');
  return root && field && field !== root && root.contains(field) ? null : root;
}

/** Elements whose content is not text of the document around them. */
export const KEPT_SELECTOR =
  'img, picture, video, audio, canvas, svg, iframe, object, embed, hr, pre, input, textarea, select, button, [contenteditable="false"]';

/** Rendered content that a plain-text replacement would destroy. */
const EMBEDDED_SELECTOR = [
  KEPT_SELECTOR,
  'table',
  '[data-slate-void="true"]',
  '[data-lexical-decorator="true"]',
  '[data-lexical-editor] > code', // Lexical code block
  '.ql-code-block-container',
  'li[role="checkbox"], li[data-list$="checked"]',
].join(',');

/** What editors draw for themselves: cursor helpers and list markers. */
const EDITOR_CHROME_SELECTOR = '.ProseMirror-widget, .ProseMirror-separator, .ql-ui';

/**
 * Does this editable hold anything besides text? For editors whose documents
 * can only be replaced whole.
 */
export function holdsEmbeddedContent(root: Element): boolean {
  return Array.from(root.querySelectorAll(EMBEDDED_SELECTOR)).some((el) => {
    if (el.closest(EDITOR_CHROME_SELECTOR)) return false;
    // Slate marks its content nodes; other non-editable text there is a marker or a handle.
    return !(el.matches('span, div') && root.matches('[data-slate-editor]')) || el.matches('[data-slate-void="true"]');
  });
}

/**
 * Strip the trigger's own residue: the N-space gesture can only ever deposit
 * plain ASCII spaces (`e.key === ' '` gates the trigger), so ONLY those are
 * normalised away when comparing field snapshots. Anything else the user types
 * while a translation is in flight — newlines, tabs — is real input and must
 * make snapshot comparisons fail (the pre-fix `\s+$` erased those too).
 */
export function stripTriggerSpaces(s: string): string {
  return s.replace(/ +$/, '');
}

/**
 * Collapse ALL whitespace for did-the-write-land containment checks. Editors
 * serialize block boundaries every which way — CKEditor's editable textContent
 * glues paragraphs ("ab"), TipTap/TinyMCE plain-text getters emit "\n\n",
 * innerText varies by element — so an exact `includes(text)` on a multi-line
 * translation false-misses after a PERFECTLY GOOD write, and the caller then
 * escalates to a destructive fallback (the model≠DOM desync class of bug).
 * Letters-only containment is the right strength: whitespace shape is the
 * editor's business; the letters either landed or they didn't.
 */
export function squashWhitespace(s: string): string {
  return s.replace(/\s+/g, '');
}
