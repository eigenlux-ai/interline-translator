/**
 * @module core/placeholders
 *
 * What a reply may do with `{{n}}` placeholders. It never adds one the sent text
 * did not have. A reply that has to fit back around them (`exactLayout`) keeps
 * the same lines, each with the same placeholders in the same order. The editor
 * applies that before writing, the background before caching. No DOM here.
 */

export const PLACEHOLDER = /\{\{(\d+)\}\}/;

/** Also the spaced form engines rewrite it to: `{{ 0 }}`. */
const ANY_PLACEHOLDER = /\{\{\s*(\d+)\s*\}\}/g;

/**
 * Remove the `{{n}}` tokens an engine invented: ones `sent` never contained. In
 * a batch, a model copies the pattern of neighbouring segments onto plain text
 * (`Ada Lovelace` → `{{0}}Ada Lovelace{{1}}`). A token the page itself wrote (a
 * template tutorial) is in `sent`, so it stays.
 *
 * Page, selection and draft translations share cache entries, so the background
 * applies this to whatever it stores, and to entries stored before it did.
 */
export function dropInventedPlaceholders(reply: string, sent: string): string {
  const known = new Set(Array.from(sent.matchAll(ANY_PLACEHOLDER), (m) => Number(m[1])));
  return reply.replace(ANY_PLACEHOLDER, (token, n) => (known.has(Number(n)) ? token : '')).trim();
}

export const filledLines = (text: string) => text.split(/\r\n?|\n/).filter((line) => line.trim());

/**
 * The reply's text runs per line, or null unless each placeholder is exactly
 * where it was. `runCounts` holds the runs on each line of the original.
 */
export function alignReply(runCounts: number[], reply: string): string[][] | null {
  const replies = filledLines(reply);
  if (replies.length !== runCounts.length) return null;
  let n = 0;
  const aligned: string[][] = [];
  for (const [i, line] of replies.entries()) {
    const parts = line.split(PLACEHOLDER); // text, number, text, number, … text
    const runs = parts.filter((_, at) => at % 2 === 0);
    const numbers = parts.filter((_, at) => at % 2 === 1);
    if (runs.length !== runCounts[i] || !numbers.every((id) => Number(id) === n++)) return null;
    if (!runs.some((run) => run.trim())) return null;
    aligned.push(runs);
  }
  return aligned;
}

/** Does `reply` fit back into the document that `sent` was read from? */
export function fitsLayout(sent: string, reply: string): boolean {
  const runCounts = filledLines(sent).map((line) => (line.split(PLACEHOLDER).length + 1) / 2);
  return alignReply(runCounts, reply) !== null;
}
