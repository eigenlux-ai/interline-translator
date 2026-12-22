/**
 * @module react-app/user-click
 *
 * The in-page surface's shadow root is open, so page scripts can reach its
 * controls. Spread {@link userClicksOnly} on a control, or on a container of
 * controls, that spends quota, writes settings or opens a tab: clicks a script
 * made are stopped before any handler or default action (label activation,
 * checkbox toggling) runs. Real clicks and native keyboard activation are
 * trusted events and pass.
 *
 * Mantine's Combobox picks the highlighted option with `element.click()` from
 * its Enter handler. That one untrusted click passes while the user's own Enter
 * keydown is still being dispatched.
 */

import type { KeyboardEvent, MouseEvent } from 'react';

/** The latest Enter the user pressed inside a guarded control. */
let enter: Event | undefined;

/** An event's phase returns to NONE as soon as its dispatch ends. */
const picksOption = (event: MouseEvent) =>
  enter !== undefined &&
  enter.eventPhase !== Event.NONE &&
  (event.target as Element).closest('[role="option"]') !== null;

export const userClicksOnly = {
  onKeyDownCapture: ({ nativeEvent }: KeyboardEvent) => {
    if (nativeEvent.isTrusted && nativeEvent.key === 'Enter') enter = nativeEvent;
  },
  onClickCapture: (event: MouseEvent) => {
    if (event.nativeEvent.isTrusted || picksOption(event)) return;
    event.preventDefault();
    event.stopPropagation();
  },
};
