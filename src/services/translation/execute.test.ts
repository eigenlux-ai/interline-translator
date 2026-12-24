import type { LanguageModel } from 'ai';
import { describe, expect, it, vi } from 'vitest';
import type { Config, PromptExpertConfig, ProviderConfig } from '@/data/models';
import { makeTestConfig } from '@/test-utils/config';
import { pageSegmentKey } from './cache/cache-key';
import { executeTranslate, resolveProvider, type ExecuteDeps } from './execute';
import { ProviderUnusableError } from './preflight';

type Generate = NonNullable<ExecuteDeps['generate']>;

/** A completion stub that returns fixed text and records its call args. */
function stubGenerate(text: string) {
  return vi.fn(async () => ({ text })) as unknown as Generate;
}
const SENTINEL_MODEL = { __mock: true } as unknown as LanguageModel;

function makeConfig(providers: ProviderConfig[], defaultProviderId?: string): Config {
  return makeTestConfig({
    providers,
    translate: { defaultProviderId, source: 'auto', target: 'zh-CN', skipLanguages: [] },
  });
}

const mtProvider: ProviderConfig = {
  id: 'google-free',
  kind: 'google-mt',
  apiKeys: [],
  model: '',
  enabled: true,
};

const llmProvider: ProviderConfig = {
  id: 'oai',
  kind: 'openai',
  apiKeys: ['sk-test'],
  model: 'gpt-4o-mini',
  enabled: true,
};

describe('resolveProvider', () => {
  it('prefers the explicit id, then default, then first enabled', () => {
    const config = makeConfig([mtProvider, llmProvider], 'google-free');
    expect(resolveProvider(config, 'oai').id).toBe('oai');
    expect(resolveProvider(config).id).toBe('google-free');
    expect(resolveProvider(makeConfig([{ ...llmProvider, enabled: true }])).id).toBe('oai');
  });

  it('throws when no provider is available', () => {
    expect(() => resolveProvider(makeConfig([]))).toThrow(/no provider configured/);
  });

  it('reports a chosen draft as unvalidated instead of falling back', () => {
    const draft = { ...llmProvider, enabled: false, draft: true };
    // explicit id or default pointing at the draft → a typed error, never Google
    expect(() => resolveProvider(makeConfig([mtProvider, draft], 'oai'), 'oai')).toThrow(/provider-unvalidated/);
    expect(() => resolveProvider(makeConfig([mtProvider, draft], 'oai'))).toThrow(/provider-unvalidated/);
    // with no choice made, a draft is still skipped in the first-usable fallback
    expect(resolveProvider(makeConfig([draft, mtProvider])).id).toBe('google-free');
  });

  it('reports a draft that failed validation, or a disabled engine, as unavailable', () => {
    const failed = { ...llmProvider, enabled: false, draft: true, validationError: 'missing-api-key' };
    expect(() => resolveProvider(makeConfig([mtProvider, failed], 'oai'))).toThrow(/provider-unavailable/);
    const disabled = { ...llmProvider, enabled: false };
    expect(() => resolveProvider(makeConfig([mtProvider, disabled]), 'oai')).toThrow(/provider-unavailable/);
    expect(() => resolveProvider(makeConfig([mtProvider, disabled], 'oai'))).toThrow(/provider-unavailable/);
  });

  it('marks the unusable-engine error as not retryable', () => {
    const draft = { ...llmProvider, enabled: false, draft: true };
    try {
      resolveProvider(makeConfig([mtProvider, draft], 'oai'));
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(ProviderUnusableError);
      expect((e as ProviderUnusableError).isRetryable).toBe(false);
      expect((e as ProviderUnusableError).reason).toBe('unvalidated');
    }
  });

  it('falls back to the first usable engine only when the chosen id no longer exists', () => {
    expect(resolveProvider(makeConfig([mtProvider], 'deleted')).id).toBe('google-free');
    expect(resolveProvider(makeConfig([mtProvider]), 'deleted').id).toBe('google-free');
  });
});

