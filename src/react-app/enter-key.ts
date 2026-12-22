import type { KeyboardEvent } from 'react';

/**
 * Enter as "submit this field". The Enter that commits an IME composition is
 * not one: it reports `isComposing`, or in Safari, which ends the composition
 * before the keydown, only the legacy `keyCode` 229.
 */
export function isSubmitEnter({ key, keyCode, nativeEvent }: KeyboardEvent): boolean {
  return key === 'Enter' && !nativeEvent.isComposing && keyCode !== 229;
}
