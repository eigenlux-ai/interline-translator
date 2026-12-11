/**
 * @module services/config/gateway
 *
 * BACKGROUND half of the content-safe config story (projection type, readers
 * and the RPC contract live in ./public — import-safe; this file pulls the
 * full config machinery and must stay background-only):
 *
 *  - MIRROR: every change to the full config is projected into the public key,
 *    so content scripts get live settings without ever reading the full
 *    config (whose providers array carries API keys).
 *  - WRITE GATE: content-side edits (the floating ball's target/style/site
 *    toggles) arrive over the ConfigService RPC as a SECTION patch, filtered
 *    against a whitelist — a content script can never write providers.
 *
 * Call `registerConfigGateway()` once from the background entrypoint.
 */

import { registerService } from '@webext-core/proxy-service';
import { browser, storage } from '#imports';
import { onMessage } from '@/core/messaging';
import { PROJECT_PREFIX } from '@/constants';
import type { Config, VideoSubtitlesPatch } from '@/data/models';
import { mergeConfigEdits } from './merge';
import {
  CONFIG_SERVICE_KEY,
  PUBLIC_CONFIG_KEY,
  toPublicConfig,
  type PublicConfig,
  type PublicConfigPatch,
} from './public';
import { configSchema, videoSubtitlesPatchSchema } from './schema';
import { getConfig, initializeConfig, setConfigWithProjection, watchConfig } from './storage';
import { subtitleTranslationRevision } from './subtitle-revision';
import { defaultVideoSubtitles, mergeVideoSubtitles } from './video-subtitles';

/** The sections a content surface may write. Never providers/version/language. */
const PATCHABLE = ['translate', 'inputTranslation', 'siteControl', 'appearance'] as const;
const INITIALIZATION_ALARM = `${PROJECT_PREFIX}:config-initialize`;

async function project(config: Config): Promise<PublicConfig> {
  return toPublicConfig(config, await subtitleTranslationRevision(config));
}

async function mirror(config: Config): Promise<void> {
  await storage.setItem<PublicConfig>(PUBLIC_CONFIG_KEY, await project(config));
}

/** Save a config together with its projection: both land, or neither does. */
const commit = (config: Config) => setConfigWithProjection(config, project);

export function registerConfigGateway(): void {
  // Serialize the read-modify-write: two patches racing (two tabs' floating
  // balls) would otherwise interleave getConfig/setConfig and one would
  // silently roll the other back.
  let patchChain: Promise<void> = Promise.resolve();
  const enqueueWrite = (task: () => Promise<void>) => {
    const run = patchChain.then(task);
    patchChain = run.catch(() => {});
    return run;
  };
  // Re-project from the config as it is NOW. Runs in the write queue, after
  // any commit already queued, so a late resync can never put an older
  // projection over one a commit just stored. (Commits write both keys at
  // once; this covers changes made outside the gateway and initialization.)
  const syncProjection = async () => mirror(await getConfig());
  const reportMirrorError = () => console.warn('[config] public projection could not be saved');
  watchConfig(() => {
    void enqueueWrite(syncProjection).catch(reportMirrorError);
  });

  // Trusted options saves use the SAME queue as player field patches. A base
  // snapshot makes an unrelated edit preserve fields changed in the meantime.
  onMessage('editConfig', ({ data: message, sender }) => {
    // Firefox supplies sender.tab for trusted options tabs too; the browser-
    // asserted extension URL is the trust boundary, not absence of a tab.
    const trusted = sender.id === browser.runtime.id && sender.url?.startsWith(browser.runtime.getURL(''));
    if (!trusted) return { ok: false };
    return enqueueWrite(async () => {
      const next = configSchema.parse(message.next);
      const base = configSchema.parse(message.base);
      const current = await getConfig();
      await commit(configSchema.parse(mergeConfigEdits(current, next, base)));
    }).then(
      () => ({ ok: true }),
      () => ({ ok: false })
    );
  });

  registerService(CONFIG_SERVICE_KEY, {
    patchVideoSubtitles(patch: VideoSubtitlesPatch): Promise<void> {
      return enqueueWrite(async () => {
        const safe = videoSubtitlesPatchSchema.parse(patch);
        const current = await getConfig();
        await commit({ ...current, videoSubtitles: mergeVideoSubtitles(current.videoSubtitles, safe) });
      });
    },
    resetVideoSubtitles(): Promise<void> {
      return enqueueWrite(async () => {
        await commit({ ...(await getConfig()), videoSubtitles: defaultVideoSubtitles() });
      });
    },
    patch(patch: PublicConfigPatch): Promise<void> {
      const run = patchChain.then(async () => {
        const allowed: Partial<Config> = {};
        for (const key of PATCHABLE) {
          if (patch[key] !== undefined) (allowed as Record<string, unknown>)[key] = patch[key];
        }
        if (Object.keys(allowed).length === 0) return;
        const cur = await getConfig();
        // Config and projection in one write, BEFORE resolving: callers
        // sequence "patch → re-apply translation", and the re-apply reads the
        // projection — it must already hold this patch.
        await commit({ ...cur, ...allowed });
      });
      patchChain = run.catch(() => {}); // a failed patch must not jam the chain
      return run;
    },
  });

  // Mirror now (covers install/update/migrations while the SW was down) and on
  // every subsequent change. storage.onChanged wakes the SW, so the projection
  // can't go stale while it sleeps.
  // Only this background queue may seed defaults. An options-page read must
  // never write a stale seed over a newer saved configuration.
  const initialize = () =>
    enqueueWrite(async () => {
      await initializeConfig();
      await syncProjection();
      await browser.alarms.clear(INITIALIZATION_ALARM);
    }).catch(async () => {
      console.warn('[config] configuration startup did not complete; scheduling a retry in one minute');
      await browser.alarms.create(INITIALIZATION_ALARM, { delayInMinutes: 1 });
    });
  const reportRetryError = () => console.warn('[config] configuration retry could not be scheduled');
  browser.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === INITIALIZATION_ALARM) void initialize().catch(reportRetryError);
  });
  void initialize().catch(reportRetryError);
}
