/**
 * The idle ceiling against the REAL ai-sdk stream pipeline, for every consumer
 * of a model stream: selection, page batch, single completions and subtitles. Reasoning arrives as
 * separate stream parts; it is progress for the watchdog and nothing else.
 */
import { MockLanguageModelV3 } from 'ai/test';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { executeSubtitleBatch } from '@/services/subtitles/execute';
import { SUBTITLE_LIMITS } from '@/services/subtitles/protocol';
import { dexieCache } from '@/services/translation/cache/db';
import { executeTranslate } from '@/services/translation/execute';
import { makeTestConfig } from '@/test-utils/config';
import { handleBatchStart } from './batch-server';
import { handleStart } from './server';

type StreamOptions = Parameters<MockLanguageModelV3['doStream']>[0];
type StreamResult = Awaited<ReturnType<MockLanguageModelV3['doStream']>>;
type StreamPart = StreamResult['stream'] extends ReadableStream<infer P> ? P : never;

const mocks = vi.hoisted(() => ({ model: vi.fn(), config: vi.fn(), cache: new Map<string, string>() }));
/** A scripted model, or the real provider SDKs when a test scripts `fetch` instead. */
vi.mock('@/services/translation/provider/llm', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/services/translation/provider/llm')>();
  return {
    createLlmModel: async (...args: Parameters<typeof real.createLlmModel>) =>
      mocks.model() ?? real.createLlmModel(...args),
  };
});
vi.mock('@/services/config/storage', () => ({ getConfig: async () => mocks.config() }));
vi.mock('@/services/translation/cache/db', () => ({
  dexieCache: {
    get: async (key: string | string[]) => [key].flat().flatMap((one) => mocks.cache.get(one) ?? [])[0],
    set: async (key: string, value: string) => void mocks.cache.set(key, value),
  },
}));

const config = makeTestConfig({
  providers: [{ id: 'oai', kind: 'openai', apiKeys: ['sk-test'], model: 'gpt-x', enabled: true }],
  translate: { defaultProviderId: 'oai', source: 'auto', target: 'zh-CN', skipLanguages: [] },
});

const SECOND = 1000;
const reasoningStart: StreamPart = { type: 'reasoning-start', id: 'r' };
const reasoningEnd: StreamPart = { type: 'reasoning-end', id: 'r' };
const finish: StreamPart = {
  type: 'finish',
  finishReason: { unified: 'stop', raw: 'stop' },
  usage: {
    inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
    outputTokens: { total: 1, text: 1, reasoning: undefined },
  },
};
const text = (delta: string): StreamPart[] => [
  { type: 'text-start', id: 't' },
  { type: 'text-delta', id: 't', delta },
  { type: 'text-end', id: 't' },
];

/** One upstream step: wait, then emit. The stream hangs open after the last step unless it finished. */
type Step = [delayMs: number, ...parts: StreamPart[]];
/** `marker` opens segment 1 in the batch protocols and is empty for a selection. */
type Script = (marker: string) => Step[];

/** `seconds` of steady reasoning that rehearses the marker, 1000+ characters each second. */
const reason = (marker: string, seconds: number): Step[] => [
  [0, reasoningStart],
  ...Array.from(
    { length: seconds },
    (): Step => [SECOND, { type: 'reasoning-delta', id: 'r', delta: `${marker}THOUGHT ${'x'.repeat(1000)}` }]
  ),
];

