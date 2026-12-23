/**
 * @module dom/input/main-world/embedded
 *
 * Translate a document AROUND the nodes that are not its text: images,
 * mentions, embeds, dividers, code blocks, custom node views. The document is
 * surveyed as lines of text runs. A line is sent with `{{n}}` standing for each
 * node between its runs, the placeholder every prompt tells the model to keep.
 *
 * The reply must return the same lines with the same placeholders in the same
 * order, or nothing is written. Then only the changed runs are replaced, in one
 * edit, so every other node stays in the document and keeps its view.
 *
 * A document of nothing but text is surveyed in the same way (`lineByLine`),
 * but takes a reply with any number of lines.
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- page-realm editor instances are untyped by nature */

import { alignReply, filledLines, PLACEHOLDER } from '@/core/placeholders';
import type { EditorHandle } from './apply';

/** Text between two kept nodes, at `from`..`to` in the editor's own coordinates. */
interface Run {
  text: string;
  from: number;
  to: number;
  /** Formatting shared by the whole run, which its translation keeps. */
  format?: any;
}

export interface Survey<R extends { text: string } = Run> {
  lines: R[][];
  /** Replace these runs, given in document order, as one undoable edit. */
  fill: (edits: (R & { replacement: string })[]) => void;
}

/** The lines as sent: placeholders are numbered through the whole document. */
function encode(lines: string[][]): string {
  let n = 0;
  return lines.map((runs) => runs.reduce((line, run) => `${line}{{${n++}}}${run}`)).join('\n');
}

const align = (lines: { text: string }[][], reply: string) =>
  alignReply(
    lines.map((runs) => runs.length),
    reply
  );

/** A handle that translates around embedded nodes. `readRich`/`writeRich` must be exact. */
export function aroundNodes<R extends { text: string }>(
  take: () => Survey<R>,
  rest: Required<Pick<EditorHandle, 'readRich' | 'writeRich'>> & Pick<EditorHandle, 'asWritten' | 'cutHistory'>
): EditorHandle {
  const survey = () => {
    const { lines, fill } = take();
    return { lines: lines.filter((runs) => runs.some((run) => run.text.trim())), fill };
  };
  const read = () => encode(survey().lines.map((runs) => runs.map((run) => run.text)));
  return {
    ...rest,
    exactLayout: true,
    read,
    refuses: (reply) => {
      const { lines } = survey();
      // Text that looks like a placeholder itself could not be told apart.
      if (!lines.length || lines.some((runs) => runs.some((run) => PLACEHOLDER.test(run.text)))) return true;
      return reply !== undefined && !align(lines, reply);
    },
    normalize: (reply) => {
      const aligned = align(survey().lines, reply);
      return aligned ? encode(aligned) : reply;
    },
    write: (reply) => {
      const { lines, fill } = survey();
      const aligned = align(lines, reply);
      if (!aligned) throw new Error('placeholders do not match');
      fill(
        lines
          .flatMap((runs, i) => runs.map((run, j) => ({ ...run, replacement: aligned[i][j] })))
          .filter((edit) => edit.replacement !== edit.text)
      );
    },
  };
}

/**
 * A handle for a document of nothing but text. Each line of the reply replaces
 * a line that has text, which keeps its block and formatting. A reply with
 * another number of lines goes to `writeWhole`, as one plain paragraph per line.
 */
export function lineByLine(
  take: () => Survey,
  writeWhole: (lines: string[]) => void,
  rest: Pick<EditorHandle, 'readRich' | 'writeRich' | 'asWritten' | 'cutHistory'>
): EditorHandle {
  const plan = (reply: string) => {
    const { lines, fill } = take();
    const runs = lines.map(([run]) => ({ ...run, replacement: run.text }));
    const filled = runs.filter((run) => run.text.trim());
    const replies = filledLines(reply);
    if (replies.length !== filled.length) return null;
    for (const [i, run] of filled.entries()) run.replacement = replies[i];
    return { runs, fill };
  };
  const whole = (reply: string) => reply.replace(/\r\n?/g, '\n').replace(/\n$/, '');
  return {
    ...rest,
    read: () =>
      take()
        .lines.map(([run]) => run.text)
        .join('\n'),
    normalize: (reply) =>
      plan(reply)
        ?.runs.map((run) => run.replacement)
        .join('\n') ?? whole(reply),
    write: (reply) => {
      const planned = plan(reply);
      if (planned) planned.fill(planned.runs.filter((run) => run.replacement !== run.text));
      else writeWhole(whole(reply).split('\n'));
    },
  };
}

// ───────────────────────────────── ProseMirror ──────────────────────────────

const typeName = (node: any): string => String(node.type.name).toLowerCase().replace(/[-_]/g, '');

/** The only ProseMirror nodes that carry nothing but text structure. Anything unknown is kept. */
const PM_TEXTUAL = new Set([
  'text',
  'paragraph',
  'heading',
  'blockquote',
  'bulletlist',
  'orderedlist',
  'listitem',
  'hardbreak',
]);

export function holdsNodes(doc: any): boolean {
  let found = false;
  doc.descendants?.((node: any) => {
    found ||= !PM_TEXTUAL.has(typeName(node));
    return !found;
  });
  return found;
}

