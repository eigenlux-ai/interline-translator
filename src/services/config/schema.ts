/**
 * @module services/config/schema
 *
 * Zod schema for the full persisted config. `data/models/config.ts` holds the
 * canonical TS shape; this schema is asserted to match it via
 * `satisfies z.ZodType<Config>`, so the runtime validator and the static type
 * can never drift. Background validates on read/write; settings UI validates
 * form input.
 */

import { z } from 'zod';
import { BILINGUAL_STYLES, DISPLAY_MODES, normalizeHeaders, type Config, type ProviderConfig } from '@/data/models';
import { UI_LANGS } from '@/data/models/lang';
import { CACHE_TTL_DAYS, defaultCacheConfig } from './cache-defaults';
import { defaultInputTranslation, getBrowserTranslationTarget } from './language-defaults';
import { CONFIG_VERSION } from './migrations/v001';
import { isValidBaseURL } from './provider-endpoint';
import { defaultVideoSubtitles, SUBTITLE_REQUEST_LIMITS } from './video-subtitles';

const providerKind = z.enum([
  'openai',
  'anthropic',
  'google',
  'openrouter',
  'openai-compatible',
  'anthropic-compatible',
  'google-mt',
]);

/** The longest engine id a pinned subtitle engine may reference. */
const MAX_PROVIDER_ID = 200;

const providerFields = z.object({
  id: z.string().min(1),
  kind: providerKind,
  label: z.string().optional(),
  apiKeys: z.array(z.string()),
  // Keep invalid addresses and credentials in a disabled draft for repair.
  // A corrupt non-string address must remain distinct from the empty default.
  baseURL: z.string().optional().catch('Invalid endpoint value'),
  model: z.string(),
  // One value per name (case-insensitive): what the form saves and the SDKs send.
  extraHeaders: z.record(z.string(), z.string()).optional(),
  enabled: z.boolean(),
  draft: z.boolean().optional(),
  validationError: z.string().optional().catch(undefined),
  enableOnValidate: z.boolean().optional().catch(undefined),
  cacheGeneration: z.string().optional().catch(undefined),
  providerOptions: z.record(z.string(), z.unknown()).optional(),
  // `.optional()` so configs saved before this field validate (no migration).
  // Deliberately NO range cap on temperature: the sane range is a UI affordance
  // (the NumberInput clamps), and rejecting an odd hand-edited value here would
  // fail the whole providers section on backup import — upstream answers an
  // out-of-range value with a clear 400 instead.
  // `.catch(undefined)` finishes that argument for the caps that DO exist (a
  // maxOutputTokens of 0 truncates every batch, so it stays rejected): a knob
  // block is a preference, and losing one must never cost the engine its keys.
  params: z
    .object({
      temperature: z.number().optional(),
      maxOutputTokens: z.number().int().positive().optional(),
      reasoning: z.boolean().optional(),
    })
    .optional()
    .catch(undefined),
});

/** Exported so a corrupted `providers` array can be salvaged one entry at a time. */
export const providerConfigSchema = providerFields.transform((raw) => {
  // One value per header name (case-insensitive), the last spelling winning:
  // what the form saves and the SDKs send. A stored engine whose same-named
  // headers disagreed may now send a different value than the one it was
  // validated with (a credential, a tenant), so it goes back to the gate.
  const extraHeaders = normalizeHeaders(raw.extraHeaders);
  const provider = { ...raw, extraHeaders };
  if (!extraHeaders) delete provider.extraHeaders;
  // Back to the gate with a bad address; a validated engine records its switch
  // so passing validation later restores it rather than turning it on.
  if (provider.baseURL && !isValidBaseURL(provider.baseURL)) {
    return provider.draft
      ? { ...provider, enabled: false }
      : { ...provider, enabled: false, draft: true, enableOnValidate: raw.enabled };
  }
  if (!provider.draft && provider.kind !== 'google-mt' && headersConflict(raw.extraHeaders)) {
    return { ...provider, draft: true, enabled: false, enableOnValidate: raw.enabled };
  }
  return provider;
});

/** Two spellings of one header name with different values. */
function headersConflict(h: Record<string, string> | undefined): boolean {
  const seen = new Map<string, string>();
  for (const [name, value] of Object.entries(h ?? {})) {
    const key = name.toLowerCase();
    if (seen.has(key) && seen.get(key) !== value) return true;
    seen.set(key, value);
  }
  return false;
}

