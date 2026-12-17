/**
 * Host-page translation content script. Unlike the template's shadow-UI demo,
 * this injects translation into the HOST DOM (next to each source block), so it runs
 * with `cssInjectionMode: 'manual'` — the translation styles come via
 * adoptedStyleSheets (see dom/inject/styles), not a shadow surface. In-page
 * React UI (selection popover + floating launcher) lives in the separate `float-ui.content` entrypoint.
 */

import { defineContentScript } from '#imports';
import { onMessage, sendMessage, type PageTranslationState } from '@/core/messaging';
import {
  emitPageTranslationState,
  onFreshTranslation,
  onPageTranslationStateQuery,
  onSetPageTranslation,
} from '@/core/page-translation-bridge';
import { humanizeError } from '@/react-app/error-copy';
import { PROJECT_PREFIX, SHADOW_ATTACH_SIGNAL } from '@/constants';
import { effectiveHostname, InputTranslator } from '@/dom/input';
import { closeInjectorPort } from '@/dom/input/port-handshake';
import { PageTranslator } from '@/dom/page-translation';
import { syncUiLocaleFrom } from '@/i18n';
import { getPublicConfig, watchPublicConfig, type PublicConfig } from '@/services/config/public';
import { isInputTranslationAllowed, isSiteEnabled, shouldAutoTranslate } from '@/services/config/site-control';
import { followTopFrame } from './follow-top';

const INPUT_CONTEXT_RETRIES_MS = [500, 2000];
const PAGE_OWNER = Symbol.for(`${PROJECT_PREFIX}:page-translation-owner`);

async function embeddedInputHosts(): Promise<string[]> {
  // A readable parent doesn't prove the background can verify an inherited
  // origin. Ask it before taking over Space in about:blank and srcdoc.
  const hostname = location.hostname;
  try {
    const topHost = window.top?.location.hostname;
    if (hostname && topHost) return [topHost, hostname];
  } catch {
    // The background can read the top URL even when the frame cannot.
  }
  // An about:blank popup's own script may not be up yet when its frames ask
  // the background about it: ask again a little later.
  for (const delay of [0, ...INPUT_CONTEXT_RETRIES_MS]) {
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    const context = await sendMessage('getInputContext', undefined).catch(() => null);
    if (context) return context.hosts;
  }
  return [];
}

