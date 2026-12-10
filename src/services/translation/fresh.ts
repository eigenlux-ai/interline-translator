/**
 * @module services/translation/fresh
 *
 * Re-translate cutoff (`TranslateRequest.freshSince`) as the cache layer's
 * `notBefore`. A content script supplies the value, so it is validated here
 * once for every background read path. BACKGROUND-ONLY.
 */

/**
 * The cutoff to read the cache with, or undefined (an ordinary read).
 * Only a finite, positive time that is not ahead of this clock counts. A
 * future value is DROPPED rather than clamped to now: clamping would move the
 * cutoff forward on every read, so a translation written a moment ago would
 * miss again on the next one.
 */
export function notBeforeOf(value: unknown, now = Date.now()): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= now ? value : undefined;
}
