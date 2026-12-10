import { expect, it, vi } from 'vitest';
import { trustedEvent } from '@/test-utils/trusted-event';
import { guardSurfaceInteractions } from './trusted-events';

const init = { bubbles: true, cancelable: true, composed: true };

function surface() {
  const shadow = document.createElement('div').attachShadow({ mode: 'open' });
  const root = document.createElement('div');
  const button = document.createElement('button');
  root.append(button);
  shadow.append(root);
  guardSurfaceInteractions(shadow, root);
  return { shadow, root, button };
}

it.each(['click', 'change', 'keydown', 'pointerup'])('rejects untrusted %s before the control sees it', (type) => {
  const { button } = surface();
  const received = vi.fn();
  button.addEventListener(type, received);
  expect(button.dispatchEvent(new Event(type, init))).toBe(false);
  expect(received).not.toHaveBeenCalled();
});

it('lets trusted input reach the control while it is mounted in its surface', () => {
  const { root, button } = surface();
  const received = vi.fn();
  button.addEventListener('click', received);
  expect(button.dispatchEvent(trustedEvent(new MouseEvent('click', init)))).toBe(true);
  root.remove();
  expect(button.dispatchEvent(trustedEvent(new MouseEvent('click', init)))).toBe(false);
  expect(received).toHaveBeenCalledOnce();
});

it.each(['aria-activedescendant="one"', 'aria-controls="options"', 'aria-label="Choice"'])(
  'lets the combobox submit its option during a trusted Enter handler (%s)',
  (association) => {
    const { root } = surface();
    root.innerHTML = `<input role="combobox" ${association}>
    <div id="options" role="listbox" aria-label="Choice">
      <div role="option" data-combobox-option data-combobox-active>Current</div>
      <div id="one" role="option" data-combobox-option data-combobox-selected>One</div>
    </div>`;
    const control = root.querySelector('input')!;
    const option = root.querySelector('#one')!;
    const selected = vi.fn();
    option.addEventListener('click', selected);
    root.addEventListener('keydown', (event) => {
      event.preventDefault();
      option.dispatchEvent(new MouseEvent('click', init));
    });
    control.dispatchEvent(trustedEvent(new KeyboardEvent('keydown', { ...init, key: 'Enter' })));
    expect(selected).toHaveBeenCalledOnce();
    expect(option.dispatchEvent(new MouseEvent('click', init))).toBe(false);
  }
);