export default defineContentScript({
  matches: ['http://*/*', 'https://*/*'],
  // Input translation must reach fields INSIDE frames (TinyMCE's default
  // iframe mode, embedded comment widgets) — keydown listeners are per-document.
  // matchAboutBlank covers editor-spawned about:blank/srcdoc frames.
  allFrames: true,
  matchAboutBlank: true,
  cssInjectionMode: 'manual',
  async main(ctx) {
    // document.open() removes WXT's document listener but leaves the old
    // root observer alive. Safari can then inject a second copy in this
    // isolated world. Retire the previous owner before registering handlers.
    const frame = window as Window & { [PAGE_OWNER]?: typeof ctx };
    frame[PAGE_OWNER]?.abort();
    frame[PAGE_OWNER] = ctx;
    let invalidated = false;
    ctx.onInvalidated(() => {
      if (frame[PAGE_OWNER] === ctx) delete frame[PAGE_OWNER];
      invalidated = true;
      closeInjectorPort();
    });
    // Sub-frames never own page translation: they follow the top document's
    // live state through the background (services/page-session). Content that
    // lives in a cross-origin iframe is otherwise never translated.
    const isTop = window.self === window.top;

    // Re-translate cutoff (epoch ms) for this frame's page AND input
    // translation: cached translations written before it are skipped. The top
    // frame sets it from the floating ball's Re-translate; a sub-frame copies
    // the top's. It lives only in this content script's memory, so a reload or
    // closing the page (or an extension reload re-injecting the script) drops
    // it; stopping translation, SPA navigation and BFCache keep it.
    let freshSince: number | undefined;
    // A sub-frame's input translation waits until the first top-frame state is
    // APPLIED (fallback included), so its first request already carries the
    // inherited cutoff. The top frame owns the value and never waits.
    let markReady = () => {};
    const ready = isTop ? Promise.resolve() : new Promise<void>((resolve) => (markReady = resolve));
    const inputFreshSince = () => ready.then(() => freshSince);

    // Keep input policy and gesture settings live in every frame. A sub-frame
    // learns its embedding site first; until then its input translation is off.
    let inputHosts = isTop ? [effectiveHostname()].filter(Boolean) : [];
    let latestInputConfig: PublicConfig | undefined;
    let inputTranslator: InputTranslator | null = null;
    let inputSignature = '';
    const applyInputConfig = (config: PublicConfig) => {
      if (invalidated) return;
      latestInputConfig = config;
      syncUiLocaleFrom(config);
      const enabled = isInputTranslationAllowed(config, inputHosts);
      const signature = JSON.stringify([
        enabled,
        config.translate.source,
        config.inputTranslation.target,
        config.inputTranslation.triggerCount,
      ]);
      if (signature === inputSignature) return;
      inputSignature = signature;
      inputTranslator?.stop();
      inputTranslator = enabled
        ? new InputTranslator({
            source: config.translate.source,
            defaultTarget: config.inputTranslation.target,
            count: config.inputTranslation.triggerCount,
            freshSince: inputFreshSince,
          })
        : null;
      inputTranslator?.start();
    };
    ctx.onInvalidated(watchPublicConfig(applyInputConfig));
    ctx.onInvalidated(() => inputTranslator?.stop());
    // about:blank/srcdoc frames have no hostname of their own: gate them by the
    // site that created them, and skip them when it is unknown, as input
    // translation does.
    const siteAllowed = (config: PublicConfig) => {
      const hostname = effectiveHostname();
      return !!hostname && isSiteEnabled(config.siteControl, hostname);
    };
    let translator: PageTranslator | null = null;
    // Monotonic intent counter. Starting reads config asynchronously, so two
    // near-simultaneous triggers (e.g. the ball's Translate this page + a command toggle)
    // could both get past the await, each `new PageTranslator()`, and the later write
    // would ORPHAN the earlier instance (a live, unstoppable MutationObserver).
    // Every apply/stop bumps the generation; an apply that finds its generation
    // superseded after the await does nothing at all — so only the latest
    // intent ever materialises a translator or publishes a state.
    let generation = 0;
    // Top frame: a cutoff was set that sub-frames have not been told about yet.
    // Any publish tells them (the background re-broadcasts it to every frame).
    let unnotified = false;

    /**
     * Top frame only: a state TRANSITION — the ball's mirror plus the tab's
     * session record, whose write the background re-broadcasts to every frame.
     * Assumes the message is delivered; a failed send is not retried.
     */
    const publish = (enabled: boolean) => {
      if (!isTop) return;
      unnotified = false;
      emitPageTranslationState(enabled); // keep the floating ball in sync
      // Remember this tab is translating (origin-scoped) so a full navigation
      // (forum pagination) restores it — see services/page-session.
      void sendMessage('setTabPageTranslation', { enabled, origin: location.origin });
    };

    const teardown = () => {
      const running = translator;
      translator = null;
      running?.stop();
    };

    /**
     * Prepare, then swap: read config while any running translator keeps
     * working (so state queries, the ball and flip never see a transient "off"),
     * then — only if this is still the latest intent — replace it synchronously
     * and publish once. Returns whether translation is now active.
     */
    const apply = async (): Promise<boolean> => {
      if (invalidated) return false;
      const gen = ++generation;
      let config: PublicConfig;
      try {
        config = await getPublicConfig();
      } catch (error) {
        // Superseded/invalidated first, before touching any state: a stale
        // failure must not publish (or consume) a newer intent's cutoff.
        if (invalidated || gen !== generation) return !invalidated && translator !== null;
        console.warn('[page-translation] config unavailable; keeping the current state', error);
        // The running translator stays. Only a cutoff the sub-frames have not
        // heard of yet is worth a publish of the unchanged state.
        if (unnotified) publish(translator !== null);
        return translator !== null;
      }
      if (invalidated || gen !== generation) return !invalidated && translator !== null; // superseded mid-await
      // `never` blocks even MANUAL triggers (the documented site-control
      // contract). Gating here — the single apply() chokepoint — covers every
      // path into translation: popup, command, and the floating ball alike.
      if (!siteAllowed(config) || !document.body) {
        const wasActive = translator !== null;
        teardown();
        if (wasActive || unnotified) publish(false);
        return false;
      }
      teardown();
      const next = new PageTranslator(document.body, {
        source: config.translate.source,
        target: config.translate.target,
        displayMode: config.appearance.displayMode,
        skipLanguages: config.translate.skipLanguages,
        pageContext: config.translate.pageContext,
        richText: config.translate.richText,
        bilingualStyle: config.appearance.bilingualStyle,
        translationFont: config.appearance.translationFont,
        paragraphInterleave: config.appearance.paragraphInterleave,
        freshSince: () => freshSince,
        // Site rules follow the site this frame belongs to (srcdoc/about:blank inherit it).
        domain: effectiveHostname() || undefined,
        // Failure copy is resolved HERE, at the layer that owns i18n — and per
        // call, because the interface language follows translate.target and can
        // change while a page is translated.
        errorText: humanizeError,
      });
      try {
        next.start();
      } catch (error) {
        // start() installs styles, then observers: undo whatever got in.
        console.warn('[page-translation] start failed', error);
        try {
          next.stop();
        } catch {
          // already broken; nothing more to undo
        }
        publish(false);
        return false;
      }
      translator = next;
      publish(true);
      return true;
    };

    /** Begin whole-page translation; a no-op when already active. Returns whether it is now active. */
    const start = async (): Promise<boolean> => {
      if (invalidated) return false;
      if (translator) return true;
      return apply();
    };

    const stop = () => {
      generation++; // supersede any in-flight apply()
      teardown();
      publish(false);
    };

    /**
     * Context invalidated (extension update/reload, or a re-injected owner):
     * clean up locally, publish nothing. The user did not turn translation
     * off, so the tab's session record must survive for the next document,
     * and a re-injected owner's own record must not be overwritten.
     */
    const shutdown = () => {
      generation++;
      teardown();
    };

    // MAIN-world attachShadow signal (editor-injector.content/shadow-registry):
    // a root attached after its host was walked is invisible to the observers —
    // nudge the translator's debounced rescan. Same-window + same-origin + our
    // marker only; everything else is page noise.
    const onShadowSignal = (e: MessageEvent) => {
      if (e.source !== window || e.origin !== location.origin) return;
      if ((e.data as { source?: string } | null)?.source !== SHADOW_ATTACH_SIGNAL) return;
      translator?.notifyShadowAttached();
    };
    window.addEventListener('message', onShadowSignal);
    ctx.onInvalidated(() => window.removeEventListener('message', onShadowSignal));

    if (!isTop) {
      // Everything here is registered before the first await, so neither a
      // slow nor a failed config read can leave the frame unsynced or deaf to
      // site policy.
      const refresh = followTopFrame<PageTranslationState>(
        () => sendMessage('getFramePageTranslation', undefined),
        (state) => {
          // Only a concrete cutoff replaces ours: a failed question's fallback
          // must not wipe it (it only ever changes on a new click in the top).
          if (state.freshSince !== undefined) freshSince = state.freshSince;
          markReady(); // before the invalidation check, or input could wait forever
          if (invalidated) return;
          // Re-apply on every change, as the top does: target/style may be new.
          if (state.enabled) void apply();
          else stop();
        },
        { enabled: false }
      );
      ctx.onInvalidated(onMessage('pageTranslationChanged', () => void refresh()));
      ctx.onInvalidated(shutdown);
      // A frame whose site becomes allowed again asks the top once more.
      // `undefined` until the first config is known; a change observed here
      // is newer than the bootstrap read below, which then must not overwrite it.
      let allowed: boolean | undefined;
      ctx.onInvalidated(
        watchPublicConfig((c) => {
          const now = siteAllowed(c);
          if (!now) stop();
          // Not yet known to be allowed (blocked, or still booting: the first
          // apply may have read a stale "blocked") → ask the top again.
          else if (allowed !== true) void refresh();
          else translator?.setDisplayMode(c.appearance.displayMode ?? 'bilingual');
          allowed = now;
        })
      );
      void refresh();
      // Two independent reads: a failed config read must not discard the
      // hosts (the config watcher would then never turn input translation on).
      void embeddedInputHosts().then((hosts) => {
        if (invalidated) return;
        inputHosts = hosts;
        if (latestInputConfig) applyInputConfig(latestInputConfig);
      });
      const config = await getPublicConfig();
      if (invalidated) return;
      applyInputConfig(latestInputConfig ?? config);
      allowed ??= siteAllowed(config);
      return;
    }

    // In-page floating ball ⇆ owner. Registered synchronously (before any await)
    // so the ball's mount-time state query is never missed. The ball is the only
    // other content script that talks to us; popup/command still use messaging.
    // The unsubscribe fns are torn down on context invalidation so a re-injected
    // owner (extension update / dev HMR without a page reload) can't leave a
    // stale handler on the shared bus responding alongside the fresh one.
    const offSet = onSetPageTranslation((enabled) => {
      // `true` always RE-applies (prepare, then swap) so the ball's Translate this page
      // re-translates with the latest target/style the panel just persisted.
      if (enabled) void apply();
      else stop();
    });
    const offFresh = onFreshTranslation(() => {
      if (invalidated) return;
      freshSince = Date.now();
      unnotified = true;
      void apply();
    });
    const offQuery = onPageTranslationStateQuery(() => emitPageTranslationState(translator !== null));
    // Injection order between the ball's script and this owner follows
    // entrypoint NAMES (WXT sorts content_scripts alphabetically) — a ball
    // that ran first may already have fired its mount-time QUERY into a bus
    // with no listener. One broadcast right after registering converges that
    // early bird; when we run first it's a harmless no-listener dispatch.
    emitPageTranslationState(translator !== null);

    // Frames inside an about:blank popup cannot see its site; the background asks here.
    ctx.onInvalidated(onMessage('getTopSite', () => effectiveHostname() || null));
    ctx.onInvalidated(onMessage('togglePageTranslation', ({ data }) => (data ? start() : (stop(), false))));
    ctx.onInvalidated(onMessage('flipPageTranslation', () => (translator ? (stop(), false) : start())));
    ctx.onInvalidated(
      onMessage(
        'getPageTranslationState',
        (): PageTranslationState => ({
          enabled: translator !== null,
          ...(freshSince !== undefined ? { freshSince } : {}),
        })
      )
    );

    // The three-state view (bilingual/translation-only/original-only) switches LIVE on an active
    // translation — one attribute write via setDisplayMode, never a
    // re-translate. (The ball/options edit appearance.displayMode; the
    // gateway's mirror echoes it here.)
    ctx.onInvalidated(
      watchPublicConfig((c) => {
        if (!siteAllowed(c)) stop();
        else translator?.setDisplayMode(c.appearance.displayMode ?? 'bilingual');
      })
    );

    // Back from the BFCache: the page kept its state, but the tab's session
    // record may have moved on (another page of the site turned translation
    // off or on meanwhile). Resync the record only: the frames did not change.
    const onPageShow = (e: PageTransitionEvent) => {
      if (!e.persisted || invalidated) return;
      void sendMessage('setTabPageTranslation', { enabled: translator !== null, origin: location.origin, quiet: true });
    };
    window.addEventListener('pageshow', onPageShow);

    ctx.onInvalidated(() => {
      offSet();
      offFresh();
      offQuery();
      window.removeEventListener('pageshow', onPageShow);
      shutdown();
    });

    // Any toggle (ball, popup, command, site policy) made while the initial
    // config loads is a newer intent than auto-start / session restore.
    const initGeneration = generation;
    const config = await getPublicConfig();
    if (invalidated) return;

    if (!inputSignature) applyInputConfig(config);
    if (generation !== initGeneration) return;

    // Whole-page translation auto-starts only on sites the user marked "always".
    if (shouldAutoTranslate(config.siteControl, location.hostname)) void start();

    // Restore a per-tab session translation across a FULL navigation (e.g. forum
    // pagination loads a new document with a fresh content script): if this tab
    // had translation on for THIS origin, re-apply it. `start()` still gates on
    // isSiteEnabled, so a `never` site won't be restored.
    if (!translator) {
      // A toggle made while this reply is in flight is newer: keep it.
      const gen = generation;
      const remembered = await sendMessage('getTabPageTranslation', undefined).catch(() => null);
      if (!invalidated && gen === generation && remembered?.enabled && remembered.origin === location.origin)
        void start();
    }
  },
});