export function surveyProseMirror(view: any, dispatch: (tr: any) => void): Survey {
  const lines: Run[][] = [];
  view.state.doc.descendants((node: any, pos: number) => {
    if (node.isAtom || node.type.spec.code) return false;
    if (!node.inlineContent) return true;
    const run = (at: number): Run => ({ text: '', from: at, to: at });
    let runs = [run(pos + 1)];
    node.forEach((child: any, offset: number) => {
      const end = pos + 1 + offset + child.nodeSize;
      if (child.isText) {
        const last = runs[runs.length - 1];
        last.text += child.text;
        last.to = end;
        last.format = (last.format ?? child.marks).filter((mark: any) => mark.isInSet(child.marks));
        return;
      }
      if (typeName(child) === 'hardbreak') {
        lines.push(runs);
        runs = [];
      }
      runs.push(run(end));
    });
    lines.push(runs);
    return false;
  });
  return {
    lines,
    fill: (edits) => {
      const { tr, schema } = view.state;
      for (const { from, to, replacement, format } of edits.reverse()) {
        if (replacement) tr.replaceWith(from, to, schema.text(replacement, format));
        else tr.delete(from, to);
      }
      dispatch(tr);
    },
  };
}

/** Replace the document with one plain paragraph per line. */
export function writeProseMirror(view: any, lines: string[], dispatch: (tr: any) => void): void {
  const { tr, doc, schema } = view.state;
  const { defaultType } = doc.type.contentMatch;
  const blocks = lines.map((line) => defaultType.create(null, line ? schema.text(line) : null));
  dispatch(tr.replaceWith(0, doc.content.size, blocks));
}

/** Put back a document saved as JSON, touching only the text blocks that differ. */
export function restoreProseMirror(view: any, json: string, dispatch: (tr: any) => void): void {
  const { tr, doc, schema } = view.state;
  const changed: { from: number; to: number; content: any }[] = [];
  const compare = (now: any, saved: any, start: number) => {
    if (now.eq(saved)) return;
    let sameShape = !now.inlineContent && now.childCount === saved.childCount;
    now.forEach((child: any, _: number, i: number) => {
      sameShape &&= child.sameMarkup(saved.child(i));
    });
    if (!sameShape) changed.push({ from: start, to: start + now.content.size, content: saved.content });
    else now.forEach((child: any, offset: number, i: number) => compare(child, saved.child(i), start + offset + 1));
  };
  compare(doc, schema.nodeFromJSON(JSON.parse(json)), 0);
  for (const { from, to, content } of changed.reverse()) tr.replaceWith(from, to, content);
  dispatch(tr);
}

// ─────────────────────────────────── Quill ──────────────────────────────────

/** Line formats that carry nothing but text structure. */
const QUILL_TEXTUAL = new Set(['header', 'list', 'blockquote', 'align', 'indent', 'direction']);

const isTextualLine = (attributes: Record<string, unknown> = {}) =>
  Object.keys(attributes).every((key) => QUILL_TEXTUAL.has(key)) && !String(attributes.list).endsWith('checked');

export function holdsEmbeds(ops: any[] = []): boolean {
  return ops.some((op) => typeof op.insert !== 'string' || (/^\n+$/.test(op.insert) && !isTextualLine(op.attributes)));
}

export function surveyQuill(quill: any, update: (delta: { ops: object[] }) => void): Survey {
  const lines: Run[][] = [];
  let index = 0;
  const run = (): Run => ({ text: '', from: index, to: index });
  let runs = [run()];
  for (const { insert, attributes } of quill.getContents().ops) {
    if (typeof insert !== 'string') {
      // A block embed is a whole line by itself; an inline one shares its line.
      const isBlock = quill.getLine(index)[0]?.length() === 1;
      index += 1;
      if (isBlock) runs = [run()];
      else runs.push(run());
      continue;
    }
    for (const part of insert.split(/(\n)/)) {
      index += part.length;
      if (part === '\n') {
        if (!Object.keys(attributes ?? {}).some((key) => key.startsWith('code-block'))) lines.push(runs);
        runs = [run()];
      } else if (part) {
        const last = runs[runs.length - 1];
        const own = Object.entries(attributes ?? {});
        last.format = last.text
          ? Object.fromEntries(own.filter(([key, value]) => last.format[key] === value))
          : Object.fromEntries(own);
        last.text += part;
        last.to = index;
      }
    }
  }
  return {
    lines,
    fill: (edits) => {
      const ops: object[] = [];
      let at = 0;
      for (const { from, to, replacement, format } of edits) {
        if (from > at) ops.push({ retain: from - at });
        if (replacement) ops.push({ insert: replacement, attributes: format });
        if (to > from) ops.push({ delete: to - from });
        at = to;
      }
      update({ ops });
    },
  };
}

/** Put back contents saved as JSON, replacing only text: a diff may recreate the embeds in between. */
export function restoreQuill(quill: any, json: string): void {
  const saved = JSON.parse(json);
  /** The text between line ends and embeds, which are the same in both documents. */
  const texts = (all: any[]) => {
    const found: any[][] = [[]];
    for (const op of all) {
      const parts = typeof op.insert === 'string' ? op.insert.split(/(\n)/) : [op.insert];
      for (const part of parts) {
        if (typeof part !== 'string' || part === '\n') found.push([]);
        else if (part) found[found.length - 1].push({ ...op, insert: part });
      }
    }
    return found;
  };
  /** Line ends with their formats, and embeds. */
  const between = (all: any[]) =>
    JSON.stringify(
      all.flatMap((op) =>
        (typeof op.insert === 'string' ? (op.insert.match(/\n/g) ?? []) : [op.insert]).map((end: any) => [
          end,
          op.attributes,
        ])
      )
    );
  const { ops: current } = quill.getContents();
  const before = texts(saved);
  const now = texts(current);
  if (between(saved) !== between(current)) {
    quill.setContents(saved, 'user');
    return;
  }
  const ops = now.flatMap((text, i) => {
    const length = text.reduce((sum, op) => sum + op.insert.length, 0);
    return [...before[i], ...(length ? [{ delete: length }] : []), { retain: 1 }];
  });
  quill.updateContents({ ops: ops.slice(0, -1) }, 'user');
}