/**
 * Engine ids must be unique: settings, validation and deletion address an
 * engine by id, so two entries sharing one would be edited, validated and
 * removed together. The first keeps its id (existing references already
 * resolve to it). Each later duplicate gets a fresh id that avoids every id in
 * use and every `reserved` reference (the default and pinned subtitle ids,
 * even when no engine has them yet, so a renamed copy never silently becomes
 * the chosen engine). A renamed LLM engine goes back to the validation gate;
 * the keyless free MT has no gate, so it keeps its switch.
 */
export function dedupeProviderIds(
  providers: ProviderConfig[],
  reserved: (string | undefined)[] = []
): ProviderConfig[] {
  const taken = new Set<string>([...providers.map((p) => p.id), ...reserved.filter((r): r is string => !!r)]);
  const kept = new Set<string>();
  return providers.map((p) => {
    if (!kept.has(p.id)) {
      kept.add(p.id);
      return p;
    }
    // Stay within the 200 characters a pinned subtitle engine id may have.
    const fresh = (n: number) => `${p.id.slice(0, MAX_PROVIDER_ID - `-${n}`.length)}-${n}`;
    let n = 2;
    while (taken.has(fresh(n))) n++;
    const id = fresh(n);
    taken.add(id);
    kept.add(id);
    if (p.kind === 'google-mt') return { ...p, id };
    return {
      ...p,
      id,
      draft: true,
      enabled: false,
      validationError: undefined,
      enableOnValidate: p.draft ? (p.enableOnValidate ?? true) : p.enabled,
    };
  });
}

/** Provider ids a config refers to by name. */
export function referencedProviderIds(config: Pick<Config, 'translate' | 'videoSubtitles'>): (string | undefined)[] {
  const subtitles = config.videoSubtitles.translation.provider;
  return [config.translate.defaultProviderId, subtitles.mode === 'fixed' ? subtitles.providerId : undefined];
}

const siteMode = z.enum(['auto', 'always', 'never']);

const budget = (name: keyof typeof SUBTITLE_REQUEST_LIMITS, integer = true) => {
  const [min, max] = SUBTITLE_REQUEST_LIMITS[name];
  const value = z.number().min(min).max(max);
  return integer ? value.int() : value;
};
export const videoSubtitlesSchema = z
  .object({
    enabled: z.boolean(),
    platforms: z.record(
      z.string().regex(/^[a-z][a-z0-9-]{0,31}$/),
      z.object({ enabled: z.boolean(), autoEnable: z.boolean() }).strict()
    ),
    translation: z
      .object({
        preferHumanCaptions: z.boolean().default(false),
        target: z.discriminatedUnion('mode', [
          z.object({ mode: z.literal('inherit') }).strict(),
          z.object({ mode: z.literal('fixed'), language: z.string().min(1).max(35) }).strict(),
        ]),
        provider: z.discriminatedUnion('mode', [
          z.object({ mode: z.literal('inherit') }).strict(),
          z.object({ mode: z.literal('fixed'), providerId: z.string().min(1).max(MAX_PROVIDER_ID) }).strict(),
        ]),
      })
      .strict(),
    requests: z
      .object({
        maxConcurrent: budget('maxConcurrent'),
        requestsPerSecond: budget('requestsPerSecond', false),
        mtLookAheadSeconds: budget('mtLookAheadSeconds'),
        llmLookAheadSeconds: budget('llmLookAheadSeconds'),
        maxBatchItems: budget('maxBatchItems'),
        maxBatchChars: budget('maxBatchChars'),
      })
      .strict(),
    appearance: z
      .object({
        displayMode: z.enum(DISPLAY_MODES),
        translationPosition: z.enum(['above', 'below']),
        fontSize: z.number().int().min(12).max(64),
        positionPercent: z.number().min(0).max(60),
        backgroundOpacity: z.number().min(0).max(1),
      })
      .strict(),
  })
  .strict();
export const videoSubtitlesPatchSchema = videoSubtitlesSchema
  .partial()
  .extend({
    platforms: z
      .record(z.string().regex(/^[a-z][a-z0-9-]{0,31}$/), videoSubtitlesSchema.shape.platforms.valueType.partial())
      .optional(),
    translation: videoSubtitlesSchema.shape.translation
      .partial()
      .extend({ preferHumanCaptions: z.boolean().optional() })
      .optional(),
    requests: videoSubtitlesSchema.shape.requests.partial().optional(),
    appearance: videoSubtitlesSchema.shape.appearance.partial().optional(),
  })
  .strict();