let upstreamCalls = 0;
function upstream(script: Script): void {
  mocks.model.mockReturnValue(
    new MockLanguageModelV3({
      doStream: async ({ prompt, abortSignal }: StreamOptions) => {
        upstreamCalls++;
        const salt = /\[\[([0-9a-f]+)#1\]\]/.exec(JSON.stringify(prompt))?.[1];
        const steps = script(salt ? `[[${salt}#1]]` : '');
        let timer: ReturnType<typeof setTimeout> | undefined;
        const stream = new ReadableStream<StreamPart>({
          start(controller) {
            controller.enqueue({ type: 'stream-start', warnings: [] });
            abortSignal?.addEventListener('abort', () => {
              clearTimeout(timer);
              controller.error(new DOMException('Aborted', 'AbortError'));
            });
            const next = () => {
              const step = steps.shift();
              if (!step) return;
              const [delay, ...parts] = step;
              timer = setTimeout(() => {
                parts.forEach((part) => controller.enqueue(part));
                if (parts.includes(finish)) controller.close();
                else next();
              }, delay);
            };
            next();
          },
        });
        return { stream };
      },
    })
  );
}

interface Run {
  /** Everything the consumer handed on, in order. */
  output: string[];
  error?: string;
  settled: boolean;
  cancel(): void;
}

interface Posted {
  type: string;
  delta?: string;
  text?: string;
  message?: string;
}

function overPort(start: (port: never, controllers: Map<string, AbortController>) => Promise<void>): Run {
  const controllers = new Map<string, AbortController>();
  const run: Run = { output: [], settled: false, cancel: () => controllers.get('r')?.abort() };
  const postMessage = (m: Posted) => {
    if (m.type === 'error' || m.type === 'batchError') run.error = m.message;
    const out = m.delta ?? m.text;
    if (out) run.output.push(out);
  };
  void start({ postMessage } as never, controllers).finally(() => (run.settled = true));
  return run;
}

function subtitles(): Run {
  const abort = new AbortController();
  const run: Run = { output: [], settled: false, cancel: () => abort.abort() };
  void executeSubtitleBatch({
    config: mocks.config(),
    provider: mocks.config().providers[0],
    source: 'en',
    target: 'zh-CN',
    signal: abort.signal,
    admission: { kind: 'subtitle-current' },
    items: [{ key: 'one', text: 'Hello', context: '' }],
    onItem: (_key, out) => run.output.push(out),
  })
    .catch((e: Error) => void (run.error = e.message))
    .finally(() => (run.settled = true));
  return run;
}

/** Start a run and return once the model call is open, with the fake clock still at zero. */
async function begin(start: () => Run): Promise<Run> {
  const run = start();
  while (!upstreamCalls && !run.settled) await new Promise((resolve) => setImmediate(resolve));
  return run;
}

function completion(): Run {
  const abort = new AbortController();
  const run: Run = { output: [], settled: false, cancel: () => abort.abort() };
  void executeTranslate({ ...request, text: 'Hello' }, mocks.config(), { cache: dexieCache, signal: abort.signal })
    .then((out) => void run.output.push(out.text))
    .catch((e: Error) => void (run.error = e.message))
    .finally(() => (run.settled = true));
  return run;
}

const request = { source: 'auto', target: 'zh-CN' } as const;
const paths = [
  {
    name: 'selection',
    totalMs: 900 * SECOND,
    start: () => overPort((port, controllers) => handleStart(port, 'r', { ...request, text: 'Hello' }, controllers)),
  },
  {
    name: 'page batch',
    totalMs: 900 * SECOND,
    start: () =>
      overPort((port, controllers) =>
        handleBatchStart(port, { ...request, type: 'batchStart', requestId: 'r', items: ['Hello'] }, controllers)
      ),
  },
  { name: 'single completion', totalMs: 900 * SECOND, start: completion },
  { name: 'subtitles', totalMs: SUBTITLE_LIMITS.totalExecutionMs, start: subtitles },
];

beforeEach(() => {
  // setImmediate stays real: `begin` waits on it for the cache-key digest.
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  mocks.cache.clear();
  upstreamCalls = 0;
  mocks.config.mockReturnValue(config);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe.each(paths)('$name: idle ceiling on a reasoning stream', ({ start, totalMs }) => {
  it('lets reasoning run past the idle ceiling and delivers only the translation', async () => {
    upstream((marker) => [...reason(marker, 75), [SECOND, reasoningEnd, ...text(`${marker}你好`), finish]]);
    const run = await begin(start);
    await vi.advanceTimersByTimeAsync(80 * SECOND);
    expect(run.error).toBeUndefined();
    expect(run.settled).toBe(true);
    expect(new Set(run.output)).toEqual(new Set(['你好']));
    expect([...mocks.cache.values()].every((value) => value === '你好')).toBe(true);
  });

  it('counts reasoning boundaries as progress when the reasoning itself is withheld', async () => {
    upstream((marker) => [
      [40 * SECOND, reasoningStart],
      [40 * SECOND, reasoningEnd],
      [40 * SECOND, ...text(`${marker}你好`), finish],
    ]);
    const run = await begin(start);
    await vi.advanceTimersByTimeAsync(121 * SECOND);
    expect(run.error).toBeUndefined();
    expect(new Set(run.output)).toEqual(new Set(['你好']));
  });

  it('trips after 60 s of silence when the endpoint never emits', async () => {
    upstream(() => []);
    const run = await begin(start);
    await vi.advanceTimersByTimeAsync(59 * SECOND);
    expect(run.settled).toBe(false);
    await vi.advanceTimersByTimeAsync(2 * SECOND);
    expect(run.error).toMatch(/stopped responding/);
  });

  it('waits minutes for an endpoint that answered and then thinks silently', async () => {
    upstream((marker) => [
      [SECOND, { type: 'response-metadata', id: 'response' }],
      [150 * SECOND, ...text(`${marker}你好`), finish],
    ]);
    const run = await begin(start);
    await vi.advanceTimersByTimeAsync(152 * SECOND);
    expect(run.error).toBeUndefined();
    expect(new Set(run.output)).toEqual(new Set(['你好']));
  });

  it('trips after 60 s of silence in the middle of the text', async () => {
    upstream((marker) => [
      [SECOND, { type: 'text-start', id: 't' }, { type: 'text-delta', id: 't', delta: `${marker}一半` }],
    ]);
    const run = await begin(start);
    await vi.advanceTimersByTimeAsync(60 * SECOND);
    expect(run.settled).toBe(false);
    await vi.advanceTimersByTimeAsync(2 * SECOND);
    expect(run.error).toMatch(/stopped responding/);
    expect(mocks.cache.size).toBe(0);
  });

  it('gives up on silent thinking after five minutes or the total cap, and hands nothing on', async () => {
    upstream((marker) => reason(marker, 30));
    const run = await begin(start);
    const limit = Math.min(330 * SECOND, totalMs);
    await vi.advanceTimersByTimeAsync(limit - SECOND);
    expect(run.settled).toBe(false);
    await vi.advanceTimersByTimeAsync(2 * SECOND);
    expect(run.error).toMatch(/stopped responding/);
    expect(run.output).toEqual([]);
    expect(mocks.cache.size).toBe(0);
  });

  it('still applies the total cap to endless reasoning', async () => {
    upstream((marker) => reason(marker, totalMs / SECOND + 60));
    const run = await begin(start);
    await vi.advanceTimersByTimeAsync(totalMs - SECOND);
    expect(run.settled).toBe(false);
    await vi.advanceTimersByTimeAsync(2 * SECOND);
    expect(run.error).toMatch(/stopped responding/);
    expect(run.output).toEqual([]);
  });

  it('surfaces a provider error that arrives during reasoning', async () => {
    upstream((marker) => [
      ...reason(marker, 5),
      [SECOND, { type: 'error', error: new Error('429 rate limited') }, finish],
    ]);
    const run = await begin(start);
    await vi.advanceTimersByTimeAsync(10 * SECOND);
    expect(run.error).toMatch(/rate limited/);
    expect(run.output).toEqual([]);
  });

  it('a cancel during reasoning ends the call without a timeout error', async () => {
    upstream((marker) => reason(marker, 75));
    const run = await begin(start);
    await vi.advanceTimersByTimeAsync(5 * SECOND);
    run.cancel();
    await vi.advanceTimersByTimeAsync(SECOND);
    expect(run.settled).toBe(true);
    expect(run.error ?? '').not.toMatch(/timed out/);
    expect(run.output).toEqual([]);
  });
});

type HttpScript = (marker: string) => [delayMs: number, bytes: string][];
const sse = (data: unknown) => `data: ${JSON.stringify(data)}\n\n`;
const engines = {
  'openai-compatible': (content: string) =>
    sse({ id: 'c', model: 'm', choices: [{ index: 0, delta: { content }, finish_reason: null }] }) +
    sse({ id: 'c', model: 'm', choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] }) +
    'data: [DONE]\n\n',
  google: (text: string) =>
    sse({ candidates: [{ index: 0, content: { role: 'model', parts: [{ text }] }, finishReason: 'STOP' }] }),
} as const;
type Engine = keyof typeof engines;

/** An HTTP endpoint behind the real provider SDK: headers after `headersMs` (never, if undefined), then the bytes. */
function endpoint(kind: Engine, headersMs: number | undefined, script: HttpScript, status = 200): void {
  mocks.model.mockReturnValue(undefined);
  mocks.config.mockReturnValue({
    ...config,
    providers: [{ ...config.providers[0], kind, baseURL: 'http://engine.test/v1' }],
  });
  vi.stubGlobal('fetch', (_url: string, init: RequestInit) => {
    upstreamCalls++;
    const salt = /\[\[([0-9a-f]+)#1\]\]/.exec(String(init.body))?.[1];
    const steps = script(salt ? `[[${salt}#1]]` : '');
    const signal = init.signal!;
    return new Promise<Response>((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason));
      if (headersMs === undefined) return;
      setTimeout(() => {
        const body = new ReadableStream<Uint8Array>({
          start(controller) {
            signal.addEventListener('abort', () => controller.error(signal.reason));
            let at = 0;
            steps.forEach(([delay, bytes], i) => {
              setTimeout(
                () => {
                  if (signal.aborted) return;
                  controller.enqueue(new TextEncoder().encode(bytes));
                  if (i === steps.length - 1) controller.close();
                },
                (at += delay)
              );
            });
          },
        });
        resolve(new Response(body, { status, headers: { 'Content-Type': 'text/event-stream' } }));
      }, headersMs);
    });
  });
}

const kinds = Object.keys(engines) as Engine[];
describe.each(paths.flatMap((path) => kinds.map((kind) => ({ ...path, kind }))))(
  '$name over HTTP ($kind)',
  ({ start, totalMs, kind }) => {
    it('gives an engine minutes once its response has arrived, before any event', async () => {
      endpoint(kind, 50 * SECOND, (marker) => [[75 * SECOND, engines[kind](`${marker}你好`)]]);
      const run = await begin(start);
      await vi.advanceTimersByTimeAsync(127 * SECOND);
      expect(run.error).toBeUndefined();
      expect(new Set(run.output)).toEqual(new Set(['你好']));
    });

    it('still trips after 60 s when no response arrives', async () => {
      endpoint(kind, undefined, () => []);
      const run = await begin(start);
      await vi.advanceTimersByTimeAsync(59 * SECOND);
      expect(run.settled).toBe(false);
      await vi.advanceTimersByTimeAsync(2 * SECOND);
      expect(run.error).toMatch(/stopped responding/);
    });

    it('does not let keep-alive comments extend the wait', async () => {
      endpoint(kind, SECOND, () => Array.from({ length: 100 }, () => [10 * SECOND, ': PROCESSING\n\n']));
      const run = await begin(start);
      const limit = Math.min(301 * SECOND, totalMs);
      await vi.advanceTimersByTimeAsync(limit - SECOND);
      expect(run.settled).toBe(false);
      await vi.advanceTimersByTimeAsync(2 * SECOND);
      expect(run.error).toMatch(/stopped responding/);
    });
  }
);

/** Firefox: `fetch` is silent until the first body byte, as `endpoint` is without headers. */
describe.each(paths)('$name in Firefox', ({ start, totalMs }) => {
  it.each([
    ['reasoning on', { params: { reasoning: true } }, 300],
    ['a model that always reasons', { model: 'deepseek-r1' }, 300],
    ['a model that always reasons, turned down', { model: 'deepseek-r1', params: { reasoning: false } }, 300],
    ['reasoning off', { params: { reasoning: false } }, 60],
    ['reasoning not chosen', {}, 60],
  ])('waits for the first byte by the engine: %s', async (_name, engine, seconds) => {
    vi.stubEnv('FIREFOX', 'true');
    endpoint('openai-compatible', undefined, () => []);
    const base = mocks.config();
    mocks.config.mockReturnValue({ ...base, providers: [{ ...base.providers[0], ...engine }] });
    const run = await begin(start);
    await vi.advanceTimersByTimeAsync(Math.min(seconds * SECOND, totalMs) - SECOND);
    expect(run.settled).toBe(false);
    await vi.advanceTimersByTimeAsync(2 * SECOND);
    expect(run.error).toMatch(/stopped responding/);
  });
});

it('other browsers do not wait longer for an engine with reasoning on', async () => {
  endpoint('openai-compatible', undefined, () => []);
  const base = mocks.config();
  mocks.config.mockReturnValue({ ...base, providers: [{ ...base.providers[0], params: { reasoning: true } }] });
  const run = await begin(paths[0].start);
  await vi.advanceTimersByTimeAsync(61 * SECOND);
  expect(run.error).toMatch(/stopped responding/);
});

it('one engine answering does not extend another request', async () => {
  const [selection] = paths;
  endpoint('openai-compatible', undefined, () => []);
  const wedged = await begin(selection.start);
  upstreamCalls = 0;
  endpoint('openai-compatible', SECOND, () => []);
  const answered = await begin(() =>
    overPort((port, controllers) => handleStart(port, 'r', { ...request, text: 'Other' }, controllers))
  );
  await vi.advanceTimersByTimeAsync(62 * SECOND);
  expect(wedged.error).toMatch(/stopped responding/);
  expect(answered.settled).toBe(false);
  answered.cancel();
  await vi.advanceTimersByTimeAsync(SECOND);
});
