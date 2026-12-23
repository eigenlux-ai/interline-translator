import { fakeBrowser } from 'wxt/testing/fake-browser';
import { createProxyService } from '@webext-core/proxy-service';
import type { Browser } from '#imports';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sendMessage } from '@/core/messaging';
import { getModelsService, registerModelsService } from '@/core/rpc/provider-models';
import type { ProviderConfig } from '@/data/models';
import { registerConfigGateway } from './config/gateway';
import { defaultConfig } from './config/schema';
import { getConfig, setConfig } from './config/storage';
import { fetchJson } from './request';
import { clearSubtitleCache } from './subtitles/cache';
import { registerSubtitleServer } from './subtitles/server';
import { cacheStats, clearPageCache, countRemovedBy, getCachePolicy, sweepExpired } from './translation/cache/db';
import { registerCacheServer } from './translation/cache/server';
import { getTranslationService, TRANSLATION_SERVICE_KEY } from './translation/contract';
import { executeTranslate } from './translation/execute';
import { registerTranslationService, translateInputForSender } from './translation/impl';

const generate = vi.hoisted(() => vi.fn());
vi.mock('./request', () => ({ fetchJson: vi.fn() }));
vi.mock('./translation/provider/llm', () => ({ createLlmModel: async () => ({}) }));
vi.mock('./translation/execute', () => ({ executeTranslate: vi.fn(), completeText: generate }));
vi.mock('./translation/cache/db', () => ({
  dexieCache: { get: vi.fn(async () => undefined), set: vi.fn(async () => {}) },
  cacheStats: vi.fn(),
  clearPageCache: vi.fn(),
  setCachePolicy: vi.fn(),
  getCachePolicy: vi.fn(),
  countRemovedBy: vi.fn(async () => 7),
  sweepExpired: vi.fn(async () => 0),
}));
vi.mock('./subtitles/cache', () => ({ clearSubtitleCache: vi.fn() }));
vi.mock('./subtitles/manager', () => ({
  SubtitleRequestManager: class {
    refresh() {}
  },
}));

type Listener = Parameters<typeof fakeBrowser.runtime.onMessage.addListener>[0];
let sender: Browser.runtime.MessageSender;

beforeEach(() => {
  vi.clearAllMocks();
  sender = { id: fakeBrowser.runtime.id, url: fakeBrowser.runtime.getURL('options.html') };
  const listeners: Listener[] = [];
  vi.spyOn(fakeBrowser.runtime.onMessage, 'addListener').mockImplementation((listener) => {
    listeners.push(listener);
  });
  vi.spyOn(fakeBrowser.runtime.onConnect, 'addListener').mockImplementation(() => {});
  // Model Chromium's callback-only receiver contract: a Promise return value
  // cannot keep this channel open. Exercise the real callers and listeners.
  vi.spyOn(fakeBrowser.runtime, 'sendMessage').mockImplementation((...args: unknown[]) => {
    const message = args[0];
    const callback = args.at(-1) as (reply: unknown) => void;
    let open = true;
    let replied = false;
    let keepAlive = false;
    const respond = (reply: unknown) => {
      if (!open || replied) return;
      replied = true;
      callback(reply);
    };
    for (const listener of listeners) {
      const result: unknown = listener(message, sender, respond);
      expect(result).not.toBeInstanceOf(Promise);
      if (result === true) keepAlive = true;
    }
    open = keepAlive;
    if (!keepAlive && !replied) callback(undefined);
    return Promise.resolve();
  });
  vi.mocked(clearSubtitleCache).mockResolvedValue(undefined);
  vi.mocked(clearPageCache).mockResolvedValue(undefined);
  vi.mocked(cacheStats).mockResolvedValue({ page: 1, subtitle: 2 });
  vi.mocked(executeTranslate).mockResolvedValue({ text: 'Translated fixture', providerId: 'fixture' });
  registerConfigGateway();
  registerTranslationService();
  registerSubtitleServer();
  registerCacheServer();
  registerModelsService();
});
afterEach(() => vi.restoreAllMocks());

it('delivers all four asynchronous replies through the callback transport', async () => {
  const base = defaultConfig();
  const next = structuredClone(base);
  next.appearance.colorScheme = 'dark';
  await expect(setConfig(next, base)).resolves.toBeUndefined();
  expect((await getConfig()).appearance.colorScheme).toBe('dark');
  await expect(getTranslationService().translate({ text: 'Hello', source: 'auto', target: 'en' })).resolves.toEqual({
    text: 'Translated fixture',
    providerId: 'fixture',
  });
  await expect(sendMessage('exportSubtitleDiagnostics', undefined)).resolves.toEqual({ version: 1, events: [] });
  await expect(sendMessage('getCacheStats', undefined)).resolves.toEqual({ page: 1, subtitle: 2 });
});

