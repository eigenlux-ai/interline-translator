// @vitest-environment happy-dom
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { DATA_OMNI, PROJECT_PREFIX } from '@/constants';
import { syncUiLocale } from '@/i18n';
import { m } from '@/paraglide/messages.js';
import { InputHint } from './indicator';

afterEach(() => {
  document.body.innerHTML = '';
  syncUiLocale('en', 'en');
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('InputHint spinner', () => {
  it('keeps the petal geometry inside its own shadow root, not the host document', () => {
    // Regression: the spinner was built against `document`, so its `<use>`
    // layers (inside the hint's shadow root) referenced an id they cannot see
    // across the boundary — the spinner rendered as a blank square.
    const anchor = document.createElement('textarea');
    document.body.appendChild(anchor);
    const hint = new InputHint();
    hint.spinner(anchor);

    const shadow = document.querySelector(`${PROJECT_PREFIX}-input-hint`)!.shadowRoot!;
    expect(document.querySelectorAll(`[${DATA_OMNI.petalDefs}]`).length).toBe(0);
    const id = shadow.querySelector('use')!.getAttribute('href')!;
    expect(shadow.querySelector(`${id}[d]`)).not.toBeNull();

    hint.hide();
    expect(document.querySelector(`[${DATA_OMNI.petalDefs}]`)).toBeNull();
  });
});

it('keeps one status region, announces only the latest visible state and clears it on Undo or hide', () => {
  vi.useFakeTimers();
  const anchor = document.createElement('textarea');
  document.body.append(anchor);
  const hint = new InputHint();
  hint.spinner(anchor);
  const host = document.querySelector(`${PROJECT_PREFIX}-input-hint`)!;
  const shadow = host.shadowRoot!;
  const status = shadow.querySelector('[role="status"]')!;
  expect(status.textContent).toBe('');
  expect(shadow.querySelector('.pill')?.getAttribute('aria-hidden')).toBe('true');
  vi.advanceTimersByTime(50);
  expect(status.textContent).toBe(m.common_translating());

  hint.spinner(anchor);
  hint.fail(anchor);
  expect(shadow.querySelector('[role="status"]')).toBe(status);
  expect(status.textContent).toBe('');
  vi.advanceTimersByTime(2000);
  expect(host.isConnected).toBe(true);
  expect(status.textContent).toBe(m.input_failed());
  expect(shadow.querySelector('.fail')?.getAttribute('aria-hidden')).toBe('true');

  hint.fail(anchor);
  hint.undo(anchor, vi.fn());
  vi.advanceTimersByTime(50);
  expect(status.textContent).toBe('');
  const undo = shadow.querySelector('button')!;
  expect(undo.closest('[aria-hidden="true"]')).toBeNull();
  expect(undo.querySelector('[aria-hidden="true"]')?.textContent).toBe('↩');
  expect(undo.textContent).toContain(m.input_undo());

  hint.spinner(anchor);
  hint.hide();
  vi.advanceTimersByTime(50);
  expect(status.textContent).toBe('');
  expect(host.isConnected).toBe(false);
});

it('dismisses the pill only when a scroller around the field moves it, and Undo itself on expiry', () => {
  vi.useFakeTimers();
  const pane = document.body.appendChild(document.createElement('div'));
  const card = pane.appendChild(document.createElement('div'));
  const field = card.attachShadow({ mode: 'open' }).appendChild(document.createElement('textarea'));
  const unrelated = document.body.appendChild(document.createElement('div'));
  const hint = new InputHint();
  const pill = () => document.querySelector(`${PROJECT_PREFIX}-input-hint`);
  for (const scroller of [pane, document]) {
    const end = vi.fn();
    hint.undo(field, vi.fn(), end);
    for (const still of [field, unrelated]) {
      still.dispatchEvent(new Event('scroll'));
      expect(pill()).not.toBeNull();
    }
    scroller.dispatchEvent(new Event('scroll'));
    expect(pill()).toBeNull();
    expect(end).not.toHaveBeenCalled();
    vi.advanceTimersByTime(4500);
    expect(end).toHaveBeenCalledOnce();
  }
});

it('mounts outside an editable <body> and re-attaches a host the page removed', () => {
  document.body.contentEditable = 'true';
  document.body.textContent = 'draft';
  const hint = new InputHint();
  try {
    hint.spinner(document.body);
    expect(document.body.innerHTML).toBe('draft');
    const host = document.querySelector(`${PROJECT_PREFIX}-input-hint`)!;
    expect(host.isConnected).toBe(true);
    host.remove();
    hint.undo(document.body, vi.fn());
    expect(document.querySelector(`${PROJECT_PREFIX}-input-hint`)?.shadowRoot?.querySelector('button')).toBeTruthy();
    expect(document.body.innerHTML).toBe('draft');
  } finally {
    hint.hide();
    document.body.removeAttribute('contenteditable');
  }
});

/** happy-dom has neither modal dialogs nor popovers. Tracks the top layer, lowest first. */
function fakeTopLayer() {
  const layer: Element[] = [];
  const leave = (el: Element) => {
    if (layer.includes(el)) layer.splice(layer.indexOf(el), 1);
  };
  const define = (type: typeof HTMLElement, name: string, value: (this: HTMLElement) => void) => {
    const own = Object.getOwnPropertyDescriptor(type.prototype, name);
    Object.defineProperty(type.prototype, name, { configurable: true, value });
    onTestFinished(() => {
      if (own) Object.defineProperty(type.prototype, name, own);
      else Reflect.deleteProperty(type.prototype, name);
    });
  };
  define(HTMLElement, 'showPopover', function () {
    if (layer.includes(this)) throw new Error('already open');
    layer.push(this);
  });
  define(HTMLElement, 'hidePopover', function () {
    leave(this);
  });
  define(HTMLDialogElement, 'showModal', function () {
    this.setAttribute('open', '');
    layer.push(this);
  });
  // The browser fires `close` in a later task.
  define(HTMLDialogElement, 'close', function () {
    this.removeAttribute('open');
    leave(this);
  });
  const matches = Element.prototype.matches;
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, s) {
    if (s === ':modal' || s === ':popover-open') return this.isConnected && layer.includes(this);
    return matches.call(this, s);
  });
  return { layer, leave };
}

