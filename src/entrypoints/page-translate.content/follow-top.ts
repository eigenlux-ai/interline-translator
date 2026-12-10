/**
 * A sub-frame's link to the top document's page translation. The top frame is
 * the only owner of the on/off state; a sub-frame asks for its LIVE state
 * whenever it may have changed. Replies can arrive out of order, so only the
 * answer to the newest question is applied: a slow reply never undoes a later
 * change.
 */
export function followTopFrame(ask: () => Promise<boolean>, apply: (enabled: boolean) => void): () => Promise<void> {
  let latest = 0;
  return async () => {
    const id = ++latest;
    const enabled = await ask().catch(() => false);
    if (id === latest) apply(enabled);
  };
}