it('preserves the browser-supplied translation owner and rejects foreign senders', async () => {
  const tab = await fakeBrowser.tabs.create({ url: 'https://example.test/editor' });
  sender = { id: fakeBrowser.runtime.id, tab, url: tab.url, documentId: 'fixture-document' };
  await getTranslationService().translate({ text: 'Hello', source: 'auto', target: 'en' });
  expect(executeTranslate).toHaveBeenCalledWith(
    expect.anything(),
    expect.anything(),
    expect.objectContaining({
      admission: expect.objectContaining({ owner: `${tab.id}:fixture-document`, kind: 'interactive' }),
    })
  );
  sender = { ...sender, id: 'foreign-extension' };
  await expect(getTranslationService().translate({ text: 'Hello', source: 'auto', target: 'en' })).rejects.toThrow(
    'Unauthorized'
  );
  expect(executeTranslate).toHaveBeenCalledOnce();
});

it.each(['reader.example.test', 'editor.example.test'])('enforces a never rule for either host (%s)', async (host) => {
  const base = await getConfig();
  const config = structuredClone(base);
  config.siteControl.rules.push({ pattern: host, mode: 'never' });
  await setConfig(config, base);
  const tab = await fakeBrowser.tabs.create({ url: 'https://reader.example.test/article' });
  sender = {
    id: fakeBrowser.runtime.id,
    tab,
    frameId: 1,
    url: 'about:srcdoc',
    origin: 'https://editor.example.test',
  };
  await expect(sendMessage('getInputContext', undefined)).resolves.toEqual({
    hosts: ['reader.example.test', 'editor.example.test'],
  });
  await expect(getTranslationService().translate({ text: 'Test draft', source: 'auto', target: 'en' })).rejects.toThrow(
    'Input translation is unavailable for this site'
  );
  expect(executeTranslate).not.toHaveBeenCalled();
});

/** The top frame's content script, through the callback transport, as webext-core frames its replies. */
function answerTopFrame(site: () => string | null) {
  return vi.spyOn(fakeBrowser.tabs, 'sendMessage').mockImplementation(((...args: unknown[]) => {
    const message = args[1] as { type?: string };
    const callback = args.at(-1) as (reply: unknown) => void;
    callback(message.type === 'getTopSite' ? { res: site() } : undefined);
    return Promise.resolve();
  }) as never);
}

it.each([
  [[], 'editor.example.test'],
  [['mail.example.test'], null],
  [['editor.example.test'], null],
])('gates an editor in an about:blank popup by the site its top frame names (never: %j)', async (never, domain) => {
  const base = await getConfig();
  const config = structuredClone(base);
  for (const pattern of never) config.siteControl.rules.push({ pattern, mode: 'never' });
  await setConfig(config, base);
  const ask = answerTopFrame(() => 'mail.example.test');
  const tab = await fakeBrowser.tabs.create({ url: 'about:blank' });
  sender = { id: fakeBrowser.runtime.id, tab, frameId: 2, url: 'https://editor.example.test/compose' };
  await expect(sendMessage('getInputContext', undefined)).resolves.toEqual({
    hosts: ['mail.example.test', 'editor.example.test'],
  });
  expect(ask).toHaveBeenCalledWith(
    tab.id,
    expect.objectContaining({ type: 'getTopSite' }),
    { frameId: 0 },
    expect.any(Function)
  );
  const result = getTranslationService().translate({ text: 'Draft', source: 'auto', target: 'en' });
  if (domain) {
    await expect(result).resolves.toMatchObject({ text: 'Translated fixture' });
    expect(vi.mocked(executeTranslate).mock.calls[0]?.[0].context?.domain).toBe(domain);
  } else {
    await expect(result).rejects.toThrow('Input translation is unavailable for this site');
    expect(executeTranslate).not.toHaveBeenCalled();
  }
});

it('drops a draft whose request ended while the top frame was asked', async () => {
  const controller = new AbortController();
  answerTopFrame(() => {
    controller.abort();
    return 'mail.example.test';
  });
  const tab = await fakeBrowser.tabs.create({ url: 'about:blank' });
  const popupFrame = { id: fakeBrowser.runtime.id, tab, frameId: 2, url: 'https://editor.example.test/compose' };
  await expect(
    translateInputForSender({ text: 'Draft', source: 'auto', target: 'en' }, popupFrame, controller.signal)
  ).rejects.toThrow();
  expect(executeTranslate).not.toHaveBeenCalled();
});