describe('executeTranslate — MT path', () => {
  it('uses the free MT fetcher and returns its text + detected source', async () => {
    const mtFetch = vi.fn(async () => ({ text: '你好', detectedSource: 'en' }));
    const config = makeConfig([mtProvider], 'google-free');
    const out = await executeTranslate({ text: 'hello', source: 'auto', target: 'zh-CN' }, config, { mtFetch });
    expect(out).toEqual({ text: '你好', detectedSource: 'en', providerId: 'google-free' });
    expect(mtFetch).toHaveBeenCalledOnce();
  });

  it('honours mode:"mt" even when an LLM provider is selected', async () => {
    const mtFetch = vi.fn(async () => ({ text: '世界', detectedSource: 'en' }));
    const config = makeConfig([llmProvider], 'oai');
    const out = await executeTranslate({ text: 'world', source: 'auto', target: 'zh-CN', mode: 'mt' }, config, {
      mtFetch,
    });
    expect(out.text).toBe('世界');
    expect(mtFetch).toHaveBeenCalledOnce();
  });
});

describe('executeTranslate — LLM path', () => {
  it('rejects an invalid custom endpoint before calling an LLM', async () => {
    const generate = stubGenerate('translated');
    const config = makeConfig([{ ...llmProvider, baseURL: 'unfinished address' }], 'oai');
    await expect(
      executeTranslate({ text: 'Test draft', source: 'auto', target: 'en' }, config, { generate })
    ).rejects.toThrow('Invalid provider base URL');
    expect(generate).not.toHaveBeenCalled();
  });

  it('resolves the model with the provider + key, then trims the output', async () => {
    const resolveModel = vi.fn(async () => SENTINEL_MODEL);
    const generate = stubGenerate('  你好世界  ');
    const config = makeConfig([llmProvider], 'oai');
    const out = await executeTranslate({ text: 'hello world', source: 'auto', target: 'zh-CN' }, config, {
      resolveModel,
      generate,
    });
    expect(out).toEqual({ text: '你好世界', providerId: 'oai' });
    expect(resolveModel).toHaveBeenCalledWith(llmProvider, 'sk-test', expect.any(Function));
    // The call received the resolved model + a system/prompt pair.
    const callArg = (generate as unknown as { mock: { calls: [Record<string, unknown>][] } }).mock.calls[0][0];
    expect(callArg.model).toBe(SENTINEL_MODEL);
    expect(typeof callArg.system).toBe('string');
    expect(String(callArg.prompt)).toContain('hello world');
  });

  it('throws when the chosen LLM provider has no API key', async () => {
    const config = makeConfig([{ ...llmProvider, apiKeys: [] }], 'oai');
    await expect(executeTranslate({ text: 'x', source: 'auto', target: 'zh-CN' }, config)).rejects.toThrow(
      /no API key/
    );
  });
});

describe('executeTranslate — cache', () => {
  it('returns a cache hit without calling the provider', async () => {
    const mtFetch = vi.fn();
    const cache = { get: vi.fn(async () => 'CACHED'), set: vi.fn(async () => {}) };
    const config = makeConfig([mtProvider], 'google-free');
    const out = await executeTranslate({ text: 'hi', source: 'auto', target: 'zh-CN' }, config, { mtFetch, cache });
    expect(out).toMatchObject({ text: 'CACHED', fromCache: true });
    expect(mtFetch).not.toHaveBeenCalled();
  });

  it('stores a miss, then serves the next identical request from cache', async () => {
    const store = new Map<string, string>();
    const cache = {
      get: async (k: string) => store.get(k),
      set: async (k: string, v: string) => void store.set(k, v),
    };
    const mtFetch = vi.fn(async () => ({ text: '你好', detectedSource: 'en' }));
    const config = makeConfig([mtProvider], 'google-free');

    const first = await executeTranslate({ text: 'hi', source: 'auto', target: 'zh-CN' }, config, { mtFetch, cache });
    expect(first.text).toBe('你好');
    expect(mtFetch).toHaveBeenCalledOnce();

    const second = await executeTranslate({ text: 'hi', source: 'auto', target: 'zh-CN' }, config, { mtFetch, cache });
    expect(second.fromCache).toBe(true);
    expect(mtFetch).toHaveBeenCalledOnce(); // not called again
  });
});

