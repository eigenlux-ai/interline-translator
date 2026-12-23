import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sharedAdmission } from '@/services/translation/admission';
import { makeTestConfig } from '@/test-utils/config';
import { executeSubtitleBatch, type SubtitleExecution } from './execute';

const mocks = vi.hoisted(() => ({ stream: vi.fn(), mt: vi.fn() }));
vi.mock('ai', () => ({ streamText: mocks.stream }));
vi.mock('@/services/translation/provider/mt', () => ({ googleFreeTranslate: mocks.mt }));
vi.mock('@/services/translation/provider/llm', () => ({ createLlmModel: async () => ({}) }));

const input = (kind = 'openai'): SubtitleExecution => {
  const config = makeTestConfig();
  config.providers[0] = {
    ...config.providers[0],
    kind: kind as (typeof config.providers)[0]['kind'],
    apiKeys: ['secret'],
  };
  return {
    config,
    provider: config.providers[0],
    source: 'en',
    target: 'zh-CN',
    signal: new AbortController().signal,
    admission: { kind: 'subtitle-current' },
    items: [
      { key: 'one', text: 'Hello', context: 'explicit first' },
      { key: 'two', text: 'World', context: 'explicit second' },
    ],
  };
};
beforeEach(() => {
  mocks.stream.mockReset();
  mocks.mt.mockReset();
});
describe('subtitle actual execution', () => {
  it.each(['openai', 'google-mt'])('omits a cue cancelled before provider admission (%s)', async (kind) => {
    const value = input(kind);
    const cue = new AbortController();
    value.items[0].signal = cue.signal;
    let ready = false;
    value.admission.canStart = () => ready;
    mocks.mt.mockResolvedValue({ text: '世界' });
    mocks.stream.mockImplementation((options) => {
      expect(options.system).not.toContain('explicit first');
      expect(options.system).toContain('explicit second');
      const salt = options.prompt.match(/\[\[([a-f0-9]+)#1\]\]/)[1];
      return {
        finishReason: Promise.resolve('stop'),
        fullStream: (async function* () {
          yield { type: 'text-delta', text: `[[${salt}#1]]世界` };
        })(),
      };
    });
    const result = executeSubtitleBatch(value);
    expect(sharedAdmission.pendingCount).toBeGreaterThan(0);
    cue.abort();
    ready = true;
    sharedAdmission.notify();
    await expect(result).resolves.toEqual(new Map([['two', '世界']]));
    if (kind === 'google-mt') {
      expect(mocks.mt).toHaveBeenCalledExactlyOnceWith('World', 'en', 'zh-CN', undefined, expect.any(AbortSignal));
    } else expect(mocks.stream).toHaveBeenCalledOnce();
  });

  it('uses the existing marker parser, keeps explicit per-cue context, and returns only completed outputs', async () => {
    mocks.stream.mockImplementation((options) => {
      const salt = options.prompt.match(/\[\[([a-f0-9]+)#1\]\]/)[1];
      expect(options.maxRetries).toBe(0);
      expect(options.system).toContain('explicit first');
      expect(options.system).toContain('explicit second');
      return {
        finishReason: Promise.resolve('stop'),
        fullStream: (async function* () {
          yield { type: 'text-delta', text: `[[${salt}#1]]你好` };
        })(),
      };
    });
    expect(await executeSubtitleBatch(input())).toEqual(new Map([['one', '你好']]));
    expect(sharedAdmission.activeCount).toBe(0);
  });
  it.each([
    ['none by default: the provider may count reasoning towards it', undefined, undefined],
    ['the one the user set, small', 1000, 1000],
    ['the one the user set, large', 20_000, 20_000],
  ])('sends an output token limit: %s', async (_name, configured, sent) => {
    mocks.stream.mockImplementation(() => ({
      finishReason: Promise.resolve('stop'),
      fullStream: (async function* () {})(),
    }));
    const value = input();
    if (configured) value.provider.params = { maxOutputTokens: configured };
    await executeSubtitleBatch(value);
    expect(mocks.stream.mock.calls[0][0].maxOutputTokens).toBe(sent);
  });
  it('bounds a runaway answer without a token limit', async () => {
    mocks.stream.mockImplementation(() => ({
      finishReason: Promise.resolve('stop'),
      fullStream: (async function* () {
        for (;;) yield { type: 'text-delta', text: 'x'.repeat(1000) };
      })(),
    }));
    await expect(executeSubtitleBatch(input())).rejects.toThrow('exceeds budget');
    expect(mocks.stream.mock.calls[0][0].abortSignal.aborted).toBe(true);
  });
  it('rejects partial output from a failed or capped upstream instead of returning success', async () => {
    mocks.stream.mockImplementation((_options) => ({
      finishReason: Promise.resolve('length'),
      fullStream: (async function* () {
        yield { type: 'text-delta', text: 'partial' };
      })(),
    }));
    await expect(executeSubtitleBatch(input())).rejects.toThrow(/token limit/);
    mocks.stream.mockImplementation((options) => {
      options.onError({ error: new Error('upstream failed') });
      return { finishReason: Promise.resolve('error'), fullStream: (async function* () {})() };
    });
    await expect(executeSubtitleBatch(input())).rejects.toThrow('upstream failed');
    expect(sharedAdmission.activeCount).toBe(0);
  });
  it('admits MT fanout per actual request, never as a parent batch holding a slot', async () => {
    let active = 0,
      peak = 0;
    mocks.mt.mockImplementation(async (text: string) => {
      active++;
      peak = Math.max(peak, active);
      await new Promise((r) => setTimeout(r, 1));
      active--;
      return { text: `translated:${text}` };
    });
    const value = input('google-mt');
    value.items = Array.from({ length: 12 }, (_, index) => ({ key: String(index), text: String(index), context: '' }));
    const results = await executeSubtitleBatch(value);
    expect(results.size).toBe(12);
    expect(peak).toBeLessThanOrEqual(6);
    expect(sharedAdmission.activeCount).toBe(0);
    expect(sharedAdmission.pendingCount).toBe(0);
  });
});