it('drops a draft whose request ends while a stalled top frame is asked', async () => {
  const controller = new AbortController();
  // A top frame stuck in a modal dialog never answers.
  vi.spyOn(fakeBrowser.tabs, 'sendMessage').mockImplementation((() => new Promise(() => {})) as never);
  const tab = await fakeBrowser.tabs.create({ url: 'about:blank' });
  const popupFrame = { id: fakeBrowser.runtime.id, tab, frameId: 2, url: 'https://editor.example.test/compose' };
  const pending = translateInputForSender(
    { text: 'Draft', source: 'auto', target: 'en' },
    popupFrame,
    controller.signal
  );
  controller.abort(new Error('cancelled'));
  await expect(pending).rejects.toThrow();
  expect(executeTranslate).not.toHaveBeenCalled();
});

it('keeps settings and maintenance operations inaccessible to content senders', async () => {
  sender = { id: fakeBrowser.runtime.id, url: 'https://example.test/editor' };
  const base = defaultConfig();
  const next = { ...base, providers: [] };
  await expect(setConfig(next, base)).rejects.toThrow('Configuration could not be saved');
  await expect(sendMessage('exportSubtitleDiagnostics', undefined)).rejects.toThrow('Unauthorized');
  expect((await getConfig()).providers).toEqual(base.providers);
});

it('relays asynchronous failures and allows subsequent requests to succeed', async () => {
  vi.mocked(clearSubtitleCache).mockRejectedValueOnce(new Error('Cache unavailable'));
  await expect(sendMessage('clearTranslationCache', 'subtitle')).rejects.toThrow('Cache unavailable');
  await expect(sendMessage('clearTranslationCache', 'subtitle')).resolves.toEqual({ page: 1, subtitle: 2 });
  // Non-retryable failure: prove the original error reaches the caller.
  vi.mocked(executeTranslate).mockRejectedValueOnce(Object.assign(new Error('Invalid API key'), { status: 401 }));
  await expect(getTranslationService().translate({ text: 'Fail', source: 'auto', target: 'en' })).rejects.toThrow(
    'Invalid API key'
  );
  // Provider errors carry the request and response; only name and message leave the background.
  const detailed = Object.assign(new Error('Invalid API key', { cause: new Error('upstream detail') }), {
    name: 'AI_APICallError',
    status: 401,
    url: 'https://gateway.example.test/v1?api-key=secret',
    requestBodyValues: { system: 'private prompt' },
    responseBody: 'private response',
  });
  vi.mocked(executeTranslate).mockRejectedValueOnce(detailed);
  const relayed = await getTranslationService()
    .translate({ text: 'Fail', source: 'auto', target: 'en' })
    .catch((error: Error) => error);
  expect(relayed).toMatchObject({ name: 'AI_APICallError', message: 'Invalid API key' });
  expect(Object.keys(relayed).filter((key) => key !== 'name')).toEqual([]);
  expect((relayed as Error).cause).toBeUndefined();
  expect((relayed as Error).stack).toBe('');
  await expect(
    getTranslationService().translate({ text: 'Recover', source: 'auto', target: 'en' })
  ).resolves.toMatchObject({
    text: 'Translated fixture',
  });
});

it('serves cache counts and scoped clearing to extension pages', async () => {
  await expect(sendMessage('getCacheStats', undefined)).resolves.toEqual({ page: 1, subtitle: 2 });
  expect(sweepExpired).toHaveBeenCalledBefore(vi.mocked(cacheStats));
  for (const [scope, page, subtitle] of [
    ['page', 1, 0],
    ['subtitle', 0, 1],
    ['all', 1, 1],
  ] as const) {
    vi.mocked(clearPageCache).mockClear();
    vi.mocked(clearSubtitleCache).mockClear();
    await expect(sendMessage('clearTranslationCache', scope)).resolves.toEqual({ page: 1, subtitle: 2 });
    expect(clearPageCache).toHaveBeenCalledTimes(page);
    expect(clearSubtitleCache).toHaveBeenCalledTimes(subtitle);
  }
  await expect(sendMessage('clearTranslationCache', 'everything' as never)).rejects.toThrow('Invalid cache scope');
});

it('keeps cache maintenance inaccessible to content senders', async () => {
  sender = { id: fakeBrowser.runtime.id, url: 'https://example.test/editor' };
  await expect(sendMessage('getCacheStats', undefined)).rejects.toThrow('Unauthorized');
  await expect(sendMessage('clearTranslationCache', 'all')).rejects.toThrow('Unauthorized');
  expect(clearPageCache).not.toHaveBeenCalled();
  expect(clearSubtitleCache).not.toHaveBeenCalled();
});