describe('executeTranslate — placeholders the engine invented', () => {
  it.each([undefined, true])('drops them from replies and cached entries (exactLayout=%s)', async (exactLayout) => {
    const entries = new Map<string, string>();
    const cache = {
      get: async (key: string) => entries.get(key),
      set: async (key: string, value: string) => void entries.set(key, value),
    };
    const generate = stubGenerate('{{0}}你好{{1}}');
    const run = () =>
      executeTranslate({ text: 'hello', source: 'auto', target: 'zh-CN', exactLayout }, makeConfig([llmProvider]), {
        resolveModel: async () => SENTINEL_MODEL,
        generate,
        cache,
      } as unknown as ExecuteDeps);
    expect((await run()).text).toBe('你好');
    expect([...entries.values()]).toEqual(['你好']);

    entries.set([...entries.keys()][0], '{{0}}你好{{1}}');
    expect(await run()).toMatchObject({ text: '你好', fromCache: true });
    expect(generate).toHaveBeenCalledTimes(1);
  });
});

describe('executeTranslate — empty input', () => {
  it('short-circuits empty text without calling a provider', async () => {
    const mtFetch = vi.fn();
    const config = makeConfig([mtProvider], 'google-free');
    const out = await executeTranslate({ text: '   ', source: 'auto', target: 'zh-CN' }, config, { mtFetch });
    expect(out.text).toBe('');
    expect(mtFetch).not.toHaveBeenCalled();
  });
});

describe('executeTranslate — cache hygiene & cancellation plumbing', () => {
  const config = makeConfig([llmProvider], 'oai');

  it('treats a cached EMPTY string as a MISS (legacy poisoned entry), then heals it', async () => {
    const store = new Map<string, string>();
    // Poison whatever key the engine derives by running once, blanking, re-running.
    const cache = {
      get: async (k: string) => store.get(k),
      set: async (k: string, v: string) => void store.set(k, v),
    };
    const deps = { resolveModel: () => SENTINEL_MODEL, generate: stubGenerate('你好'), cache };
    await executeTranslate({ text: 'hi', source: 'auto', target: 'zh-CN' }, config, deps);
    const key = [...store.keys()][0];
    store.set(key, '');

    const out = await executeTranslate({ text: 'hi', source: 'auto', target: 'zh-CN' }, config, deps);
    expect(out.fromCache).toBeUndefined(); // '' did not serve as a hit
    expect(out.text).toBe('你好');
    expect(store.get(key)).toBe('你好'); // healed
  });

  it('never writes an empty result into the cache', async () => {
    const store = new Map<string, string>();
    const cache = {
      get: async (k: string) => store.get(k),
      set: async (k: string, v: string) => void store.set(k, v),
    };
    await executeTranslate({ text: 'hi', source: 'auto', target: 'zh-CN' }, config, {
      resolveModel: () => SENTINEL_MODEL,
      generate: stubGenerate(''),
      cache,
    });
    expect(store.size).toBe(0);
  });

  it('rejects a capped completion instead of returning and caching half a translation', async () => {
    const store = new Map<string, string>();
    const cache = {
      get: async (k: string) => store.get(k),
      set: async (k: string, v: string) => void store.set(k, v),
    };
    const generate = vi.fn(async () => ({
      text: '这句话只翻到一',
      finishReason: 'length',
    })) as unknown as Generate;
    await expect(
      executeTranslate({ text: 'hi', source: 'auto', target: 'zh-CN' }, config, {
        resolveModel: () => SENTINEL_MODEL,
        generate,
        cache,
      })
    ).rejects.toThrow(/output token limit/);
    expect(store.size).toBe(0);
  });

  it('does not start a completion for a cancelled request', async () => {
    const ac = new AbortController();
    ac.abort();
    const generate = stubGenerate('ok');
    await expect(
      executeTranslate({ text: 'hi', source: 'auto', target: 'zh-CN' }, config, {
        resolveModel: () => SENTINEL_MODEL,
        generate,
        signal: ac.signal,
      })
    ).rejects.toMatchObject({ name: 'AbortError' });
    expect(generate).not.toHaveBeenCalled();
  });
});

