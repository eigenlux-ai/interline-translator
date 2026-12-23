/**
 * @module core/placeholders
 *
 * The rule for a reply that has to fit back around `{{n}}` placeholders: the
 * same lines, each with the same placeholders in the same order. The editor
 * applies it before writing, the background before caching. No DOM here.
 */

export const PLACEHOLDER = /\{\{(\d+)\}\}/;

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
