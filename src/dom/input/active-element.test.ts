// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hasFocus } from './active-element';

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe('hasFocus in an iframe', () => {
  let field: HTMLInputElement;
  let parentRoot: { activeElement: Element | null };
  const frame = document.createElement('iframe');

  beforeEach(() => {
    field = document.body.appendChild(document.createElement('input'));
    field.focus();
    parentRoot = { activeElement: frame };
    vi.spyOn(frame, 'getRootNode').mockImplementation(() => parentRoot as unknown as Node);
    const parent = { frameElement: null } as unknown as Window;
    Object.defineProperty(parent, 'parent', { value: parent });
    vi.spyOn(window, 'parent', 'get').mockReturnValue(parent);
    vi.stubGlobal('frameElement', frame);
    return () => vi.unstubAllGlobals();
  });

  it('is lost when the parent page focuses something else, though the frame still reports its field', () => {
    expect(hasFocus(field)).toBe(true);
    parentRoot.activeElement = document.createElement('input');
    expect(document.activeElement).toBe(field);
    expect(hasFocus(field)).toBe(false);
  });

  it('is kept when only the window or tab loses focus', () => {
    vi.spyOn(document, 'hasFocus').mockReturnValue(false);
    expect(hasFocus(field)).toBe(true);
  });

  it('trusts the frame itself when the parent is cross-origin', () => {
    vi.stubGlobal('frameElement', null);
    parentRoot.activeElement = null;
    expect(hasFocus(field)).toBe(true);
  });
});
