/** Shared, content-safe defaults and provider resolution; no storage or SDK. */
import type { Config, ProviderConfig, VideoSubtitlesConfig, VideoSubtitlesPatch } from '@/data/models';

export const SUBTITLE_REQUEST_LIMITS = {
  maxConcurrent: [1, 3],
  requestsPerSecond: [0.1, 10],
  mtLookAheadSeconds: [0, 60],
  llmLookAheadSeconds: [0, 120],
  maxBatchItems: [1, 5],
  maxBatchChars: [100, 10000],
} as const;

export function defaultVideoSubtitles(): VideoSubtitlesConfig {
  return {
    enabled: true,
    platforms: { youtube: { enabled: true, autoEnable: false } },
    translation: { preferHumanCaptions: false, target: { mode: 'inherit' }, provider: { mode: 'inherit' } },
    requests: {
      maxConcurrent: 3,
      requestsPerSecond: 2,
      mtLookAheadSeconds: 10,
      llmLookAheadSeconds: 30,
      maxBatchItems: 5,
      maxBatchChars: 1000,
    },
    appearance: {
      displayMode: 'bilingual',
      translationPosition: 'below',
      fontSize: 22,
      positionPercent: 10,
      backgroundOpacity: 0.75,
    },
  };
}

/** Why a chosen engine cannot translate: never validated, or failed validation / switched off. */
export type ProviderUnusableReason = 'unvalidated' | 'unavailable';

/** Error-message markers for the two reasons; `humanizeError` matches on them. */
export const PROVIDER_UNUSABLE_MARKERS: Record<ProviderUnusableReason, string> = {
  unvalidated: 'provider-unvalidated',
  unavailable: 'provider-unavailable',
};

export type ProviderSelection =
  | { provider: ProviderConfig }
  | { provider?: undefined; reason: ProviderUnusableReason; chosen?: ProviderConfig };

const usable = (p: ProviderConfig) => p.enabled && !p.draft;

/**
 * Pick the engine for a request. An engine the user chose (by id) that exists
 * but cannot run is reported, never swapped for another service. Only when no
 * chosen engine exists does `fallback` take the first usable one; `fixed` (a
 * subtitle engine pinned by id) reports it unavailable instead.
 */
export function selectProvider(
  config: Config,
  wantedId: string | undefined,
  mode: 'fallback' | 'fixed'
): ProviderSelection {
  const chosen = wantedId ? config.providers.find((p) => p.id === wantedId) : undefined;
  if (chosen) {
    if (usable(chosen)) return { provider: chosen };
    const reason = chosen.draft && !chosen.validationError ? 'unvalidated' : 'unavailable';
    return { reason, chosen };
  }
  const first = mode === 'fallback' ? config.providers.find(usable) : undefined;
  return first ? { provider: first } : { reason: 'unavailable' };
}

/** The subtitle engine selection: pinned engine, or the global default. */
export function selectSubtitleProvider(config: Config): ProviderSelection {
  const selection = config.videoSubtitles.translation.provider;
  return selection.mode === 'fixed'
    ? selectProvider(config, selection.providerId, 'fixed')
    : selectProvider(config, config.translate.defaultProviderId, 'fallback');
}

/** Fixed missing/disabled providers never silently fall back to another service. */
export function resolveSubtitleProvider(config: Config): ProviderConfig | undefined {
  return selectSubtitleProvider(config).provider;
}

export function mergeVideoSubtitles(current: VideoSubtitlesConfig, patch: VideoSubtitlesPatch): VideoSubtitlesConfig {
  const platforms = { ...current.platforms };
  for (const [id, fields] of Object.entries(patch.platforms ?? {})) {
    platforms[id] = { ...(platforms[id] ?? { enabled: false, autoEnable: false }), ...fields };
  }
  return {
    ...current,
    ...(patch.enabled !== undefined ? { enabled: patch.enabled } : {}),
    platforms,
    translation: { ...current.translation, ...patch.translation },
    requests: { ...current.requests, ...patch.requests },
    appearance: { ...current.appearance, ...patch.appearance },
  };
}