it('preserves detected source language on a metadata cache hit', async () => {
  const mtFetch = vi.fn();
  const cache = {
    get: vi.fn(async () => 'cached'),
    getResult: vi.fn(async () => ({ text: 'cached', detectedSource: 'en' })),
    set: vi.fn(async () => {}),
  };
  const out = await executeTranslate(
    { text: 'hello', source: 'auto', target: 'zh-CN' },
    makeConfig([mtProvider], 'google-free'),
    { mtFetch, cache }
  );
  expect(out).toMatchObject({ text: 'cached', detectedSource: 'en', fromCache: true });
  expect(mtFetch).not.toHaveBeenCalled();
  expect(cache.get).not.toHaveBeenCalled();
});

it('reads the cache with the request cutoff as notBefore', async () => {
  const cutoff = Date.now() - 60_000;
  const cache = {
    get: vi.fn(async () => undefined),
    getResult: vi.fn(async () => ({ text: 'fresh', detectedSource: 'en' })),
    set: vi.fn(async () => {}),
  };
  await executeTranslate(
    { text: 'hello', source: 'auto', target: 'zh-CN', freshSince: cutoff },
    makeConfig([mtProvider], 'google-free'),
    { mtFetch: vi.fn(), cache }
  );
  expect(cache.getResult).toHaveBeenCalledWith(expect.any(String), { notBefore: cutoff });

  const plain = { get: vi.fn(async () => 'hit'), set: vi.fn(async () => {}) };
  await executeTranslate(
    { text: 'hello', source: 'auto', target: 'zh-CN', freshSince: cutoff },
    makeConfig([mtProvider], 'google-free'),
    { mtFetch: vi.fn(), cache: plain }
  );
  expect(plain.get).toHaveBeenCalledWith(expect.any(String), { notBefore: cutoff });
});

