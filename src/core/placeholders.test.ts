import { describe, expect, it } from 'vitest';
import { dropInventedPlaceholders } from './placeholders';

describe('dropInventedPlaceholders', () => {
  it.each([
    ['plain text', 'Ada Lovelace', '{{0}}Ada Lovelace{{1}}', 'Ada Lovelace'],
    ['the spaced form', 'Hello', '{{ 0 }} 你好 {{ 1 }}', '你好'],
    ['a reply of nothing else', 'Hello', '{{0}}{{1}}', ''],
    ['numbers past the sent ones', 'Hello {{0}}world{{1}}', '{{2}}你好 {{0}}世界{{1}}{{3}}', '你好 {{0}}世界{{1}}'],
    ['braces the page wrote', 'Write {{0}} or {{ name }}', '写 {{0}} 或 {{ name }}', '写 {{0}} 或 {{ name }}'],
  ])('%s', (_, sent, reply, expected) => {
    expect(dropInventedPlaceholders(reply, sent)).toBe(expected);
  });
});