it('previews and applies the saved cache policy for extension pages only', async () => {
  const policy = { enabled: false, ttlDays: 30, renewOnHit: true };
  await expect(sendMessage('previewCachePolicy', policy)).resolves.toBe(7);
  expect(countRemovedBy).toHaveBeenCalledWith(policy);
  await expect(sendMessage('previewCachePolicy', { ...policy, ttlDays: 0 })).rejects.toThrow();

  vi.mocked(getCachePolicy).mockResolvedValue(policy);
  await expect(sendMessage('applyCachePolicy', undefined)).resolves.toEqual({ page: 1, subtitle: 2 });
  expect(clearPageCache).toHaveBeenCalledOnce();
  expect(clearSubtitleCache).toHaveBeenCalledOnce();

  vi.mocked(getCachePolicy).mockResolvedValue({ ...policy, enabled: true });
  vi.mocked(sweepExpired).mockClear();
  await sendMessage('applyCachePolicy', undefined);
  expect(sweepExpired).toHaveBeenCalledOnce();
  expect(clearPageCache).toHaveBeenCalledOnce(); // unchanged: nothing cleared wholesale

  sender = { id: fakeBrowser.runtime.id, url: 'https://example.test/editor' };
  await expect(sendMessage('previewCachePolicy', policy)).rejects.toThrow('Unauthorized');
  await expect(sendMessage('applyCachePolicy', undefined)).rejects.toThrow('Unauthorized');
});

it('keeps only a valid re-translate cutoff on input translation requests', async () => {
  const past = Date.now() - 60_000;
  await getTranslationService().translate({ text: 'Hi', source: 'auto', target: 'en', freshSince: past });
  expect(vi.mocked(executeTranslate).mock.calls.at(-1)?.[0]).toMatchObject({ freshSince: past });
  for (const invalid of [Date.now() + 60_000, -1, Number.NaN]) {
    await getTranslationService().translate({ text: 'Hi', source: 'auto', target: 'en', freshSince: invalid });
    expect(vi.mocked(executeTranslate).mock.calls.at(-1)?.[0]).not.toHaveProperty('freshSince');
  }
});

describe.each([
  ['Chrome', fakeBrowser.runtime.getURL('')],
  ['Firefox', 'moz-extension://5b0a7e0c-8c1f-4a55-9a31-0d6e3a1c2f10/'],
])('requests that name an endpoint (%s)', (_browser, origin) => {
  const engine: ProviderConfig = {
    id: 'lan',
    kind: 'openai-compatible',
    baseURL: 'http://192.168.1.1/v1',
    model: 'fixture',
    apiKeys: ['sk-test'],
    enabled: true,
  };
  const listModels = () =>
    getModelsService().list({ kind: 'openai-compatible', baseURL: engine.baseURL, extraHeaders: { 'X-Any': '1' } });
  const validate = () => getTranslationService().validateProvider(engine);
  const id = fakeBrowser.runtime.id;
  const options = `${origin}options.html`;
  const tab = (url: string) => ({ id: 7, url }) as Browser.tabs.Tab;

  beforeEach(() => {
    vi.spyOn(fakeBrowser.runtime, 'getURL').mockImplementation((path) => `${origin}${path}`);
    sender = { id, url: options };
    vi.mocked(fetchJson)
      .mockReset()
      .mockResolvedValue({ data: [{ id: 'model-a' }] });
    generate.mockReset().mockResolvedValue({ text: 'ok', finishReason: 'stop' });
  });

  it.each([
    ['without a tab', { id, url: options }],
    ['opened in a tab', { id, url: `${options}#engines`, frameId: 0, tab: tab(`${options}#engines`) }],
    ['opened in a tab whose URL is hidden', { id, url: options, frameId: 0, tab: { id: 7 } as Browser.tabs.Tab }],
    ['embedded in the add-ons manager', { id, url: options, frameId: 1, tab: tab('about:addons') }],
  ])('serves an options page %s', async (_name, from) => {
    sender = from;
    await expect(listModels()).resolves.toEqual(['model-a']);
    await expect(validate()).resolves.toEqual({ ok: true, sample: 'ok' });
  });

  it.each([
    ['a content script', { id, url: 'https://example.test/', frameId: 0, tab: tab('https://example.test/') }],
    ['a content script without a URL', { id, frameId: 0, tab: tab('https://example.test/') }],
    ['an extension page framed by an https site', { id, url: options, frameId: 1, tab: tab('https://example.test/') }],
    ['an extension page framed by an http site', { id, url: options, frameId: 1, tab: tab('http://example.test/') }],
    ['another extension', { id: 'foreign-extension', url: options }],
    ['a lookalike URL', { id, url: options.replace('/options', '.example.test/options') }],
  ])('refuses %s before any request leaves', async (_name, from) => {
    sender = from;
    await expect(listModels()).rejects.toThrow('Unauthorized');
    await expect(validate()).rejects.toThrow('Unauthorized');
    expect(fetchJson).not.toHaveBeenCalled();
    expect(generate).not.toHaveBeenCalled();
  });

  it('shows the settings page the original endpoint error', async () => {
    vi.mocked(fetchJson).mockRejectedValue(new Error('HTTP 401: bad key'));
    await expect(listModels()).rejects.toThrow('HTTP 401: bad key');
    generate.mockRejectedValue(new Error('model not found'));
    await expect(validate()).resolves.toEqual({ ok: false, error: 'model not found' });
  });

  it('exposes none of them through the unchecked proxy service', async () => {
    sender = { id, url: 'https://example.test/', frameId: 0, tab: tab('https://example.test/') };
    const proxies = [
      [TRANSLATION_SERVICE_KEY, 'translate', { text: 'Hello', source: 'auto', target: 'en' }],
      [TRANSLATION_SERVICE_KEY, 'validateProvider', engine],
      [TRANSLATION_SERVICE_KEY, 'summarizePage', 'Text'],
      ['ModelsService', 'list', { kind: 'openai-compatible', baseURL: engine.baseURL }],
    ] as const;
    for (const [service, method, arg] of proxies) {
      const proxy = createProxyService(service as never) as Record<string, (arg: unknown) => Promise<unknown>>;
      await proxy[method](arg).catch(() => {});
    }
    expect(executeTranslate).not.toHaveBeenCalled();
    expect(generate).not.toHaveBeenCalled();
    expect(fetchJson).not.toHaveBeenCalled();
  });
});