describe('page segment retry', () => {
  const run = async (expert: PromptExpertConfig, reply: (prompt: string) => string) => {
    const config = makeConfig([llmProvider], 'oai');
    config.prompt = { styles: [], siteRules: [], expert };
    const store = new Map<string, string>();
    const calls: { system: string; prompt: string }[] = [];
    const out = await executeTranslate({ text: 'one\ntwo', source: 'auto', target: 'zh-CN' }, config, {
      pageSegment: true,
      resolveModel: () => SENTINEL_MODEL,
      generate: (async (options: { system: string; prompt: string }) => {
        calls.push(options);
        return { text: reply(options.prompt) };
      }) as unknown as Generate,
      cache: { get: async (k) => store.get(k as string), set: async (k, v) => void store.set(k, v) },
    });
    const { key } = await pageSegmentKey('one\ntwo', llmProvider, 'auto', 'zh-CN', config);
    return { out: out.text, sent: calls[0], cached: store.get(key), entries: store.size };
  };

  it('ignores the single templates and lands where the next page batch looks', async () => {
    const { sent, cached, entries } = await run(
      { single: { system: 'MY SYSTEM', user: 'Politely: {text}' } },
      () => '译'
    );
    expect(sent.system).toContain('expert translator');
    expect(sent.prompt).toBe('one\ntwo');
    expect({ cached, entries }).toEqual({ cached: '译', entries: 1 });
  });

  const batch = { batch: { system: 'Keep [[{salt}#N]]. MY BATCH' } };
  it('uses the batch template, and reads the reply through its marker', async () => {
    const { out, sent, cached } = await run(batch, (prompt) => {
      const salt = /\[\[([0-9a-f]{6})#1\]\]/.exec(prompt)![1];
      return `Sure:\n[[${salt}#1]]一[[${salt}~n]]二`;
    });
    expect(sent.system).toContain('MY BATCH');
    expect(out).toBe('一\n二');
    expect(cached).toBe('一\n二');
  });

  it('takes the whole reply when the model leaves the marker out', async () => {
    expect((await run(batch, () => ' 一\n二 ')).out).toBe('一\n二');
  });
});

describe('replies that have to fit back into the draft', () => {
  const text = 'ask {{0}} and {{1}}\nend';
  const good = '问 {{0}} 和 {{1}}\n完';
  const swapped = '{{1}} 和 {{0}} 问\n完';
  const memoryCache = () => {
    const entries = new Map<string, string>();
    return {
      entries,
      get: vi.fn(async (key: string) => entries.get(key)),
      set: vi.fn(async (key: string, value: string) => void entries.set(key, value)),
    };
  };
  const engines = (reply: { text: string }) => ({
    llm: { config: makeConfig([llmProvider]), deps: { generate: vi.fn(async () => ({ ...reply })) } },
    mt: { config: makeConfig([mtProvider]), deps: { mtFetch: vi.fn(async () => ({ ...reply })) } },
  });
  const calls = (deps: object) => Object.values(deps)[0] as ReturnType<typeof vi.fn>;
  const request = { text, source: 'auto', target: 'zh-CN' };

  it.each(['llm', 'mt'] as const)('asks again after a reply that does not fit (%s)', async (kind) => {
    const cache = memoryCache();
    const reply = { text: '' };
    const { config, deps } = engines(reply)[kind];
    const run = (exactLayout?: boolean) =>
      executeTranslate({ ...request, exactLayout }, config, {
        resolveModel: async () => SENTINEL_MODEL,
        ...deps,
        cache,
      } as unknown as ExecuteDeps);
    for (const bad of ['问 {{0}}\n完', '问 {{0}} {{1}} {{1}}\n完', swapped, '问 {{0}} 和 {{1}} 完']) {
      calls(deps).mockResolvedValueOnce({ text: bad });
      expect(await run(true)).toMatchObject({ text: bad });
      expect(cache.set).not.toHaveBeenCalled();
    }
    calls(deps).mockResolvedValue({ text: good });
    expect((await run(true)).fromCache).toBeUndefined();
    expect(calls(deps)).toHaveBeenCalledTimes(5);
    expect(await run(true)).toMatchObject({ text: good, fromCache: true });
    expect(calls(deps)).toHaveBeenCalledTimes(5);
  });

  it.each(['llm', 'mt'] as const)('leaves an entry only others can use until a reply fits (%s)', async (kind) => {
    const cache = memoryCache();
    const { config, deps } = engines({ text: swapped })[kind];
    const run = (exactLayout?: boolean) =>
      executeTranslate({ ...request, exactLayout }, config, {
        resolveModel: async () => SENTINEL_MODEL,
        ...deps,
        cache,
      } as unknown as ExecuteDeps);
    await run();
    const [key] = cache.entries.keys();
    calls(deps).mockResolvedValueOnce({ text: '问 {{0}}\n完' });
    await run(true);
    expect(calls(deps)).toHaveBeenCalledTimes(2);
    expect(cache.entries.get(key)).toBe(swapped);
    expect(await run()).toMatchObject({ text: swapped, fromCache: true });
    calls(deps).mockResolvedValueOnce({ text: good });
    await run(true);
    expect(cache.entries.get(key)).toBe(good);
  });

  it('compares lines too, for a draft split only by block images', async () => {
    const cache = memoryCache();
    const mtFetch = vi.fn(async () => ({ text: '一 二' }));
    const run = (exactLayout?: boolean) =>
      executeTranslate({ ...request, text: 'one\ntwo', exactLayout }, makeConfig([mtProvider]), {
        mtFetch,
        cache,
      });
    await run(true);
    expect(cache.set).not.toHaveBeenCalled();
    await run();
    expect(await run()).toMatchObject({ text: '一 二', fromCache: true });
  });
});
