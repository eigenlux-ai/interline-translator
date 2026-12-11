import { expect, it } from 'vitest';
import { appendQuery, splitBaseURL, withoutQuery } from './provider-endpoint';

it('splits the path base from its query, dropping reserved names and the fragment', () => {
  const { base, query } = splitBaseURL('https://gw.example/v1/?tenant=abc&key=secret#x', ['key']);
  expect(base).toBe('https://gw.example/v1');
  expect(query.toString()).toBe('tenant=abc');
  expect(splitBaseURL('http://localhost:11434/v1').query.toString()).toBe('');
});

it('puts the query after the endpoint path; parameters the request carries win', () => {
  const query = new URLSearchParams('tenant=abc&alt=json');
  expect(appendQuery('https://gw.example/v1/chat/completions', query)).toBe(
    'https://gw.example/v1/chat/completions?tenant=abc&alt=json'
  );
  expect(appendQuery('https://gw.example/v1/x:stream?alt=sse', query)).toBe(
    'https://gw.example/v1/x:stream?alt=sse&tenant=abc'
  );
  expect(appendQuery('https://gw.example/v1/models', new URLSearchParams())).toBe('https://gw.example/v1/models');
});

it('drops the query for exports without secrets', () => {
  expect(withoutQuery('https://gw.example/v1?subscription-key=s')).toBe('https://gw.example/v1');
  expect(withoutQuery('https://gw.example/v1')).toBe('https://gw.example/v1');
});

it('drops the query of an address that does not parse yet (a draft being typed)', () => {
  expect(withoutQuery('gw.example/v1?subscription-key=s')).toBe('gw.example/v1');
});

it('keeps every value of a repeated parameter', () => {
  expect(appendQuery('https://gw.example/v1/chat', new URLSearchParams('scope=a&scope=b'))).toBe(
    'https://gw.example/v1/chat?scope=a&scope=b'
  );
});
