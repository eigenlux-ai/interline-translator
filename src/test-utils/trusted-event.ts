/** Stand in for browser-dispatched input in happy-dom tests. */
export function trustedEvent<T extends Event>(event: T): T {
  Object.defineProperty(event, 'isTrusted', { value: true });
  return event;
}
