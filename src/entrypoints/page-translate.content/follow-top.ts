/**
 * A sub-frame's link to the top document's page translation. The top frame is
 * the only owner of the state; a sub-frame asks for its LIVE state whenever it
 * may have changed. Replies can arrive out of order, so only the answer to the
 * newest question is applied: a slow reply never undoes a later change. A
 * failed question applies `fallback`.
 */
export function followTopFrame<T>(ask: () => Promise<T>, apply: (state: T) => void, fallback: T): () => Promise<void> {
  let latest = 0;
  return async () => {
    const id = ++latest;
    const state = await ask().catch(() => fallback);
    if (id === latest) apply(state);
  };
}
