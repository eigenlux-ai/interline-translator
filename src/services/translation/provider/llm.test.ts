import { afterEach, expect, it, vi } from 'vitest';
import { endpointOf } from './llm';

afterEach(() => vi.unstubAllGlobals());

it('hands SDKs the bare base and re-adds the query on every request', async () => {
  const seen: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => (seen.push(url), new Response('{}')))
  );
  const { baseURL, fetch } = endpointOf('https://gw.example/v1?tenant=abc', []);
  expect(baseURL).toBe('https://gw.example/v1');
  await fetch!(`${baseURL}/chat/completions`, {});
  expect(seen).toEqual(['https://gw.example/v1/chat/completions?tenant=abc']);
});

it('reserves Gemini’s key and needs no wrapper without a query', () => {
  expect(endpointOf('https://g.example/v1beta?key=other', ['key'])).toEqual({ baseURL: 'https://g.example/v1beta' });
  expect(endpointOf(undefined, [])).toEqual({});
});
