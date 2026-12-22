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

it('mounts inside the modal dialog around the field, where it is neither covered nor inert', () => {
  const dialog = document.body.appendChild(document.createElement('dialog'));
  let modal = true;
  const matches = dialog.matches.bind(dialog);
  vi.spyOn(dialog, 'matches').mockImplementation((s) => (s === ':modal' ? modal : matches(s)));
  const field = dialog
    .appendChild(document.createElement('div'))
    .attachShadow({ mode: 'closed' })
    .appendChild(document.createElement('textarea'));
  vi.spyOn(field, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 100, 200, 40));
  const backdropClick = vi.fn();
  dialog.addEventListener('click', backdropClick);
  // happy-dom has no popovers.
  let open = false;
  const showPopover = vi.fn(() => void (open = true));
  Object.defineProperty(HTMLElement.prototype, 'showPopover', { configurable: true, value: showPopover });
  onTestFinished(() => void Reflect.deleteProperty(HTMLElement.prototype, 'showPopover'));
  const hostMatches = Element.prototype.matches;
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, s) {
    return s === ':popover-open' ? open : hostMatches.call(this, s);
  });
  const hint = new InputHint();
  hint.spinner(field);
  const host = document.querySelector<HTMLElement>(`${PROJECT_PREFIX}-input-hint`)!;
  expect(host.parentNode).toBe(dialog);

  // In the top layer, a transformed or scrolling dialog neither offsets nor clips it.
  expect(host.getAttribute('popover')).toBe('manual');
  expect(showPopover).toHaveBeenCalledOnce();
  const undo = vi.fn();
  hint.undo(field, undo);
  expect(showPopover).toHaveBeenCalledOnce();
  expect([host.style.left, host.style.top]).toEqual(['100px', '148px']);
  host.remove(); // closes a popover
  open = false;
  hint.undo(field, undo);
  expect(host.parentNode).toBe(dialog);
  expect(showPopover).toHaveBeenCalledTimes(2);
  host.shadowRoot!.querySelector('button')!.click();
  expect(undo).toHaveBeenCalledOnce();
  expect(backdropClick).not.toHaveBeenCalled();

  modal = false;
  hint.undo(field, vi.fn());
  const plain = document.querySelector(`${PROJECT_PREFIX}-input-hint`)!;
  expect(plain.parentNode).toBe(document.body);
  expect(plain.hasAttribute('popover')).toBe(false);
  hint.hide();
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