export const cacheConfigSchema = z
  .object({
    enabled: z.boolean(),
    ttlDays: z.number().int().min(CACHE_TTL_DAYS.min).max(CACHE_TTL_DAYS.max),
    renewOnHit: z.boolean(),
  })
  .strict();

/** The config's fields, section by section (salvage parses them one at a time). */
export const configShapeSchema = z.object({
  version: z.number().int().nonnegative(),
  // `.default(...)` so configs saved before this field validate (no migration).
  cache: cacheConfigSchema.default(defaultCacheConfig),
  videoSubtitles: videoSubtitlesSchema.default(defaultVideoSubtitles),
  language: z.object({ ui: z.enum(['auto', ...UI_LANGS]) }),
  providers: z.array(providerConfigSchema),
  translate: z.object({
    defaultProviderId: z.string().optional(),
    source: z.string(),
    target: z.string(),
    // Default to empty array for backwards compatibility.
    skipLanguages: z.array(z.string()).default([]),
    pageContext: z.boolean().optional(),
    richText: z.boolean().optional(),
  }),
  // Default to empty array for backwards compatibility.
  glossary: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string(),
        enabled: z.boolean(),
        pattern: z.string().optional(),
        entries: z.array(
          z.object({
            source: z.string().min(1),
            target: z.string().min(1),
            note: z.string().optional(),
          })
        ),
      })
    )
    .default([]),
  // Default prompt configuration with empty styles and site rules.
  prompt: z
    .object({
      styles: z.array(z.object({ id: z.string().min(1), name: z.string(), directives: z.string() })).default([]),
      activeStyleId: z.string().optional(),
      siteRules: z.array(z.object({ pattern: z.string(), styleId: z.string() })).default([]),
      expert: z
        .object({
          single: z.object({ system: z.string().optional(), user: z.string().optional() }).optional(),
          batch: z.object({ system: z.string().optional() }).optional(),
        })
        .optional(),
    })
    .default({ styles: [], siteRules: [] }),
  // Default configuration for in-page input translation.
  inputTranslation: z
    .object({
      enabled: z.boolean(),
      triggerCount: z.number().int().min(2).max(5),
      target: z.string(),
    })
    .default({ enabled: true, triggerCount: 3, target: 'en' }),
  siteControl: z.object({
    defaultMode: siteMode,
    rules: z.array(z.object({ pattern: z.string(), mode: siteMode })),
  }),
  appearance: z.object({
    colorScheme: z.enum(['auto', 'light', 'dark']),
    bilingualStyle: z.enum(BILINGUAL_STYLES),
    translationFont: z.enum(['kai', 'inherit']),
    // `.default(...)` so configs saved before this field validate (no migration).
    displayMode: z.enum(DISPLAY_MODES).default('bilingual'),
    // Default ON since 2026-08-03: the interleave line cleared its entire
    // default-enable bar (F1-F7, real-browser matrix, perf probes) — and every
    // ambiguous shape still falls back to the whole-block layout by design.
    paragraphInterleave: z.boolean().default(true),
  }),
});

/** A full config: every section valid, and engine ids unique. */
export const configSchema = configShapeSchema.transform((config) => ({
  ...config,
  providers: dedupeProviderIds(config.providers, referencedProviderIds(config)),
})) satisfies z.ZodType<Config>;

/** Stable id of the seeded free MT provider (works with no API key). */
export const FREE_MT_PROVIDER_ID = 'google-free';

/**
 * Factory for a fresh default config. Seeds the free no-key MT provider as the
 * default so the extension translates out of the box; users add LLM keys later.
 */
export function defaultConfig(target = getBrowserTranslationTarget()): Config {
  return {
    version: CONFIG_VERSION,
    videoSubtitles: defaultVideoSubtitles(),
    cache: defaultCacheConfig(),
    language: { ui: 'auto' },
    providers: [
      {
        id: FREE_MT_PROVIDER_ID,
        kind: 'google-mt',
        label: 'Google Translate (free)',
        apiKeys: [],
        model: '',
        enabled: true,
      },
    ],
    translate: { defaultProviderId: FREE_MT_PROVIDER_ID, source: 'auto', target, skipLanguages: [] },
    prompt: { styles: [], siteRules: [] },
    glossary: [],
    inputTranslation: defaultInputTranslation(target),
    siteControl: { defaultMode: 'auto', rules: [] },
    appearance: {
      colorScheme: 'auto',
      bilingualStyle: 'blend',
      translationFont: 'kai',
      displayMode: 'bilingual',
      paragraphInterleave: true,
    },
  };
}
