/**
 * @module dom/input/injector-bridge
 *
 * Isolated-world half of the main-world editor bridge (protocol in ./protocol).
 * Model-managed editors (Slate, Lexical, Quill, CodeMirror, ProseMirror, Monaco…)
 * revert DOM-level edits, and virtualized ones (CodeMirror, Monaco) don't even
 * SHOW their full document in the DOM — so both reading and writing go through
 * the `editor-injector` content script in the page realm: mark the target with
 * a nonce id, send the request, await the reply.
 *
 * Requests use the channel from ./port-handshake, which health-checks the port
 * before each one and reconnects if it is dead. An unanswered request therefore
 * keeps the port. An uncertain write is never re-sent to the editor model: the
 * first attempt may already have changed it.
 */

import { randomId } from '@/core/uid';
import { injectorPort, invalidateInjectorPort } from './port-handshake';
import {
  asRichSnapshot,
  INJECT_ATTR,
  INJECT_REQ,
  INJECT_RES,
  owningEditor,
  type InjectOp,
  type InjectResponse,
  type InjectStatus,
  type RichSnapshot,
} from './protocol';

export type { InjectStatus } from './protocol';
export type InjectOutcome = 'applied' | 'raced' | 'refused' | 'miss';

/** One read of a main-world editor: its model text, plus the undo snapshot when it has one. */
export interface EditorSnapshot {
  text: string;
  rich?: RichSnapshot;
  /** A translation has to come back with the lines and placeholders of `text`. */
  exactLayout?: boolean;
}

/** Does this element stand for an editor the main-world injector handles? */
export function isMainWorldEditor(el: Element): boolean {
  return typeof el.closest === 'function' && owningEditor(el) !== null;
}

/**
 * One round-trip to the main world. Marks `el` (when given) with the nonce
 * attribute for the request's lifetime. Resolves the reply, or null when the
 * channel is missing or the responder stayed silent past `timeoutMs`.
 */
function request(
  op: InjectOp,
  el: Element | null,
  extra: { text?: string; before?: string; undo?: boolean; rich?: RichSnapshot; expectedRich?: RichSnapshot },
  timeoutMs: number
): Promise<InjectResponse | null> {
  return new Promise((resolve) => {
    // Crypto-random: the nonce lands in the host DOM, where the page can read
    // it — it must not also be PREDICTABLE, or a decoy could be planted (and
    // the responder's marked-node lookup refused) before the request is sent.
    const id = randomId();
    el?.setAttribute(INJECT_ATTR, id);

    let settled = false;
    const finish = (res: InjectResponse | null) => {
      if (settled) return;
      settled = true;
      channel?.removeEventListener('message', onMessage);
      clearTimeout(timer);
      // Only clear our own nonce — a concurrent request may have re-marked `el`.
      if (el?.getAttribute(INJECT_ATTR) === id) el.removeAttribute(INJECT_ATTR);
      resolve(res);
    };

    const onMessage = (e: MessageEvent) => {
      const d = e.data as Partial<InjectResponse> | null;
      if (!d || d.__omni !== INJECT_RES || d.id !== id) return;
      finish(d as InjectResponse);
    };

    let channel: MessagePort | null = null;
    // A port that throws is gone. One that merely stayed silent may belong to
    // a slow editor still working on this request: keep it, since every
    // request health-checks the port first and replaces a dead one.
    const failed = () => {
      if (settled) return;
      if (channel) invalidateInjectorPort(channel);
      finish(null);
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    void injectorPort()
      .then((port) => {
        if (settled) return;
        if (!port) {
          finish(null);
          return;
        }
        channel = port;
        port.addEventListener('message', onMessage);
        // Idempotent, and the ONLY thing that starts delivery on a port whose
        // listeners come from addEventListener rather than onmessage.
        try {
          port.start();
          port.postMessage({ __omni: INJECT_REQ, id, op, ...extra });
        } catch {
          failed();
        }
      })
      .catch(failed);
  });
}

/**
 * Read the target editor's MODEL text (virtualization-safe) plus its rich undo
 * snapshot, 'refused' when translating it would lose embedded content, or null
 * when the main world can't resolve it — callers fall back to the DOM read
 * (which has no rich half: see replace.ts's chain). `timeoutMs`
 * bounds the WHOLE call, a late handshake included: one gesture's budget is the
 * unit the caller cares about, and a handshake that ate it is already stashed
 * for the next one.
 */
export async function readViaMainWorld(el: Element, timeoutMs = 600): Promise<EditorSnapshot | 'refused' | null> {
  const res = await request('read', el, {}, timeoutMs);
  if (res?.status === 'refused') return 'refused';
  if (res?.status !== 'ok' || typeof res.text !== 'string') return null;
  const rich = asRichSnapshot(res.rich);
  return { text: res.text, ...(rich ? { rich } : {}), ...(res.exactLayout === true ? { exactLayout: true } : {}) };
}

/** A timeout cannot confirm that the DOM still has no backing model. */
export async function confirmModelMiss(el: Element): Promise<boolean> {
  return (await request('read', el, {}, 600))?.status === 'miss';
}

/**
 * Ask the main-world injector to replace the target editor's document.
 * `expectedBefore` (trigger-space-stripped) makes the write atomic: the
 * injector re-reads at the last moment and reports 'raced' — without writing —
 * if the user kept typing. 'refused' → the reply would lose embedded content:
 * nothing was written and the DOM chain must not try. 'miss' → the caller may
 * degrade to the DOM chain.
 * `rich` restores a snapshot from an earlier read instead of writing `text`
 * (undo), with the committed translation as its expected value.
 */
export async function injectViaMainWorld(
  el: Element,
  text: string,
  opts: {
    expectedBefore?: string;
    undo?: boolean;
    onModelCommit?: (text: string, rich?: RichSnapshot) => void;
    expectedRich?: RichSnapshot;
    rich?: RichSnapshot;
    timeoutMs?: number;
  } = {}
): Promise<InjectOutcome> {
  const res = await request(
    'apply',
    el,
    {
      text,
      ...(opts.expectedBefore !== undefined ? { before: opts.expectedBefore } : {}),
      ...(opts.undo ? { undo: true } : {}),
      ...(opts.expectedRich ? { expectedRich: opts.expectedRich } : {}),
      ...(opts.rich !== undefined ? { rich: opts.rich } : {}),
    },
    opts.timeoutMs ?? 1200
  );
  const status: InjectStatus | undefined = res?.status;
  if (status === 'applied' && typeof res?.text === 'string') opts.onModelCommit?.(res.text, asRichSnapshot(res.rich));
  return status === 'applied' || status === 'raced' || status === 'refused' ? status : 'miss';
}
