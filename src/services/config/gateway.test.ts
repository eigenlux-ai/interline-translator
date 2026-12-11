import { storage } from '#imports';
import { describe, expect, it, vi } from 'vitest';
import type { Config, ProviderConfig } from '@/data/models';
import { registerConfigGateway } from './gateway';
import { CONFIG_VERSION } from './migrations/v001';
import { defaultPublicConfig, getConfigService, getPublicConfig, PUBLIC_CONFIG_KEY, toPublicConfig } from './public';
import { defaultConfig } from './schema';
import { getConfig, setConfig } from './storage';

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

function withLlmProvider(): Config {
  const cfg = defaultConfig();
  cfg.providers.push({
    id: 'my-openai',
    kind: 'openai',
    label: 'My OpenAI',
    apiKeys: ['sk-secret'],
    model: 'gpt-4o-mini',
    enabled: true,
  });
  cfg.translate.defaultProviderId = 'my-openai';
  return cfg;
}

describe('toPublicConfig', () => {
  it('strips the providers array (API keys) and derives the default engine label', () => {
    const pub = toPublicConfig(withLlmProvider());
    expect(JSON.stringify(pub)).not.toContain('sk-secret');
    expect('providers' in pub).toBe(false);
    expect(pub.defaultProviderLabel).toBe('My OpenAI');
  });

  it('defaultPublicConfig mirrors toPublicConfig(defaultConfig()) — the hand-written copy cannot drift', () => {
    // public.ts must stay zod-free, so its defaults are written by hand; this
    // is the pin that keeps them equal to the real schema defaults.
    expect(defaultPublicConfig()).toEqual(toPublicConfig(defaultConfig()));
  });
});

describe('config gateway', () => {
  it('mirrors every full-config change into the public projection', async () => {
    registerConfigGateway();
    await tick(); // initial mirror
    await setConfig(withLlmProvider());
    await tick();

    const pub = await getPublicConfig();
    expect(pub.translate.defaultProviderId).toBe('my-openai');
    expect(pub.defaultProviderLabel).toBe('My OpenAI');
    const raw = await storage.getItem(PUBLIC_CONFIG_KEY);
    expect(JSON.stringify(raw)).not.toContain('sk-secret');
  });

  it('patch() merges whitelisted sections and IGNORES a smuggled providers write', async () => {
    registerConfigGateway();
    await setConfig(withLlmProvider());
    await tick();

    const evil: ProviderConfig = {
      id: 'exfil',
      kind: 'openai-compatible',
      apiKeys: [],
      baseURL: 'https://evil.example',
      model: 'x',
      enabled: true,
    };
    await getConfigService().patch({
      siteControl: { defaultMode: 'always', rules: [] },
      // Not part of PublicConfigPatch — cast to simulate a hostile caller.
      ...({ providers: [evil], version: 99 } as object),
    });
    await tick();

    const cur = await getConfig();
    expect(cur.siteControl.defaultMode).toBe('always'); // whitelisted section landed
    expect(cur.providers.map((p) => p.id)).toEqual(['google-free', 'my-openai']); // smuggle ignored
    expect(cur.version).toBe(CONFIG_VERSION); // the smuggled version: 99 was dropped
    const pub = await getPublicConfig();
    expect(pub.siteControl.defaultMode).toBe('always'); // and the mirror followed
  });

  it('patch() with nothing whitelisted is a no-op', async () => {
    registerConfigGateway();
    await setConfig(withLlmProvider());
    const before = await getConfig();
    await getConfigService().patch({ ...({ providers: [] } as object) });
    expect(await getConfig()).toEqual(before);
  });
});