describe('page overview', () => {
  const page = (url: string, top = url): Browser.runtime.MessageSender => ({
    id: fakeBrowser.runtime.id,
    url,
    frameId: top === url ? 0 : 1,
    tab: { id: 7, url: top } as Browser.tabs.Tab,
  });
  const summarize = (text: string) => getTranslationService().summarizePage(text, 'zh-CN');

  beforeEach(async () => {
    generate.mockReset().mockResolvedValue({ text: 'Overview', finishReason: 'stop' });
    const base = await getConfig();
    const config = structuredClone(base);
    config.providers.push({ id: 'llm', kind: 'openai', model: 'm', apiKeys: ['sk-test'], enabled: true });
    config.translate.defaultProviderId = 'llm';
    // Off on purpose: this switch is about drafts, not page translation.
    config.inputTranslation.enabled = false;
    config.siteControl.rules = [{ pattern: 'never.test', mode: 'never' }];
    await setConfig(config, base);
  });

  it('serves a content script and bounds what is sent', async () => {
    sender = page('https://example.test/');
    await expect(summarize('x'.repeat(9000))).resolves.toBe('Overview');
    expect(generate.mock.calls[0][0].prompt).toHaveLength(8000);
  });

  it('is not paid for when a batch template leaves it out of every page prompt', async () => {
    const base = await getConfig();
    const config = structuredClone(base);
    config.prompt.expert = { batch: { system: 'Keep [[{salt}#N]]' } };
    await setConfig(config, base);
    sender = page('https://example.test/');
    await expect(summarize('Text')).resolves.toBe('');
    expect(generate).not.toHaveBeenCalled();
  });

  it.each([
    ['a never site', page('https://never.test/')],
    ['a never frame', page('https://never.test/', 'https://example.test/')],
    ['a frame on a never site', page('https://example.test/', 'https://never.test/')],
    ['another extension', { ...page('https://example.test/'), id: 'foreign-extension' }],
  ])('gives %s no overview', async (_name, from) => {
    sender = from;
    await expect(summarize('Text')).resolves.toBe('');
    expect(generate).not.toHaveBeenCalled();
  });

  it('refuses oversized or malformed requests', async () => {
    sender = page('https://example.test/');
    await expect(summarize('x'.repeat(100_001))).resolves.toBe('');
    await expect(summarize({ length: 1 } as never)).resolves.toBe('');
    await expect(getTranslationService().summarizePage('Text', 'x'.repeat(101))).resolves.toBe('');
    expect(generate).not.toHaveBeenCalled();
  });
});
