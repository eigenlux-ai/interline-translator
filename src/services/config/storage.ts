/**
 * @module services/config/storage
 *
 * The single persisted config item. WXT storage propagates across every
 * context, so background (deciding how to translate) and UI (settings) read
 * and watch the SAME item — no proxy needed. Validation/migration runs on read.
 *
 * Import-safe everywhere EXCEPT that it pulls zod (via schema) — keep heavy
 * settings forms in the options entrypoint, not in content.
 */

import { storage } from '#imports';
import { sendMessage } from '@/core/messaging';
import { PROJECT_PREFIX } from '@/constants';
import type { Config, ProviderConfig } from '@/data/models';
import { migrate } from './migrations/v001';
import { PUBLIC_CONFIG_KEY, type PublicConfig } from './public';
import {
  configSchema,
  configShapeSchema,
  dedupeProviderIds,
  defaultConfig,
  providerConfigSchema,
  referencedProviderIds,
} from './schema';

const CONFIG_KEY = `local:${PROJECT_PREFIX}:config` as const;

// Reads must stay side-effect free in every context. Only the background
// gateway initializes this item, serialized with all settings writes.
const configStorage = storage.defineItem<Config>(CONFIG_KEY);

// Keep the chosen seed stable through transient storage failures. It is only
// a pending snapshot: persisted config always wins, in every extension context.
let pendingSeed: Promise<Config> | undefined;

function initialConfig(): Promise<Config> {
  pendingSeed ??= (async () => {
    const fresh = defaultConfig();
    const previous = await storage.getItem<Record<string, unknown>>(PUBLIC_CONFIG_KEY);
    if (!previous) return fresh;

    // v1.1.1 always mirrored its defaults, even when the user never saved the
    // full config. That snapshot distinguishes an upgrade from a fresh install.
    const legacy = defaultConfig('zh-CN');
    for (const key of ['translate', 'inputTranslation', 'siteControl', 'appearance', 'videoSubtitles'] as const) {
      const parsed = configShapeSchema.shape[key].safeParse(previous[key]);
      if (parsed.success) Object.assign(legacy, { [key]: parsed.data });
    }
    const language = configShapeSchema.shape.language.safeParse({ ui: previous.uiLanguage });
    if (language.success) legacy.language = language.data;
    return legacy;
  })().catch((error) => {
    pendingSeed = undefined;
    throw error;
  });
  return pendingSeed.then((config) => structuredClone(config));
}

/** Background-only: call inside the gateway's write queue. Never overwrite an existing item. */
export async function initializeConfig(): Promise<void> {
  if ((await configStorage.getValue()) == null) await setConfig(await initialConfig());
}

/**
 * Salvage a corrupted `providers` array entry by entry. This section is the one
 * whose loss is permanent: the next full-object write persists the gap, and the
 * user's API keys are gone from storage for good. So one hand-edited entry must
 * cost that entry alone. Returns undefined when nothing is left to keep, so the
 * caller falls back to the seeded free MT engine and the page still translates.
 */
function salvageProviders(raw: unknown): ProviderConfig[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const kept: ProviderConfig[] = [];
  const dropped: string[] = [];
  raw.forEach((entry, i) => {
    const parsed = providerConfigSchema.safeParse(entry);
    if (parsed.success) {
      kept.push(parsed.data);
      return;
    }
    // The id (or the slot) alone — an entry holds API keys, which are never logged.
    const id = (entry as ProviderConfig | null)?.id;
    dropped.push(typeof id === 'string' ? id : `#${i}`);
  });
  if (dropped.length) console.warn(`[config] dropped ${dropped.length} invalid provider(s): ${dropped.join(', ')}`);
  return kept.length ? kept : undefined;
}

/**
 * Read the current config, migrated + validated. Salvages per-section on
 * corruption — and, inside `providers`, per ENTRY.
 */
export async function getConfig(): Promise<Config> {
  const raw = await configStorage.getValue();
  if (raw == null) return initialConfig();
  pendingSeed = undefined;
  const migrated = migrate(raw as unknown as Record<string, unknown>);
  const parsed = configSchema.safeParse(migrated);
  if (parsed.success) return parsed.data;

  // One bad field must not factory-reset the user: a wholesale fallback made
  // their providers/keys invisible (while storage still held them) with zero
  // diagnostics. Salvage every top-level section that validates on its own;
  // only the broken ones revert to defaults. `providers` is an array, so a
  // whole-section revert there would still wipe every key over ONE bad entry:
  // that section salvages element-wise instead.
  console.warn('[config] stored config failed validation — salvaging valid sections', parsed.error);
  const base = defaultConfig() as unknown as Record<string, unknown>;
  for (const [key, sub] of Object.entries(configShapeSchema.shape)) {
    if (!migrated || !(key in migrated)) continue;
    const section = sub.safeParse(migrated[key]);
    if (section.success) base[key] = section.data;
    else if (key === 'providers') base.providers = salvageProviders(migrated[key]) ?? base.providers;
  }
  const salvaged = base as unknown as Config;
  salvaged.providers = dedupeProviderIds(salvaged.providers, referencedProviderIds(salvaged));
  return salvaged;
}

/** Persist a full config (validated first; throws on invalid input). */
export async function setConfig(next: Config, base?: Config): Promise<void> {
  if (base) {
    const result = await sendMessage('editConfig', { next, base });
    if (!result?.ok) throw new Error('Configuration could not be saved');
    return;
  }
  const parsed = configSchema.parse(next);
  await configStorage.setValue(parsed);
  pendingSeed = undefined;
}

/**
 * Persist a full config and its public projection in ONE storage write, so
 * a save can never land half-way: no saved config with a stale projection
 * for content scripts, and no "save failed" for a config that is stored.
 */
export async function setConfigWithProjection(
  next: Config,
  project: (config: Config) => Promise<PublicConfig>
): Promise<void> {
  const parsed = configSchema.parse(next);
  const projection = await project(parsed);
  await storage.setItems([
    { key: CONFIG_KEY, value: parsed },
    { key: PUBLIC_CONFIG_KEY, value: projection },
  ]);
  pendingSeed = undefined;
}

/** Subscribe to config changes from any context. Returns an unwatch fn. */
export function watchConfig(cb: (config: Config) => void): () => void {
  return configStorage.watch((value) => {
    if (value) cb(value);
  });
}