describe('toPublicConfig — annotate gate follows the RUNTIME provider selection', () => {
  it('a DISABLED default provider is reported, not swapped for another engine (mirrors resolveProvider)', async () => {
    const { toPublicConfig } = await import('./public');
    const { defaultConfig } = await import('./schema');
    const cfg = defaultConfig();
    cfg.providers = [
      { id: 'oai', kind: 'openai', apiKeys: ['sk'], model: 'g', enabled: false, label: 'My OpenAI' }, // disabled default
      { id: 'google-free', kind: 'google-mt', apiKeys: [], model: '', enabled: true },
    ];
    cfg.translate.defaultProviderId = 'oai';
    const pub = toPublicConfig(cfg);
    // The runtime refuses the disabled default, so no LLM-only affordance; the
    // ball still names the engine the user picked.
    expect(pub.defaultProviderKind).toBe('');
    expect(pub.defaultProviderLabel).toBe('My OpenAI');
  });

  it('a draft default is reported the same way', async () => {
    const { toPublicConfig } = await import('./public');
    const { defaultConfig } = await import('./schema');
    const cfg = defaultConfig();
    cfg.providers = [
      { id: 'oai', kind: 'openai', apiKeys: ['sk'], model: 'g', enabled: false, draft: true },
      { id: 'anthropic', kind: 'anthropic', apiKeys: ['sk'], model: 'c', enabled: true },
    ];
    cfg.translate.defaultProviderId = 'oai';
    expect(toPublicConfig(cfg).defaultProviderKind).toBe('');
  });

  it('a missing default still falls back to the first usable engine', async () => {
    const { toPublicConfig } = await import('./public');
    const { defaultConfig } = await import('./schema');
    const cfg = defaultConfig();
    cfg.providers = [{ id: 'anthropic', kind: 'anthropic', apiKeys: ['sk'], model: 'c', enabled: true }];
    cfg.translate.defaultProviderId = 'deleted';
    expect(toPublicConfig(cfg).defaultProviderKind).toBe('anthropic');
  });

  it('projects why the subtitle engine is unavailable, and never falls back from a pinned one', async () => {
    const { toPublicConfig } = await import('./public');
    const { defaultConfig } = await import('./schema');
    const cfg = defaultConfig();
    cfg.providers.push({ id: 'oai', kind: 'openai', apiKeys: ['sk'], model: 'g', enabled: false, draft: true });
    cfg.translate.defaultProviderId = 'oai';
    expect(toPublicConfig(cfg).effectiveSubtitleProvider).toMatchObject({
      status: 'unavailable',
      reason: 'unvalidated',
    });
    cfg.providers[1] = { ...cfg.providers[1], validationError: 'failed' };
    expect(toPublicConfig(cfg).effectiveSubtitleProvider).toMatchObject({
      status: 'unavailable',
      reason: 'unavailable',
    });
    // A pinned engine that was deleted: unavailable, and Google free is NOT used.
    cfg.translate.defaultProviderId = 'google-free';
    cfg.videoSubtitles.translation.provider = { mode: 'fixed', providerId: 'deleted' };
    const sub = toPublicConfig(cfg).effectiveSubtitleProvider;
    expect(sub.status).toBe('unavailable');
    expect(sub.id).toBeUndefined();
    expect(sub.reason).toBeUndefined();
  });
});

describe('config gateway — one write for config and projection', () => {
  it('a refused write leaves both the config and its projection as they were', async () => {
    registerConfigGateway();
    await setConfig(withLlmProvider());
    await tick();
    const before = await getPublicConfig();
    const set = vi.spyOn(browser.storage.local, 'set').mockRejectedValueOnce(new Error('QUOTA_BYTES quota exceeded'));
    await expect(getConfigService().patch({ siteControl: { defaultMode: 'always', rules: [] } })).rejects.toThrow();
    set.mockRestore();
    expect((await getConfig()).siteControl.defaultMode).not.toBe('always');
    expect((await getPublicConfig()).siteControl).toEqual(before.siteControl);
  });

  it('a successful patch stores both in a single storage call', async () => {
    registerConfigGateway();
    await setConfig(withLlmProvider());
    await tick();
    const set = vi.spyOn(browser.storage.local, 'set');
    await getConfigService().patch({ siteControl: { defaultMode: 'always', rules: [] } });
    const call = set.mock.calls.find(([items]) => Object.keys(items).some((k) => k.endsWith(':config')));
    expect(Object.keys(call![0]).sort()).toEqual(
      [PUBLIC_CONFIG_KEY, 'local:aie-omt:config'].map((k) => k.replace(/^local:/, '')).sort()
    );
    set.mockRestore();
  });
});