const openDialog = () => {
  const dialog = document.body.appendChild(document.createElement('dialog'));
  dialog.showModal();
  return dialog;
};

it('mounts inside the modal dialog around the field, where it is neither covered nor inert', () => {
  const { layer, leave } = fakeTopLayer();
  const dialog = openDialog();
  const field = dialog
    .appendChild(document.createElement('div'))
    .attachShadow({ mode: 'closed' })
    .appendChild(document.createElement('textarea'));
  vi.spyOn(field, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 100, 200, 40));
  const backdropClick = vi.fn();
  dialog.addEventListener('click', backdropClick);
  const hint = new InputHint();
  hint.spinner(field);
  const host = document.querySelector<HTMLElement>(`${PROJECT_PREFIX}-input-hint`)!;
  expect(host.parentNode).toBe(dialog);

  // In the top layer, a transformed or scrolling dialog neither offsets nor clips it.
  expect(host.getAttribute('popover')).toBe('manual');
  expect(layer).toEqual([dialog, host]);
  const undo = vi.fn();
  hint.undo(field, undo);
  expect(layer).toEqual([dialog, host]);
  expect([host.style.left, host.style.top]).toEqual(['100px', '148px']);
  host.remove(); // closes a popover
  leave(host);
  hint.undo(field, undo);
  expect(host.parentNode).toBe(dialog);
  expect(layer).toEqual([dialog, host]);
  host.shadowRoot!.querySelector('button')!.click();
  expect(undo).toHaveBeenCalledOnce();
  expect(backdropClick).not.toHaveBeenCalled();

  leave(dialog);
  hint.undo(field, vi.fn());
  const plain = document.querySelector(`${PROJECT_PREFIX}-input-hint`)!;
  expect(plain.parentNode).toBe(document.body);
  expect(plain.hasAttribute('popover')).toBe(false);
  hint.hide();
});

