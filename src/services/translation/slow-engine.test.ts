/** The Validate button and the page overview against a slow engine, over the real provider SDK. */
import { fakeBrowser } from 'wxt/testing/fake-browser';
import type { Browser } from '#imports';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProviderConfig } from '@/data/models';
import { makeTestConfig } from '@/test-utils/config';
import { sharedAdmission } from './admission';
import { summarizePageForSender, validateProvider } from './impl';

const readConfig = vi.hoisted(() => vi.fn());
const cache = vi.hoisted(() => new Map<string, { value: string; at: number }>());
vi.mock('@/services/config/storage', () => ({ getConfig: readConfig }));
vi.mock('./cache/db', () => ({
  dexieCache: {
    get: async (key: string, { notBefore = 0 } = {}) => {
      const entry = cache.get(key);
      return entry && entry.at >= notBefore ? entry.value : undefined;
    },
    set: async (key: string, value: string) => void cache.set(key, { value, at: Date.now() }),
  },
}));

const SECOND = 1000;
const provider: ProviderConfig = {
  id: 'slow',
  kind: 'openai-compatible',
  model: 'm',
  apiKeys: ['k'],
  enabled: true,
  baseURL: 'http://engine.test/v1',
};
const chunk = (delta: object, finish_reason: string | null = null) =>
  `data: ${JSON.stringify({ id: 'c', model: 'm', choices: [{ index: 0, delta, finish_reason }] })}\n\n`;
const reply = (content: string) => `${chunk({ content }, 'stop')}data: [DONE]\n\n`;

let calls = 0;
/** Headers after `headersMs` (never, if undefined), then `bytes` after `bodyMs` more (never, if undefined). */
function engine(headersMs?: number, bodyMs?: number, bytes = reply('ok'), type = 'text/event-stream'): void {
  vi.stubGlobal('fetch', (_url: string, { signal }: { signal: AbortSignal }) => {
    calls++;
    return new Promise<Response>((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason));
      if (headersMs === undefined) return;
      setTimeout(() => {
        const body = new ReadableStream<Uint8Array>({
          start(controller) {
            signal.addEventListener('abort', () => controller.error(signal.reason));
            if (bodyMs === undefined) return;
            setTimeout(() => {
              if (signal.aborted) return;
              controller.enqueue(new TextEncoder().encode(bytes));
              controller.close();
            }, bodyMs);
          },
        });
        resolve(new Response(body, { headers: { 'Content-Type': type } }));
      }, headersMs);
    });
  });
}

