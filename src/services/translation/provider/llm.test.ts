import { streamText } from 'ai';
import { afterEach, expect, it, vi } from 'vitest';
import type { ProviderConfig } from '@/data/models';
import { createLlmModel, endpointOf } from './llm';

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

it.each([
  { status: 200, answers: 1 },
  { status: 429, answers: 0 },
])(
  'reports a response with status $status $answers times, keeping the query and the body',
  async ({ status, answers }) => {
    const body = 'data: {"choices":[{"index":0,"delta":{"content":"ok"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n';
    const send = vi.fn(async (_url: string) => new Response(body, { status }));
    vi.stubGlobal('fetch', send);
    const onAnswer = vi.fn();
    const provider: ProviderConfig = {
      id: 'gw',
      kind: 'openai-compatible',
      apiKeys: [],
      model: 'm',
      enabled: true,
      baseURL: 'https://gw.example/v1?tenant=abc',
    };
    const model = await createLlmModel(provider, 'k', onAnswer);
    const { textStream } = streamText({ model, prompt: 'hi', maxRetries: 0, onError: () => {} });
    let text = '';
    for await (const delta of textStream) text += delta;
    expect(onAnswer).toHaveBeenCalledTimes(answers);
    expect(send.mock.calls[0][0]).toBe('https://gw.example/v1/chat/completions?tenant=abc');
    expect(text).toBe(answers ? 'ok' : '');
  }
);
