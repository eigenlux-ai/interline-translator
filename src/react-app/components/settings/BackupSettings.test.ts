import { describe, expect, it } from 'vitest';
import type { Config } from '@/data/models';
import { defaultConfig, FREE_MT_PROVIDER_ID } from '@/services/config/schema';
import { draftImportedProviders } from './BackupSettings';

/** A backup file as it comes off disk: engines saved while they were live. */
function imported(): Config {
  const cfg = defaultConfig();
  cfg.providers.push({
    id: 'my-openai',
    kind: 'openai',
    apiKeys: ['sk-secret'],
    model: 'gpt-4o-mini',
    enabled: true,
  });
  return cfg;
}

describe('draftImportedProviders', () => {
  it('sends every gated engine back through the validation gate', () => {
    const p = draftImportedProviders(imported()).providers[1];
    expect(p.draft).toBe(true);
    expect(p.enabled).toBe(false);
    // Still listed, key intact — the user re-validates, they do not re-type.
    expect(p.apiKeys).toEqual(['sk-secret']);
  });

  it('remembers the switch each engine returns to once validated', () => {
    const cfg = imported();
    cfg.providers.push(
      { id: 'off', kind: 'openai', apiKeys: ['k'], model: 'm', enabled: false },
      // Already a draft in the backup (exported mid-edit): its own intent wins,
      // and a fresh draft turns on when validated.
      { id: 'draft', kind: 'openai', apiKeys: ['k'], model: 'm', enabled: false, draft: true },
      {
        id: 'draft-off',
        kind: 'openai',
        apiKeys: ['k'],
        model: 'm',
        enabled: false,
        draft: true,
        enableOnValidate: false,
      },
      {
        id: 'failed',
        kind: 'openai',
        apiKeys: ['k'],
        model: 'm',
        enabled: false,
        draft: true,
        validationError: 'timeout',
      }
    );
    const byId = Object.fromEntries(draftImportedProviders(cfg).providers.map((p) => [p.id, p]));
    expect(byId['my-openai'].enableOnValidate).toBe(true);
    expect(byId.off.enableOnValidate).toBe(false);
    expect(byId.draft.enableOnValidate).toBe(true);
    expect(byId['draft-off'].enableOnValidate).toBe(false);
    // A failure recorded on another device says nothing about this one.
    expect(byId.failed.validationError).toBeUndefined();
  });

  it('leaves the free MT engine alone — it has no gate to pass', () => {
    const providers = draftImportedProviders(imported()).providers;
    expect(providers.map((x) => x.id)).toEqual([FREE_MT_PROVIDER_ID, 'my-openai']);
    expect(providers[0]).toEqual(defaultConfig().providers[0]);
  });
});