/** Start a call; returns once its request is out (or it settled), with the fake clock still at zero. */
async function begin<T>(call: () => Promise<T>) {
  const run: { value?: T; settled: boolean } = { settled: false };
  void call().then((value) => Object.assign(run, { value, settled: true }));
  while (!calls && !run.settled) await new Promise((resolve) => setImmediate(resolve));
  return run;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  calls = 0;
  cache.clear();
  readConfig.mockResolvedValue(
    makeTestConfig({ providers: [provider], translate: { defaultProviderId: 'slow', target: 'zh-CN' } as never })
  );
});
afterEach(() => {
  expect(sharedAdmission.activeCount).toBe(0);
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('validateProvider', () => {
  const timeout = { ok: false, errorCode: 'timeout', error: 'The engine took too long to respond.' };

  it('passes a model that answers and then thinks for most of a minute', async () => {
    engine(14 * SECOND, 40 * SECOND);
    const run = await begin(() => validateProvider(provider));
    await vi.advanceTimersByTimeAsync(55 * SECOND);
    expect(run.value).toEqual({ ok: true, sample: 'ok' });
  });

  it('gives an endpoint that never answers 15 s', async () => {
    engine();
    const run = await begin(() => validateProvider(provider));
    await vi.advanceTimersByTimeAsync(14 * SECOND);
    expect(run.settled).toBe(false);
    await vi.advanceTimersByTimeAsync(SECOND);
    expect(run.value).toEqual(timeout);
  });

  it.each([
    ['thinks silently', undefined],
    ['reasons aloud', chunk({ reasoning_content: 'hmm' })],
  ])('gives an engine that answered 60 s in total, even one that %s', async (_name, bytes) => {
    engine(10 * SECOND, bytes ? 45 * SECOND : undefined, bytes);
    if (bytes) {
      // Keep the stream open after the reasoning part.
      const open = globalThis.fetch;
      vi.stubGlobal('fetch', async (...args: Parameters<typeof fetch>) => {
        const reader = (await open(...args)).body!.getReader();
        const signal = args[1]!.signal!;
        return new Response(
          new ReadableStream({
            async start(controller) {
              signal.addEventListener('abort', () => controller.error(signal.reason));
              controller.enqueue((await reader.read()).value);
            },
          })
        );
      });
    }
    const run = await begin(() => validateProvider(provider));
    await vi.advanceTimersByTimeAsync(59 * SECOND);
    expect(run.settled).toBe(false);
    await vi.advanceTimersByTimeAsync(SECOND);
    expect(run.value).toEqual(timeout);
  });

  it.each([
    [true, 60],
    [false, 15],
  ])('in Firefox, where an answer shows with its first byte: reasoning %s waits %s s', async (reasoning, limit) => {
    vi.stubEnv('FIREFOX', 'true');
    engine();
    const run = await begin(() => validateProvider({ ...provider, params: { reasoning } }));
    await vi.advanceTimersByTimeAsync((limit - 1) * SECOND);
    expect(run.settled).toBe(false);
    await vi.advanceTimersByTimeAsync(SECOND);
    expect(run.value).toEqual(timeout);
  });

  it('fails an engine that ignores streaming, as translations with it would', async () => {
    const body = JSON.stringify({ choices: [{ index: 0, message: { content: 'ok' }, finish_reason: 'stop' }] });
    engine(0, 0, body, 'application/json');
    const run = await begin(() => validateProvider(provider));
    await vi.advanceTimersByTimeAsync(SECOND);
    expect(run.value).toMatchObject({ ok: false });
  });
});

describe('summarizePageForSender', () => {
  const sender = {
    id: fakeBrowser.runtime.id,
    url: 'https://example.test/',
    frameId: 0,
    tab: { id: 1 } as Browser.tabs.Tab,
  };
  const summarize = (request: { text?: string; freshSince?: number } = {}) =>
    summarizePageForSender({ text: 'A page.', target: 'zh-CN', ...request }, sender);

  it('asks the engine once for an unchanged page, and again to re-translate or for other text', async () => {
    let n = 0;
    const ask = async (request?: Parameters<typeof summarize>[0]) => {
      engine(0, 0, reply(`overview ${++n}`));
      calls = 0;
      const run = await begin(() => summarize(request));
      await vi.advanceTimersByTimeAsync(SECOND);
      return [run.value, calls];
    };
    expect(await ask()).toEqual(['overview 1', 1]);
    expect(await ask()).toEqual(['overview 1', 0]);
    expect(await ask({ freshSince: Date.now() })).toEqual(['overview 3', 1]);
    expect(await ask()).toEqual(['overview 3', 0]);
    expect(await ask({ text: 'Another page.' })).toEqual(['overview 5', 1]);
  });

  it('does not keep an overview that was cut short', async () => {
    engine(0, 0, chunk({ content: 'half' }, 'length'));
    const run = await begin(summarize);
    await vi.advanceTimersByTimeAsync(SECOND);
    expect(run.value).toBe('half');
    expect(cache.size).toBe(0);
  });

  it('waits for an engine that answered and thinks', async () => {
    engine(50 * SECOND, 65 * SECOND, reply('overview'));
    const run = await begin(summarize);
    await vi.advanceTimersByTimeAsync(116 * SECOND);
    expect(run.value).toBe('overview');
  });

  it('in Firefox, gives a reasoning engine the whole 120 s to show its answer', async () => {
    vi.stubEnv('FIREFOX', 'true');
    const config = await readConfig();
    readConfig.mockResolvedValue({ ...config, providers: [{ ...provider, params: { reasoning: true } }] });
    engine();
    const run = await begin(summarize);
    await vi.advanceTimersByTimeAsync(119 * SECOND);
    expect(run.settled).toBe(false);
    await vi.advanceTimersByTimeAsync(SECOND);
    expect(run.value).toBe('');
  });

  it.each([
    ['60 s without an answer', undefined, 60],
    ['120 s in total', 1, 120],
  ])('gives up after %s', async (_name, headers, limit) => {
    engine(headers && headers * SECOND);
    const run = await begin(summarize);
    await vi.advanceTimersByTimeAsync((limit - 1) * SECOND);
    expect(run.settled).toBe(false);
    await vi.advanceTimersByTimeAsync(SECOND);
    expect(run.value).toBe('');
  });
});
