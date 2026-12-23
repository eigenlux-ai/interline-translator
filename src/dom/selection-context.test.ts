// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DATA_OMNI } from '@/constants';
import { selectionNeighbors } from './selection-context';

function selectIn(el: Element, start = 0, end?: number): Selection {
  const node = el.firstChild!;
  const r = document.createRange();
  r.setStart(node, start);
  r.setEnd(node, end ?? node.textContent?.length ?? 0);
  const sel = window.getSelection()!;
  sel.removeAllRanges();
  sel.addRange(r);
  return sel;
}

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('selectionNeighbors', () => {
  it('returns the previous and next paragraph texts', () => {
    document.body.innerHTML = '<p id="a">Before text.</p><p id="b">The selected one.</p><p id="c">After text.</p>';
    const sel = selectIn(document.getElementById('b')!);
    expect(selectionNeighbors(sel)).toEqual(['Before text.', 'After text.']);
  });

  it('handles edges: first/last paragraph yields one neighbor', () => {
    document.body.innerHTML = '<p id="a">Only one.</p><p id="b">Follower.</p>';
    expect(selectionNeighbors(selectIn(document.getElementById('a')!))).toEqual(['Follower.']);
    expect(selectionNeighbors(selectIn(document.getElementById('b')!))).toEqual(['Only one.']);
  });

  it('strips our injected translation from neighbor text (translated pages must not feed translation back)', () => {
    document.body.innerHTML = `<p>Original neighbor.<span ${DATA_OMNI.translated}="1">邻居译文</span></p><p id="b">Sel.</p>`;
    expect(selectionNeighbors(selectIn(document.getElementById('b')!))).toEqual(['Original neighbor.']);
  });

  it('caps each neighbor and skips empty siblings', () => {
    document.body.innerHTML = `<p>${'x'.repeat(500)}</p><p id="b">Sel.</p><p>   </p>`;
    const out = selectionNeighbors(selectIn(document.getElementById('b')!));
    expect(out).toHaveLength(1);
    expect(out[0]).toHaveLength(240);
  });

  it('a long selection is its own context — no neighbors attached', () => {
    document.body.innerHTML = `<p>Prev.</p><p id="b">${'long '.repeat(300)}</p>`;
    expect(selectionNeighbors(selectIn(document.getElementById('b')!))).toEqual([]);
  });

  it('climbs past inline wrappers to the containing block', () => {
    document.body.innerHTML = '<p>Prev.</p><p id="b"><em><strong id="t">deep</strong></em></p><p>Next.</p>';
    const sel = selectIn(document.getElementById('t')!);
    expect(selectionNeighbors(sel)).toEqual(['Prev.', 'Next.']);
  });

  it('leaves out neighbor text the page does not render', () => {
    document.body.innerHTML =
      '<div>Shown<script>code()</script><style>.a{}</style><span hidden>attr</span>' +
      '<span style="display:none">css</span><details><summary>Question</summary><p>Folded</p></details></div>' +
      '<p id="b">Sel.</p>';
    expect(selectionNeighbors(selectIn(document.getElementById('b')!))).toEqual(['Shown Question']);
  });

  it.each([
    ['a script', '<script>code()</script>'],
    ['a hidden block', '<p style="display:none">secret</p>'],
    ['our own translation', `<div ${DATA_OMNI.translated}="">译文</div>`],
  ])('yields nothing for a sibling that is %s', (_, sibling) => {
    document.body.innerHTML = `${sibling}<p id="b">Sel.</p><p>Next.</p>`;
    expect(selectionNeighbors(selectIn(document.getElementById('b')!))).toEqual(['Next.']);
  });

  it('leaves out a neighbor that holds a draft', () => {
    document.body.innerHTML =
      '<div><div contenteditable="true">draft</div></div><p id="b">Sel.</p><div contenteditable="">draft</div>';
    expect(selectionNeighbors(selectIn(document.getElementById('b')!))).toEqual([]);
  });

  it('puts neighbor blocks and preformatted text on one line', () => {
    document.body.innerHTML =
      '<ul><li>One</li><li>Two</li></ul><p id="b">Sel.</p><pre style="white-space: pre">a\n    b</pre>';
    expect(selectionNeighbors(selectIn(document.getElementById('b')!))).toEqual(['One Two', 'a b']);
  });

  it('stops reading a huge sibling once the cap is reached', () => {
    document.body.innerHTML = `<p id="b">Sel.</p><div>${'<p>0123456789</p>'.repeat(2000)}</div>`;
    const sel = selectIn(document.getElementById('b')!);
    const styles = vi.spyOn(window, 'getComputedStyle');
    const out = selectionNeighbors(sel);
    const reads = styles.mock.calls.length;
    styles.mockRestore();
    expect(out[0]).toHaveLength(240);
    expect(out[0].startsWith('0123456789 0123456789')).toBe(true);
    expect(reads).toBeLessThan(200);
  });
});