describe('InputHint when its dialog closes', () => {
  function setup() {
    const top = fakeTopLayer();
    const dialog = openDialog();
    const field = dialog.appendChild(document.createElement('textarea'));
    field.focus();
    const hint = new InputHint();
    onTestFinished(() => hint.hide());
    const host = () => document.querySelector<HTMLElement>(`${PROJECT_PREFIX}-input-hint`);
    return { ...top, dialog, field, hint, host };
  }

  it('drops the pill but lets Undo expire as usual', () => {
    vi.useFakeTimers();
    const { dialog, field, hint, host } = setup();
    const end = vi.fn();
    hint.undo(field, vi.fn(), end);
    dialog.append(document.createElement('div'));
    dialog.lastElementChild!.dispatchEvent(new Event('close', { bubbles: true }));
    expect(host()).not.toBeNull(); // a component's own event, not the dialog's
    dialog.close();
    dialog.dispatchEvent(new Event('close'));
    expect(host()).toBeNull();
    expect(end).not.toHaveBeenCalled();
    vi.advanceTimersByTime(4500);
    expect(end).toHaveBeenCalledOnce();
  });

  it('stays above the dialog when it reopened before the close event, and with every new state', () => {
    const { layer, dialog, field, hint, host } = setup();
    const reopen = () => {
      dialog.close();
      dialog.showModal();
      expect(layer).toEqual([host(), dialog]);
    };
    hint.spinner(field);
    reopen();
    hint.undo(field, vi.fn());
    expect(layer).toEqual([dialog, host()]);
    reopen();
    dialog.dispatchEvent(new Event('close'));
    expect(layer).toEqual([dialog, host()]);
  });

  it('stays below another modal dialog that has the focus', () => {
    const { layer, dialog, field, hint, host } = setup();
    hint.spinner(field);
    const other = openDialog();
    other.appendChild(document.createElement('button')).focus();
    hint.fail(field);
    expect(layer).toEqual([dialog, host(), other]);
    hint.hide();
    hint.fail(field);
    expect(layer.at(-1)).toBe(other);
  });

  it('stops listening once the pill is gone', () => {
    const { dialog, field, hint } = setup();
    const added = vi.spyOn(dialog, 'addEventListener');
    const removed = vi.spyOn(dialog, 'removeEventListener');
    hint.spinner(field);
    hint.undo(field, vi.fn());
    hint.hide();
    expect(added).toHaveBeenCalled();
    expect(removed).toHaveBeenCalledTimes(added.mock.calls.length);
  });
});

describe('InputHint placement', () => {
  function place(hit: Document['elementFromPoint'], rect = new DOMRect(100, 100, 400, 200)) {
    const field = document.body.appendChild(document.createElement('textarea'));
    vi.spyOn(field, 'getBoundingClientRect').mockReturnValue(rect);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(160);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(32);
    vi.spyOn(document, 'elementFromPoint').mockImplementation(hit);
    const hint = new InputHint();
    onTestFinished(() => hint.hide());
    hint.undo(field, vi.fn());
    const host = document.querySelector<HTMLElement>(`${PROJECT_PREFIX}-input-hint`)!;
    return [host.style.left, host.style.top];
  }

  it('stays below the field when clear', () => {
    expect(place(() => null)).toEqual(['100px', '308px']);
  });

  it('stays below inside a control that wraps the field', () => {
    const label = document.body.appendChild(document.createElement('label'));
    const hit = () => {
      label.append(document.querySelector('textarea')!);
      return label;
    };
    expect(place(hit)).toEqual(['100px', '308px']);
  });

  it('moves above when just a corner would cover the Send button', () => {
    const send = document.body.appendChild(document.createElement('button'));
    const icon = send.appendChild(document.createElement('span'));
    expect(place((x, y) => (x < 110 && y > 330 ? icon : null))).toEqual(['100px', '60px']);
  });

  it('moves inside at the inline end when controls block both edges of the field', () => {
    const send = document.createElement('div');
    send.setAttribute('role', 'button');
    const link = document.createElement('a');
    link.href = '#';
    expect(place((x, y) => (y > 300 && x > 250 ? send : y < 100 && Math.abs(x - 180) < 5 ? link : null))).toEqual([
      '334px',
      '262px',
    ]);
  });

  it('finds a button in an open shadow root at the centre of the pill', () => {
    const host = document.body.appendChild(document.createElement('div'));
    const root = host.attachShadow({ mode: 'open' });
    const button = root.appendChild(document.createElement('button'));
    root.elementFromPoint = (x, y) => (Math.abs(x - 180) < 5 && Math.abs(y - 324) < 5 ? button : null);
    expect(place(() => host)).toEqual(['100px', '60px']);
  });

  it('falls back to the visible bottom left in RTL even if all three places are blocked', () => {
    syncUiLocale('ar', 'ar');
    const control = document.createElement('input');
    const rect = new DOMRect(-50, 100, 400, window.innerHeight);
    expect(place(() => control, rect)).toEqual(['6px', `${window.innerHeight - 38}px`]);
  });
});

