import { subtitleFingerprint, type PlaybackState, type SubtitleTrack } from '@/core/subtitles';
import { recordSubtitleDiagnostic as diagnostic } from '@/core/subtitles/diagnostics';
import { LiveSubtitleBuffer } from '@/core/subtitles/live';
import { PROJECT_PREFIX } from '@/constants';
import type { VideoPlatformAdapter, VideoSubtitleSourceEvent } from '../platform';
import {
  BRIDGE_REQUEST,
  isYoutubeEmbed,
  isYoutubeShorts,
  validBridgeResponse,
  youtubeVideoId,
} from './bridge-protocol';
import { parseYouTubeTimedText } from './parser';
import { youtubePlayer } from './player';
import { captionLanguage } from './target-track';

/** YouTube DOM, native-caption custody and page protocol stay behind the platform boundary. */
export function createYoutubeAdapter(
  win: Window,
  currentVideoId = () => youtubeVideoId(win.location.href)
): VideoPlatformAdapter | null {
  const videoId = currentVideoId();
  const player = youtubePlayer(win);
  const video = player?.querySelector<HTMLVideoElement>('video');
  if (!videoId || !player || !video) return null;
  // Modern embeds put their touch-control overlay beside #movie_player in body.
  // Stay above that sibling stacking context and inside element fullscreen.
  const resolveMount = () => {
    if (isYoutubeShorts(win.location.href)) {
      const fullscreen = win.document.fullscreenElement;
      const container = player.closest<HTMLElement>('#player-container') ?? player;
      // Shorts fullscreen can target <html>; retain the video's own bounds.
      return fullscreen?.contains(player) && !fullscreen.contains(container) ? (fullscreen as HTMLElement) : container;
    }
    if (!isYoutubeEmbed(win.location.href)) return player;
    const fullscreen = win.document.fullscreenElement;
    return fullscreen && fullscreen.nodeType === 1 && fullscreen.contains(player)
      ? (fullscreen as HTMLElement)
      : win.document.body;
  };
  let active = false,
    disposed = false,
    startedAt = 0,
    trackId = '',
    rawTrack = '',
    domLanguage: string | undefined;
  let awaitingSeekCaption = false;
  let wasSeeking = false;
  let freshDuringSeek = false;
  let live = false;
  let liveRevision = 0;
  let liveEpoch = 0;
  const liveBuffer = new LiveSubtitleBuffer();
  const liveFloor = () => (video.seekable.length ? video.seekable.start(0) * 1000 : 0);
  const publishLive = (info: { id: string; language: string; kind: 'manual' | 'auto' }) => {
    emit({
      type: 'track',
      incremental: true,
      sessionVersion: 0,
      track: {
        videoId,
        ...info,
        contentVersion: `live:${liveEpoch}:${trackId}`,
        cues: liveBuffer.cues,
      },
    });
  };
  let liveInfo: { id: string; language: string; kind: 'manual' | 'auto' } | null = null;
  let observer: MutationObserver | null = null,
    captionContainer: Element | null = null;
  let hiddenStyle: HTMLStyleElement | null = null;
  const custodyAttribute = `data-${PROJECT_PREFIX}-subtitle-custody`;
  const custodyId = win.crypto.randomUUID();
  let frameId: number | null = null;
  let lastReadAt = -Infinity;
  let lastCacheUsage = '';
  let retryTimer: number | null = null;
  let observation = 0,
    lastText: string | null = null;
  const sourceListeners = new Set<(event: VideoSubtitleSourceEvent) => void>();
  const playbackListeners = new Set<(state: PlaybackState) => void>();
  const frameListeners = new Set<() => void>();
  const requests = new Map<string, number>();
  const targetRequests = new Map<string, number>();
  let targetLanguage = '',
    targetTrackId = '',
    rawTarget = '';
  let lastTargetReadAt = -Infinity;
  let emittedTarget = '';
  /** Every poll answers for the target track; only a different answer is news. */
  const emitTarget = (track: SubtitleTrack | null, pending = false) => {
    if (!active) return;
    const next = JSON.stringify([targetLanguage, track?.contentVersion, pending]);
    if (next === emittedTarget) return;
    emittedTarget = next;
    emit({ type: 'targetTrack', track, language: targetLanguage, pending });
  };
  const forgetTarget = () => {
    targetTrackId = '';
    rawTarget = '';
    targetRequests.clear();
  };
  const clearTarget = () => {
    forgetTarget();
    emitTarget(null, !!targetLanguage && !live);
  };
  const readTarget = (resetRetry = false) => {
    if (!active || !targetLanguage || live || Date.now() - lastTargetReadAt < 200) return;
    lastTargetReadAt = Date.now();
    const requestId = win.crypto.randomUUID();
    targetRequests.set(requestId, Date.now());
    for (const [id, time] of targetRequests) if (Date.now() - time > 15_000) targetRequests.delete(id);
    win.postMessage(
      {
        type: BRIDGE_REQUEST,
        version: 1,
        requestId,
        videoId,
        action: 'read',
        enableCaptions: false,
        targetLanguage,
        knownTrackId: rawTarget ? targetTrackId : '',
        resetRetry,
      },
      win.location.origin
    );
  };
  const adPlaying = () => player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting');
  const snapshot = (): PlaybackState => ({
    timeMs: video.currentTime * 1000,
    paused: video.paused,
    playbackRate: video.playbackRate,
    seeking: video.seeking,
    adPlaying: adPlaying(),
  });
  const emit = (event: VideoSubtitleSourceEvent) => {
    if (active) sourceListeners.forEach((listener) => listener(event));
  };
  const bridge = (action: 'read' | 'stop', resetRetry = false) => {
    if (action === 'read') {
      const elapsed = Date.now() - lastReadAt;
      if (resetRetry && elapsed < 200) {
        if (retryTimer === null)
          retryTimer = win.setTimeout(() => {
            retryTimer = null;
            if (active) bridge('read', true);
          }, 200 - elapsed);
        return;
      }
      if (!resetRetry && (retryTimer !== null || elapsed < 200)) return;
      lastReadAt = Date.now();
    } else {
      if (retryTimer !== null) win.clearTimeout(retryTimer);
      retryTimer = null;
      lastReadAt = -Infinity;
    }
    const requestId = win.crypto.randomUUID();
    if (action === 'read') requests.set(requestId, Date.now());
    for (const [id, time] of requests) if (Date.now() - time > 15_000) requests.delete(id);
    win.postMessage(
      {
        type: BRIDGE_REQUEST,
        version: 1,
        requestId,
        videoId,
        action,
        enableCaptions: true,
        knownTrackId: rawTrack ? trackId : '',
        resetRetry: resetRetry || undefined,
      },
      win.location.origin
    );
    if (action === 'read') readTarget(resetRetry);
  };
  const readDom = () => {
    if (
      !active ||
      awaitingSeekCaption ||
      (!live && rawTrack) ||
      Date.now() - startedAt < 2500 ||
      video.seeking ||
      adPlaying()
    )
      return;
    const text = Array.from(captionContainer?.querySelectorAll('.ytp-caption-segment') ?? [])
      .map((el) => el.textContent ?? '')
      .join(' ');
    if (text === lastText) return;
    lastText = text;
    observation += 1;
    emit({ type: 'currentText', snapshot: { text, observation, contentVersion: observation, sessionVersion: 0 } });
  };
  const bindCaptions = () => {
    const next = player.querySelector('.ytp-caption-window-container');
    if (next === captionContainer) return;
    observer?.disconnect();
    captionContainer = next;
    if (next && !video.seeking) awaitingSeekCaption = false;
    if (next) {
      observer = new MutationObserver(() => {
        // Polling cannot establish freshness after a seek; a new DOM observation can.
        if (video.seeking) freshDuringSeek = true;
        else awaitingSeekCaption = false;
        readDom();
      });
      observer.observe(next, { subtree: true, childList: true, characterData: true });
    }
  };
  const cancelFrames = () => {
    if (frameId !== null) video.cancelVideoFrameCallback?.(frameId);
    frameId = null;
  };
  const frame = () => {
    frameId = null;
    if (!active || win.document.visibilityState === 'hidden' || !frameListeners.size) return;
    frameListeners.forEach((listener) => listener());
    frameId = video.requestVideoFrameCallback?.(frame) ?? null;
  };
  const startFrames = () => {
    if (active && frameId === null && win.document.visibilityState !== 'hidden' && frameListeners.size)
      frameId = video.requestVideoFrameCallback?.(frame) ?? null;
  };
  const playbackChanged = (event?: Event) => {
    if (!active) return;
    if (live && (event?.type === 'emptied' || event?.type === 'loadedmetadata')) {
      liveBuffer.clear();
      liveRevision = 0;
      liveEpoch += 1;
      requests.clear();
      lastText = null;
      awaitingSeekCaption = true;
      observer?.takeRecords();
      emit({ type: 'reset' });
    }
    const state = snapshot();
    if (state.seeking || state.adPlaying) {
      lastText = null;
      if (!wasSeeking) {
        observer?.takeRecords();
        freshDuringSeek = false;
      }
      awaitingSeekCaption = true;
    }
    if (wasSeeking && !state.seeking && freshDuringSeek) awaitingSeekCaption = false;
    wasSeeking = !!state.seeking;
    playbackListeners.forEach((listener) => listener(state));
    readDom();
    startFrames();
  };
  const visibilityChanged = () => {
    if (win.document.visibilityState === 'hidden') cancelFrames();
    else {
      playbackChanged();
      startFrames();
    }
  };
  const restoreNative = () => {
    if (player.getAttribute(custodyAttribute) === custodyId) player.removeAttribute(custodyAttribute);
  };
  const releaseCustody = () => {
    restoreNative();
    hiddenStyle?.remove();
    hiddenStyle = null;
  };
  const onMessage = (message: MessageEvent) => {
    if (
      message.source !== win ||
      message.origin !== win.location.origin ||
      !active ||
      !validBridgeResponse(message.data)
    )
      return;
    const data = message.data;
    if (
      (requests.has(data.requestId) || targetRequests.has(data.requestId)) &&
      data.snapshot.videoId === videoId &&
      currentVideoId() === videoId &&
      data.cacheUsage
    ) {
      const usage = JSON.stringify(data.cacheUsage);
      if (usage !== lastCacheUsage) {
        lastCacheUsage = usage;
        diagnostic({
          event: 'cache-budget',
          count: data.cacheUsage.entries,
          bytes: data.cacheUsage.bytes,
          cues: data.cacheUsage.cues,
        });
      }
    }
    if (targetRequests.has(data.requestId)) {
      if (
        !targetLanguage ||
        data.snapshot.videoId !== videoId ||
        currentVideoId() !== videoId ||
        data.snapshot.ad ||
        adPlaying()
      )
        return;
      const target = data.snapshot.track;
      if (
        data.snapshot.live ||
        !target ||
        target.kind !== 'manual' ||
        captionLanguage(target.language) !== captionLanguage(targetLanguage)
      ) {
        forgetTarget();
        emitTarget(null);
        return;
      }
      if (targetTrackId !== target.id) {
        rawTarget = '';
        targetTrackId = target.id;
        emitTarget(null, !data.error);
      }
      if (data.error) emitTarget(null);
      if (data.text && data.text !== rawTarget) {
        try {
          const cues = parseYouTubeTimedText(data.text);
          if (!cues.length) return;
          rawTarget = data.text;
          emitTarget({
            videoId,
            ...target,
            contentVersion: subtitleFingerprint(`${targetTrackId}:${rawTarget}`),
            cues,
          });
        } catch {
          /* Invalid target data falls back to the existing translation path. */
        }
      }
      return;
    }

    if (!requests.has(data.requestId) || data.snapshot.videoId !== videoId || currentVideoId() !== videoId) return;
    if (data.text && data.text !== rawTrack && data.acquisition)
      diagnostic({ event: `source-${data.acquisition}`, durationMs: data.durationMs });
    if (data.retryDelayMs) diagnostic({ event: 'retry-scheduled', delayMs: data.retryDelayMs });
    if (data.snapshot.ad || adPlaying()) {
      playbackChanged();
      return;
    }
    if (domLanguage !== data.snapshot.domLanguage) {
      domLanguage = data.snapshot.domLanguage;
      if (live) {
        liveBuffer.clear();
        liveRevision = 0;
        liveEpoch += 1;
        liveInfo = null;
      }
      lastText = null;
    }
    if (live !== !!data.snapshot.live) {
      live = !!data.snapshot.live;
      clearTarget();
      rawTrack = '';
      liveBuffer.clear();
      liveRevision = 0;
      liveEpoch += 1;
      liveInfo = null;
      lastText = null;
    }
    const nextTrackId = data.snapshot.track?.id ?? '';
    if (trackId !== nextTrackId) {
      trackId = nextTrackId;
      rawTrack = '';
      liveBuffer.clear();
      liveRevision = 0;
      liveEpoch += 1;
      liveInfo = null;
      lastText = null;
    }
    emit({
      type: 'metadata',
      value: {
        videoId,
        title: data.snapshot.title,
        language: data.snapshot.track?.language ?? 'auto',
        domLanguage: data.snapshot.domLanguage,
        live,
        trackId,
        hasTracks: data.snapshot.hasTracks,
      },
    });
    if (live && data.text && data.liveRevision && data.liveRevision > liveRevision && data.snapshot.track) {
      try {
        const cues = parseYouTubeTimedText(data.text);
        liveRevision = data.liveRevision;
        liveInfo = data.snapshot.track;
        if (liveBuffer.merge(cues, video.currentTime * 1000, liveFloor())) publishLive(liveInfo);
      } catch {
        // Malformed or unsupported live packets must leave native DOM fallback usable.
      }
    } else if (!live && data.text && data.text !== rawTrack && data.snapshot.track) {
      try {
        const cues = parseYouTubeTimedText(data.text);
        if (!cues.length) throw new Error('empty');
        // The runtime receives current media state before it adopts the recovered track.
        playbackListeners.forEach((listener) => listener(snapshot()));
        rawTrack = data.text;
        emit({
          type: 'track',
          sessionVersion: 0,
          track: {
            videoId,
            ...data.snapshot.track,
            contentVersion: subtitleFingerprint(`${trackId}:${data.text}`),
            cues,
          },
        });
      } catch {
        diagnostic({ event: 'parse-failed' });
        emit({ type: 'unavailable', reason: 'fetch-failed', retryable: true });
      }
    } else if (!rawTrack && (!data.snapshot.hasTracks || data.error))
      emit({
        type: 'unavailable',
        reason: !data.snapshot.hasTracks ? 'no-captions' : data.error === 'rateLimit' ? 'rate-limited' : 'fetch-failed',
        retryable: !!data.snapshot.hasTracks,
      });
    readDom();
  };
  const events = ['timeupdate', 'seeking', 'seeked', 'ratechange', 'play', 'pause', 'loadedmetadata', 'emptied'];
  const stop = () => {
    if (!active) return;
    active = false;
    bridge('stop');
    requests.clear();
    forgetTarget();
    emittedTarget = '';
    lastTargetReadAt = -Infinity;
    observer?.disconnect();
    observer = null;
    captionContainer = null;
    cancelFrames();
    releaseCustody();
    rawTrack = '';
    trackId = '';
    domLanguage = undefined;
    awaitingSeekCaption = false;
    wasSeeking = false;
    freshDuringSeek = false;
    live = false;
    liveBuffer.clear();
    liveInfo = null;
    liveRevision = 0;
    liveEpoch += 1;
    lastText = null;
  };
  const dispose = () => {
    if (disposed) return;
    stop();
    releaseCustody();
    disposed = true;
    events.forEach((name) => video.removeEventListener(name, playbackChanged));
    win.document.removeEventListener('visibilitychange', visibilityChanged);
    win.removeEventListener('message', onMessage);
    sourceListeners.clear();
    playbackListeners.clear();
    frameListeners.clear();
  };
  events.forEach((name) => video.addEventListener(name, playbackChanged));
  win.document.addEventListener('visibilitychange', visibilityChanged);
  win.addEventListener('message', onMessage);
  return {
    id: 'youtube',
    capabilities: { timeline: true, currentText: true, trackSelection: false, adDetection: true, fullscreen: true },
    videoId: () => videoId,
    mount: resolveMount,
    media: () => video,
    matches: () =>
      currentVideoId() === videoId && youtubePlayer(win) === player && player.querySelector('video') === video,
    playback: {
      snapshot,
      subscribe(listener) {
        playbackListeners.add(listener);
        return () => playbackListeners.delete(listener);
      },
      subscribeFrames(listener) {
        frameListeners.add(listener);
        startFrames();
        return () => {
          frameListeners.delete(listener);
          if (!frameListeners.size) cancelFrames();
        };
      },
      dispose() {
        playbackListeners.clear();
        frameListeners.clear();
        cancelFrames();
      },
    },
    source: {
      subscribe(listener) {
        sourceListeners.add(listener);
        return () => sourceListeners.delete(listener);
      },
      dispose() {
        sourceListeners.clear();
      },
    },
    hideNativeCaptions() {
      if (!hiddenStyle) {
        hiddenStyle = win.document.createElement('style');
        hiddenStyle.textContent = `[${custodyAttribute}="${custodyId}"] .ytp-caption-window-container { visibility: hidden !important; }`;
      }
      // The overlay is kept as the player's last child, so the rule goes first and
      // stays there: only the attribute changes as cues come and go.
      if (hiddenStyle.parentNode !== player) player.prepend(hiddenStyle);
      player.setAttribute(custodyAttribute, custodyId);
      return restoreNative;
    },
    start() {
      if (active || disposed) return;
      active = true;
      startedAt = Date.now();
      bindCaptions();
      bridge('read');
      playbackChanged();
      startFrames();
    },
    stop,
    dispose,
    poll() {
      if (!active) return;
      bindCaptions();
      if (liveInfo && liveBuffer.merge([], video.currentTime * 1000, liveFloor())) publishLive(liveInfo);
      bridge('read');
      playbackChanged();
    },
    setTargetLanguage(language = '') {
      if (language === targetLanguage) return;
      if (targetLanguage)
        win.postMessage(
          {
            type: BRIDGE_REQUEST,
            version: 1,
            requestId: win.crypto.randomUUID(),
            videoId,
            action: 'stop',
            targetLanguage,
          },
          win.location.origin
        );
      targetLanguage = language;
      lastTargetReadAt = -Infinity;
      clearTarget();
      readTarget();
    },
    retry() {
      if (active) {
        lastText = null;
        readDom();
        bridge('read', true);
      }
    },
  };
}
