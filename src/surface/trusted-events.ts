const INTERACTION_EVENTS = [
  'click',
  'input',
  'change',
  'keydown',
  'keyup',
  'pointerdown',
  'pointermove',
  'pointerup',
  'pointercancel',
  'lostpointercapture',
] as const;

function stopInteraction(event: Event): void {
  event.preventDefault();
  event.stopImmediatePropagation();
}

function currentOption(control: HTMLElement, shadowRoot: ShadowRoot, root: HTMLElement): Element | null {
  const activeId = control.getAttribute('aria-activedescendant');
  const active = activeId ? shadowRoot.getElementById(activeId) : null;
  if (active?.hasAttribute('data-combobox-option') && root.contains(active)) return active;

  const listId = control.getAttribute('aria-controls');
  let list = listId ? shadowRoot.getElementById(listId) : null;
  if (!list) {
    // A Mantine Select's portal can omit aria-controls. Its dropdown carries the input's label.
    const name = control.getAttribute('aria-label');
    const labels = control instanceof HTMLInputElement ? Array.from(control.labels ?? [], (label) => label.id) : [];
    const labelled = Array.from(root.querySelectorAll<HTMLElement>('[role="listbox"]')).filter((element) => {
      const label = element.getAttribute('aria-labelledby');
      return (name && element.getAttribute('aria-label') === name) || (label && labels.includes(label));
    });
    if (labelled.length === 1) list = labelled[0];
  }
  if (!list || !root.contains(list)) return null;
  return (
    list.querySelector('[data-combobox-option][data-combobox-selected]') ??
    list.querySelector('[data-combobox-option][data-combobox-active]')
  );
}

/** Guard page-visible controls before their React handlers or default actions run. */
export function guardSurfaceInteractions(shadowRoot: ShadowRoot, root: HTMLElement): () => void {
  let selection: { enter: KeyboardEvent; option: Element } | undefined;
  const optionClicks = new WeakSet<Event>();

  const guard = (event: Event) => {
    if (event.isTrusted) {
      if (!(event instanceof KeyboardEvent) || event.type !== 'keydown' || event.key !== 'Enter' || event.isComposing)
        return;
      const control = event.target;
      if (!(control instanceof HTMLElement) || !root.contains(control) || control.getAttribute('role') !== 'combobox')
        return;
      const option = currentOption(control, shadowRoot, root);
      if (!option) return;
      const current = (selection = { enter: event, option });
      // Native event dispatch may run microtasks between capture and bubbling.
      setTimeout(() => {
        if (selection === current) selection = undefined;
      }, 0);
      return;
    }

    // Mantine submits the active option via an internal click during Enter.
    // Accept that option once, while the original key is at React's root listener.
    if (
      event.type === 'click' &&
      selection?.option === event.target &&
      selection.enter.currentTarget === root &&
      selection.enter.defaultPrevented &&
      selection.enter.eventPhase === Event.BUBBLING_PHASE
    ) {
      selection = undefined;
      optionClicks.add(event);
      return;
    }
    stopInteraction(event);
  };
  const guardRoot = (event: Event) => {
    // The React root keeps its handlers if the host moves it out of the shadow tree.
    if (root.getRootNode() !== shadowRoot || (!event.isTrusted && !optionClicks.delete(event))) stopInteraction(event);
  };
  for (const type of INTERACTION_EVENTS) {
    shadowRoot.addEventListener(type, guard, true);
    root.addEventListener(type, guardRoot, true);
  }
  return () => {
    selection = undefined;
    for (const type of INTERACTION_EVENTS) shadowRoot.removeEventListener(type, guard, true);
  };
}