it('clamps the translated pill to the viewport and aligns its start edge in RTL', () => {
  const anchor = document.createElement('input');
  document.body.append(anchor);
  vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(new DOMRect(window.innerWidth - 40, 40, 20, 20));
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(160);
  const hint = new InputHint();
  hint.spinner(anchor);
  const host = document.querySelector<HTMLElement>(`${PROJECT_PREFIX}-input-hint`)!;
  expect(host.dir).toBe('ltr');
  expect(host.style.left).toBe(`${window.innerWidth - 160}px`);

  syncUiLocale('ar', 'ar');
  hint.fail(anchor);
  expect(host.dir).toBe('rtl');
  expect(host.lang).toBe('ar');
  expect(host.style.left).toBe(`${window.innerWidth - 180}px`);
  hint.hide();
});

it('draws the two-pixel Undo focus ring inside the button with the contrast-tested ink in both schemes', () => {
  const anchor = document.createElement('input');
  document.body.append(anchor);
  const hint = new InputHint();
  hint.undo(anchor, vi.fn());
  const css = document.querySelector(`${PROJECT_PREFIX}-input-hint`)!.shadowRoot!.querySelector('style')!.textContent;
  expect(css).toMatch(/\.undo:hover, \.undo:focus-visible\s*\{\s*color: #A73522/i);
  expect(css).toMatch(/:host\(\.dark\) \.undo:hover, :host\(\.dark\) \.undo:focus-visible\s*\{\s*color: #F28B76/i);
  expect(css).toMatch(/\.undo:focus-visible\s*\{\s*outline: 2px solid currentColor;\s*outline-offset: -2px/i);
  hint.hide();
});

it('passes unrelated releases and clears the pending Enter release on window blur', () => {
  const draft = document.createElement('input');
  document.body.append(draft);
  const hint = new InputHint();
  hint.undo(draft, vi.fn());
  hint.focusUndo();
  const undo = document.querySelector(`${PROJECT_PREFIX}-input-hint`)!.shadowRoot!.querySelector('button')!;
  const down = new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, composed: true });
  Object.defineProperty(down, 'isTrusted', { value: true });
  undo.dispatchEvent(down);
  undo.click();
  const onRelease = vi.fn();
  draft.addEventListener('keyup', onRelease);
  const release = (key: string, code: string) => {
    const up = new KeyboardEvent('keyup', { key, code, bubbles: true, cancelable: true });
    Object.defineProperty(up, 'isTrusted', { value: true });
    return draft.dispatchEvent(up);
  };
  expect(release('Shift', 'ShiftLeft')).toBe(true);
  expect(release('Enter', 'NumpadEnter')).toBe(true);
  window.dispatchEvent(new Event('blur'));
  expect(release('Enter', 'Enter')).toBe(true);
  expect(onRelease).toHaveBeenCalledTimes(3);
});
