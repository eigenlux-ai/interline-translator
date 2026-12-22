/**
 * Events a test dispatches are untrusted, like the ones a page script makes.
 * `actAsUser` marks them trusted, standing in for real input; an event passed
 * to `fromPageScript` keeps its untrusted flag, and so does a click made from a
 * keydown handler (Mantine's `option.click()`).
 */
const TYPES = ['click', 'keydown', 'pointerdown', 'pointermove', 'pointerup'];
const scripted = new WeakSet<Event>();

export function fromPageScript<T extends Event>(event: T): T {
  scripted.add(event);
  return event;
}

export function actAsUser(): () => void {
  let key: Event | undefined;
  const trust = (event: Event) => {
    if (event.type === 'keydown') key = event;
    const fromHandler = event.type === 'click' && key !== undefined && key.eventPhase !== Event.NONE;
    if (!scripted.has(event) && !fromHandler)
      Object.defineProperty(event, 'isTrusted', { configurable: true, value: true });
  };
  for (const type of TYPES) window.addEventListener(type, trust, true);
  return () => {
    for (const type of TYPES) window.removeEventListener(type, trust, true);
  };
}
