/**
 * @module dom/input/typist
 *
 * Type over the selection of a contenteditable, through the browser's own
 * editing path. Firefox announces an extension's `execCommand` with
 * beforeinput; other browsers send none, so the host is asked here until a
 * native event shows up. That first native event is a duplicate, and stops
 * before it reaches the host.
 */

/** `cancelled`: the host prevented beforeinput, to refuse the edit or to make it itself. */
export type TypeOutcome = 'typed' | 'cancelled' | 'failed';

/** `ask`: announce edits the browser does not announce. */
export function typist(el: HTMLElement, ask = true): (text: string) => TypeOutcome {
  const doc = el.ownerDocument;
  const win = doc.defaultView!;
  let native = !ask;
  return (text) => {
    const asked = !native;
    if (asked) {
      const inputType = text ? 'insertText' : 'deleteContentBackward';
      const init = { bubbles: true, cancelable: true, composed: true, inputType, data: text || null };
      const target = win.getSelection()?.focusNode ?? el;
      if (!target.dispatchEvent(new InputEvent('beforeinput', init))) return 'cancelled';
    }
    let announced: Event | undefined;
    const onBeforeInput = (event: Event) => {
      if (!event.isTrusted) return;
      native = true;
      announced = event;
      if (asked) event.stopImmediatePropagation();
    };
    win.addEventListener('beforeinput', onBeforeInput, true);
    try {
      const done = doc.execCommand(text ? 'insertText' : 'delete', false, text);
      if (announced?.defaultPrevented) return 'cancelled';
      return done ? 'typed' : 'failed';
    } finally {
      win.removeEventListener('beforeinput', onBeforeInput, true);
    }
  };
}
