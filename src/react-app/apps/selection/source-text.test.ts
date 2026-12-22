// @vitest-environment happy-dom
import { afterEach, expect, it } from 'vitest';
import { DATA_OMNI } from '@/constants';
import { selectionSourceText } from './source-text';

const page = document.createElement('main');
// eslint-disable-next-line no-restricted-syntax -- host-page content (what the user selects), not surface UI
document.body.appendChild(page);
afterEach(() => page.replaceChildren());

function select(html: string, build: (range: Range) => void = (range) => range.selectNodeContents(page)) {
  page.innerHTML = html;
  const range = document.createRange();
  build(range);
  return { rangeCount: 1, getRangeAt: () => range } as unknown as Selection;
}

it.each([
  ['paragraphs', '<p>First one ends</p><p>Second begins</p>', 'First one ends\nSecond begins'],
  ['list items', '<ul>\n  <li>One</li>\n  <li>Two</li>\n</ul>', 'One\nTwo'],
  ['line breaks', 'One<br>Two<br><br>Three', 'One\nTwo\n\nThree'],
  ['a trailing <br>', '<p>One<br></p><p>Two</p>', 'One\nTwo'],
  ['text beside a block', 'Intro <div>Block</div> outro', 'Intro\nBlock\noutro'],
])('separates %s', (_, html, text) => {
  expect(selectionSourceText(select(html))).toBe(text);
});

it('keeps inline runs together and folds source formatting', () => {
  expect(selectionSourceText(select('<p>Read\n    <b>this</b> <i>now</i>, plea<u>se</u>.</p>'))).toBe(
    'Read this now, please.'
  );
});

it('keeps the line breaks of preformatted text', () => {
  expect(selectionSourceText(select('<div style="white-space: pre-wrap">a\n  b</div><p>c</p>'))).toBe('a\n  b\nc');
});

it('drops text the page does not render, and our own translations', () => {
  const html =
    '<p>Shown</p><script>code()</script><style>.a{}</style><noscript>n</noscript>' +
    '<p hidden>attr</p><p style="display:none">css</p><span style="visibility:hidden">invisible</span>' +
    '<span class="sr-only">reader</span><select><option>choice</option></select>' +
    '<details><summary>Question</summary><p>Folded answer</p></details>' +
    `<p>Source<span ${DATA_OMNI.translated}="">译文</span></p>`;
  expect(selectionSourceText(select(html))).toBe('Shown\nQuestion\nSource');
});

it('clips the first and last text node, and ignores a block the selection only touches', () => {
  const partial = select('<p>Hello world</p><p>Second line</p><p>Third</p>', (range) => {
    range.setStart(page.children[0].firstChild!, 6);
    range.setEnd(page.children[2].firstChild!, 0);
  });
  expect(selectionSourceText(partial)).toBe('world\nSecond line');
  const single = select('<p>Hello world</p>', (range) => {
    range.setStart(page.children[0].firstChild!, 0);
    range.setEnd(page.children[0].firstChild!, 5);
  });
  expect(selectionSourceText(single)).toBe('Hello');
});

it('still reads a selection made inside one of our translations', () => {
  const inside = select(`<p>Source <span ${DATA_OMNI.translated}="">译文<b>内容</b></span></p>`, (range) =>
    range.selectNodeContents(page.querySelector('span')!)
  );
  expect(selectionSourceText(inside)).toBe('译文内容');
});

it('stops reading once the text exceeds the limit', () => {
  const text = selectionSourceText(select('<p>0123456789</p>'.repeat(50)), 20);
  expect(text.length).toBeGreaterThan(20);
  expect(text.length).toBeLessThan(50);
});
