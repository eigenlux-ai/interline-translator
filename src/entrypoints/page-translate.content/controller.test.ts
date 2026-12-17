// @vitest-environment happy-dom
/**
 * The page-translation owner's state machine: prepare-then-swap re-apply, the
 * re-translate cutoff, and how sub-frames inherit it. Config reads are
 * scripted (resolve / reject / hold) so every interleaving is deterministic.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  onPageTranslationState,
  requestFreshTranslation,
  requestSetPageTranslation,
} from '@/core/page-translation-bridge';
import definition from '@/entrypoints/page-translate.content';

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (error: unknown) => void;
}
function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const state = vi.hoisted(() => ({
  config: {
    inputTranslation: { enabled: true, target: 'en', triggerCount: 3 },
    translate: { source: 'auto', target: 'zh-CN' },
    appearance: { displayMode: 'bilingual' },
    siteControl: { defaultMode: 'auto', rules: [] as Array<{ pattern: string; mode: string }> },
  },
  /** Scripted config reads, consumed in order; when empty a read resolves at once. */
  reads: [] as Array<Promise<unknown>>,
  watchers: [] as Array<(config: unknown) => void>,
  handlers: {} as Record<string, (message: { data: unknown }) => unknown>,
  sent: [] as Array<[string, unknown]>,
  frameAnswer: null as null | (() => Promise<unknown>),
  pages: [] as Array<{ opts: { freshSince?: () => number | undefined }; stopped: boolean }>,
  failNextStart: false,
  activeInputs: 0,
  inputs: [] as Array<{ freshSince?: () => Promise<number | undefined> }>,
  /** Scripted getInputContext answers, consumed in order; when empty, both sites. */
  inputContexts: [] as Array<{ hosts: string[] } | null>,
}));

vi.mock('#imports', () => ({ defineContentScript: (value: unknown) => value }));
vi.mock('@/services/config/public', () => ({
  getPublicConfig: () => state.reads.shift() ?? Promise.resolve(state.config),
  watchPublicConfig: (cb: (config: unknown) => void) => {
    state.watchers.push(cb);
    return () => {};
  },
}));
vi.mock('@/dom/input', () => ({
  effectiveHostname: () => 'example.test',
  InputTranslator: class {
    constructor(opts: { freshSince?: () => Promise<number | undefined> }) {
      state.inputs.push(opts);
    }
    start() {
      state.activeInputs++;
    }
    stop() {
      state.activeInputs--;
    }
  },
}));
vi.mock('@/dom/page-translation', () => ({
  PageTranslator: class {
    record: { opts: { freshSince?: () => number | undefined }; stopped: boolean };
    constructor(_root: unknown, opts: { freshSince?: () => number | undefined }) {
      this.record = { opts, stopped: false };
      state.pages.push(this.record);
    }
    start() {
      if (state.failNextStart) {
        state.failNextStart = false;
        throw new Error('observer install failed');
      }
    }
    stop() {
      this.record.stopped = true;
    }
    setDisplayMode() {}
    notifyShadowAttached() {}
  },
}));
vi.mock('@/core/messaging', () => ({
  onMessage: (type: string, handler: (message: { data: unknown }) => unknown) => {
    state.handlers[type] = handler;
    return () => {};
  },
  sendMessage: async (type: string, data: unknown) => {
    state.sent.push([type, data]);
    if (type === 'getFramePageTranslation') return state.frameAnswer ? state.frameAnswer() : { enabled: false };
    // The background resolves a cross-origin frame's embedding site from the sender.
    if (type === 'getInputContext') {
      const next = state.inputContexts.shift();
      return next === undefined ? { hosts: ['top.example', 'example.test'] } : next;
    }
    return null;
  },
}));
vi.mock('@/i18n', () => ({ syncUiLocaleFrom: vi.fn() }));
vi.mock('@/react-app/error-copy', () => ({ humanizeError: (s: string) => s }));
vi.mock('@/dom/input/port-handshake', () => ({ closeInjectorPort: vi.fn() }));

const flush = async () => {
  for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0));
};

let cleanups: Array<() => void> = [];
let emitted: boolean[] = [];
let offEmitted: () => void = () => {};

beforeEach(() => {
  state.reads = [];
  state.watchers = [];
  state.handlers = {};
  state.sent = [];
  state.frameAnswer = null;
  state.pages = [];
  state.failNextStart = false;
  state.inputs = [];
  state.activeInputs = 0;
  state.inputContexts = [];
  state.config.siteControl.defaultMode = 'auto';
  emitted = [];
  offEmitted = onPageTranslationState((active) => emitted.push(active));
});

afterEach(() => {
  cleanups.forEach((cb) => cb());
  cleanups = [];
  offEmitted();
});

/**
 * Run main() (top frame unless a test fakes window.top). `done` is wrapped: an
 * async function returning a promise would flatten it and wait for main().
 */
async function boot(): Promise<{ done: Promise<void> }> {
  const controller = new AbortController();
  cleanups.push(() => controller.abort());
  const done = (definition as unknown as { main: (ctx: unknown) => Promise<void> }).main({
    abort: () => controller.abort(),
    onInvalidated: (cb: () => void) => controller.signal.addEventListener('abort', cb),
  });
  await flush();
  return { done };
}

/** setTabPageTranslation payloads sent so far (each one is a broadcast to every frame). */
const published = () => state.sent.filter(([type]) => type === 'setTabPageTranslation').map(([, d]) => d);
const live = () => state.pages.filter((p) => !p.stopped);

/** Translation on with one instance, and a clean publish record. */
async function bootActive() {
  await boot();
  requestSetPageTranslation(true);
  await flush();
  expect(live()).toHaveLength(1);
  state.sent = [];
  emitted = [];
}

describe('top frame: re-translate', () => {
  it('sets a cutoff, swaps the translator once and publishes once', async () => {
    await bootActive();
    const before = state.pages[0];
    const now = vi.spyOn(Date, 'now').mockReturnValue(5_000);
    requestFreshTranslation();
    now.mockRestore();
    await flush();
    expect(before.stopped).toBe(true);
    expect(live()).toHaveLength(1);
    expect(live()[0].opts.freshSince?.()).toBe(5_000);
    expect(published()).toEqual([{ enabled: true, origin: location.origin }]);
    expect(emitted).toEqual([true]);
    expect(state.handlers.getPageTranslationState({ data: undefined })).toEqual({ enabled: true, freshSince: 5_000 });
  });

  it('keeps the old translator answering "on" while the config read is pending', async () => {
    await bootActive();
    const read = deferred<unknown>();
    state.reads.push(read.promise);
    requestFreshTranslation();
    await flush();
    expect(state.handlers.getPageTranslationState({ data: undefined })).toMatchObject({ enabled: true });
    expect(live()).toHaveLength(1);
    // flip sees "on", so a shortcut during the wait turns translation OFF (not on).
    expect(await state.handlers.flipPageTranslation({ data: undefined })).toBe(false);
    read.resolve(state.config);
    await flush();
    expect(live()).toHaveLength(0);
    expect(published()).toEqual([{ enabled: false, origin: location.origin }]);
  });

  it('stopping while a re-apply waits wins, and the late config does nothing', async () => {
    await bootActive();
    const read = deferred<unknown>();
    state.reads.push(read.promise);
    requestSetPageTranslation(true); // re-apply (e.g. target changed)
    await flush();
    requestSetPageTranslation(false);
    read.resolve(state.config);
    await flush();
    expect(live()).toHaveLength(0);
    expect(published()).toEqual([{ enabled: false, origin: location.origin }]);
    expect(emitted).toEqual([false]);
  });

  // A then B both wait for config; each succeeds or fails; either may settle first.
  for (const aOk of [true, false])
    for (const bOk of [true, false])
      for (const aFirst of [true, false])
        it(`two overlapping re-translates: A ${aOk ? 'ok' : 'fails'}, B ${bOk ? 'ok' : 'fails'}, ${
          aFirst ? 'A' : 'B'
        } settles first → only B publishes`, async () => {
          await bootActive();
          const a = deferred<unknown>();
          const b = deferred<unknown>();
          state.reads.push(a.promise, b.promise);
          requestFreshTranslation();
          await flush();
          requestFreshTranslation();
          await flush();
          const settle = (d: Deferred<unknown>, ok: boolean) =>
            ok ? d.resolve(state.config) : d.reject(new Error('storage unavailable'));
          const original = state.pages[0];
          const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
          if (aFirst) {
            settle(a, aOk);
            await flush();
            expect(published()).toEqual([]); // the superseded call never publishes
            expect(emitted).toEqual([]);
            settle(b, bOk);
            await flush();
          } else {
            settle(b, bOk);
            await flush();
            // B is the latest: it has already published, before A settles.
            expect(published()).toEqual([{ enabled: true, origin: location.origin }]);
            settle(a, aOk);
            await flush();
          }
          warn.mockRestore();
          // B always publishes exactly once (a swap on success, the unnotified
          // cutoff on failure), through both the ball bridge and the background.
          expect(published()).toEqual([{ enabled: true, origin: location.origin }]);
          expect(emitted).toEqual([true]);
          if (bOk) {
            expect(original.stopped).toBe(true); // replaced
            expect(state.pages).toHaveLength(2);
            expect(live()).toEqual([state.pages[1]]);
          } else {
            expect(state.pages).toHaveLength(1); // kept: nothing rebuilt
            expect(live()).toEqual([original]);
          }
        });

  it('a failed config read after a click keeps the translator and publishes the unchanged state once', async () => {
    await bootActive();
    const read = deferred<unknown>();
    state.reads.push(read.promise);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    requestFreshTranslation();
    read.reject(new Error('storage unavailable'));
    await flush();
    warn.mockRestore();
    expect(live()).toHaveLength(1);
    expect(state.pages).toHaveLength(1); // nothing rebuilt
    expect(published()).toEqual([{ enabled: true, origin: location.origin }]);
  });

  it('a failed config read without a new cutoff publishes nothing', async () => {
    await bootActive();
    state.reads.push(Promise.reject(new Error('storage unavailable')));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    requestSetPageTranslation(true);
    await flush();
    warn.mockRestore();
    expect(live()).toHaveLength(1);
    expect(published()).toEqual([]);
    expect(emitted).toEqual([]);
  });

  it("a stop after the click already told the frames, so a later failed read doesn't republish", async () => {
    await bootActive();
    const read = deferred<unknown>();
    state.reads.push(read.promise);
    requestFreshTranslation();
    await flush();
    requestSetPageTranslation(false); // publishes off → clears the unnotified mark
    read.resolve(state.config);
    await flush();
    state.sent = [];
    state.reads.push(Promise.reject(new Error('storage unavailable')));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    requestSetPageTranslation(true);
    await flush();
    warn.mockRestore();
    expect(published()).toEqual([]);
  });

  it('a translator whose start() throws is cleaned up and "off" is published', async () => {
    await bootActive();
    state.failNextStart = true;
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    requestFreshTranslation();
    await flush();
    warn.mockRestore();
    expect(state.pages.every((p) => p.stopped)).toBe(true);
    expect(published()).toEqual([{ enabled: false, origin: location.origin }]);
    expect(state.handlers.getPageTranslationState({ data: undefined })).toMatchObject({ enabled: false });
  });

  it('togglePageTranslation(true) while on does not rebuild', async () => {
    await bootActive();
    expect(await state.handlers.togglePageTranslation({ data: true })).toBe(true);
    await flush();
    expect(state.pages).toHaveLength(1);
    expect(published()).toEqual([]);
  });

  it('stopping translation keeps the cutoff', async () => {
    await bootActive();
    const now = vi.spyOn(Date, 'now').mockReturnValue(7_000);
    requestFreshTranslation();
    now.mockRestore();
    await flush();
    requestSetPageTranslation(false);
    expect(state.handlers.getPageTranslationState({ data: undefined })).toEqual({ enabled: false, freshSince: 7_000 });
    requestSetPageTranslation(true);
    await flush();
    expect(live()[0].opts.freshSince?.()).toBe(7_000);
    expect(await state.inputs.at(-1)?.freshSince?.()).toBe(7_000);
  });
});

/** Run the context-invalidation callbacks, as WXT does on an extension update/reload. */
function invalidate() {
  const run = cleanups;
  cleanups = [];
  run.forEach((cb) => cb());
}
function pageShow(persisted: boolean) {
  const e = new Event('pageshow');
  Object.defineProperty(e, 'persisted', { value: persisted });
  window.dispatchEvent(e);
}

describe('top frame: session record', () => {
  it('an invalidated context stops locally but leaves the session record alone', async () => {
    await bootActive();
    invalidate();
    await flush();
    expect(live()).toHaveLength(0);
    expect(published()).toEqual([]); // the user did not turn translation off
    expect(emitted).toEqual([]);
  });

  it('an apply still waiting for config when the context dies does nothing', async () => {
    await boot();
    const read = deferred<unknown>();
    state.reads.push(read.promise);
    requestSetPageTranslation(true);
    await flush();
    invalidate();
    read.resolve(state.config);
    await flush();
    expect(state.pages).toHaveLength(0);
    expect(published()).toEqual([]);
  });

  it('back from the BFCache, resyncs the record quietly with the live state', async () => {
    await bootActive();
    pageShow(true);
    await flush();
    expect(published()).toEqual([{ enabled: true, origin: location.origin, quiet: true }]);
    expect(emitted).toEqual([]); // nothing changed on the page itself
    expect(live()).toHaveLength(1);

    requestSetPageTranslation(false);
    await flush();
    state.sent = [];
    pageShow(true);
    await flush();
    expect(published()).toEqual([{ enabled: false, origin: location.origin, quiet: true }]);
  });

  it('an ordinary load, or a dead context, resyncs nothing', async () => {
    await bootActive();
    pageShow(false);
    await flush();
    expect(published()).toEqual([]);
    invalidate();
    pageShow(true);
    await flush();
    expect(published()).toEqual([]);
  });
});

describe('top frame: initialisation', () => {
  it('a stop during the initial config read keeps an "always" site from auto-starting', async () => {
    state.config.siteControl.defaultMode = 'always';
    const initial = deferred<unknown>();
    state.reads.push(initial.promise);
    const { done } = await boot();
    requestSetPageTranslation(false);
    initial.resolve(state.config);
    await done;
    await flush();
    expect(state.pages).toHaveLength(0);
  });

  it('an "always" site still auto-starts when nothing intervened', async () => {
    state.config.siteControl.defaultMode = 'always';
    await (
      await boot()
    ).done;
    await flush();
    expect(live()).toHaveLength(1);
  });
});

describe('top frame: site for its frames', () => {
  it("names this document's site to the background", async () => {
    await boot();
    expect(state.handlers.getTopSite({ data: undefined })).toBe('example.test');
  });
});

describe('sub-frames', () => {
  let topDescriptor: PropertyDescriptor | undefined;
  beforeEach(() => {
    topDescriptor = Object.getOwnPropertyDescriptor(window, 'top');
    Object.defineProperty(window, 'top', { configurable: true, get: () => ({}) });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    if (topDescriptor) Object.defineProperty(window, 'top', topDescriptor);
    else delete (window as { top?: unknown }).top;
  });

  it('keeps one active controller across repeated injections after document.open()', async () => {
    state.frameAnswer = async () => ({ enabled: true });
    for (let i = 0; i < 3; i++) {
      await boot(); // the old document lost the WXT invalidation listener
      expect(state.activeInputs).toBe(1);
      expect(live()).toHaveLength(1);
    }
    invalidate();
    expect(state.activeInputs).toBe(0);
    expect(live()).toHaveLength(0);
  });

  it.each(['about:blank', 'about:srcdoc'])('does not claim spaces in an unverified %s child', async (url) => {
    Object.defineProperty(window, 'top', { configurable: true, value: { location: { hostname: 'example.test' } } });
    vi.stubGlobal('location', new URL(url));
    state.inputContexts = [null, null, null];
    vi.useFakeTimers();
    try {
      const started = boot();
      await vi.advanceTimersByTimeAsync(3000);
      await started;
      expect(state.activeInputs).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('still accepts verified inherited frames with a readable top document', async () => {
    Object.defineProperty(window, 'top', { configurable: true, value: { location: { hostname: 'example.test' } } });
    vi.stubGlobal('location', new URL('about:blank'));
    state.inputContexts = [{ hosts: ['example.test'] }];
    await boot();
    expect(state.sent.some(([type]) => type === 'getInputContext')).toBe(true);
    expect(state.activeInputs).toBe(1);
  });

  it('a failed bootstrap config read still lets the next config turn input translation on', async () => {
    state.reads.push(Promise.reject(new Error('storage unavailable')));
    // main() itself rejects with that read; observe it at once (boot() would flush first).
    const done = (definition as unknown as { main: (ctx: unknown) => Promise<void> }).main({
      onInvalidated: (cb: () => void) => cleanups.push(cb),
    });
    await expect(done).rejects.toThrow('storage unavailable');
    await flush();
    expect(state.inputs).toHaveLength(0);
    state.watchers.forEach((cb) => cb(state.config)); // the next config change
    await flush();
    expect(state.inputs).toHaveLength(1); // the embedding hosts were kept
  });

  it('asks for its sites again while the top frame cannot answer yet', async () => {
    vi.useFakeTimers();
    try {
      state.inputContexts = [null, null];
      void (definition as unknown as { main: (ctx: unknown) => Promise<void> }).main({
        onInvalidated: (cb: () => void) => cleanups.push(cb),
      });
      await vi.advanceTimersByTimeAsync(0);
      expect(state.inputs).toHaveLength(0);
      await vi.advanceTimersByTimeAsync(500);
      expect(state.inputs).toHaveLength(0);
      await vi.advanceTimersByTimeAsync(2000);
      expect(state.inputs).toHaveLength(1);
      expect(state.sent.filter(([type]) => type === 'getInputContext')).toHaveLength(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it('stays off when the top frame never answers', async () => {
    vi.useFakeTimers();
    try {
      state.inputContexts = [null, null, null];
      void (definition as unknown as { main: (ctx: unknown) => Promise<void> }).main({
        onInvalidated: (cb: () => void) => cleanups.push(cb),
      });
      await vi.advanceTimersByTimeAsync(10_000);
      expect(state.inputs).toHaveLength(0);
      expect(state.sent.filter(([type]) => type === 'getInputContext')).toHaveLength(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it('input waits for the first applied state, then carries the inherited cutoff', async () => {
    const answer = deferred<unknown>();
    state.frameAnswer = () => answer.promise;
    await boot();
    const input = state.inputs.at(-1);
    let got: number | undefined | 'pending' = 'pending';
    void input?.freshSince?.().then((v) => (got = v));
    await flush();
    expect(got).toBe('pending');
    answer.resolve({ enabled: true, freshSince: 42 });
    await flush();
    expect(got).toBe(42);
    expect(live()[0].opts.freshSince?.()).toBe(42);
  });

  it('a stale first answer neither releases input nor overrides the newer one', async () => {
    const first = deferred<unknown>();
    const second = deferred<unknown>();
    const answers = [first, second];
    state.frameAnswer = () => answers.shift()!.promise;
    await boot();
    state.handlers.pageTranslationChanged({ data: undefined }); // a second question overlaps the first
    let got: number | undefined | 'pending' = 'pending';
    void state.inputs
      .at(-1)
      ?.freshSince?.()
      .then((v) => (got = v));
    first.resolve({ enabled: true, freshSince: 1 });
    await flush();
    expect(got).toBe('pending');
    second.resolve({ enabled: true, freshSince: 2 });
    await flush();
    expect(got).toBe(2);
  });

  it('a failed question releases input as "off" and keeps an inherited cutoff', async () => {
    const answers: Array<() => Promise<unknown>> = [
      async () => ({ enabled: true, freshSince: 9 }),
      async () => Promise.reject(new Error('Receiving end does not exist.')),
    ];
    state.frameAnswer = () => answers.shift()!();
    await boot();
    expect(live()).toHaveLength(1);
    state.handlers.pageTranslationChanged({ data: undefined });
    await flush();
    expect(live()).toHaveLength(0); // treated as off
    expect(await state.inputs.at(-1)?.freshSince?.()).toBe(9); // but the cutoff survives
  });

  it('a first question that fails still releases input, as "off" with no cutoff', async () => {
    const answer = deferred<unknown>();
    state.frameAnswer = () => answer.promise;
    await boot();
    let got: number | undefined | 'pending' = 'pending';
    void state.inputs
      .at(-1)
      ?.freshSince?.()
      .then((v) => (got = v));
    await flush();
    expect(got).toBe('pending');
    answer.reject(new Error('Receiving end does not exist.'));
    await flush();
    expect(got).toBeUndefined();
    expect(live()).toHaveLength(0);
  });

  it('re-syncs when the site turns allowed while the frame is still booting', async () => {
    // Bootstrap read held; the first apply reads "blocked"; then the policy
    // turns allowed; the stale bootstrap "blocked" lands last.
    const blocked = { ...state.config, siteControl: { defaultMode: 'never', rules: [] as never[] } };
    const bootstrap = deferred<unknown>();
    state.reads.push(bootstrap.promise, Promise.resolve(blocked));
    state.frameAnswer = async () => ({ enabled: true });
    await boot();
    expect(live()).toHaveLength(0); // the first apply saw "blocked"
    state.watchers.forEach((cb) => cb(state.config)); // now allowed
    await flush();
    bootstrap.resolve(blocked);
    await flush();
    expect(live()).toHaveLength(1);
  });

  it('releases input even when the context is invalidated before the first answer', async () => {
    const answer = deferred<unknown>();
    state.frameAnswer = () => answer.promise;
    await boot();
    const input = state.inputs.at(-1);
    cleanups.forEach((cb) => cb());
    cleanups = [];
    let released = false;
    void input?.freshSince?.().then(() => (released = true));
    answer.resolve({ enabled: true, freshSince: 3 });
    await flush();
    expect(released).toBe(true);
    expect(live()).toHaveLength(0);
  });

  it('site policy is watched even when the initial config read fails', async () => {
    state.frameAnswer = async () => ({ enabled: true });
    state.reads.push(Promise.reject(new Error('storage unavailable')));
    const done = (definition as unknown as { main: (ctx: unknown) => Promise<void> }).main({
      onInvalidated: (cb: () => void) => cleanups.push(cb),
    });
    await done.catch(() => {});
    await flush();
    expect(live()).toHaveLength(1);
    state.watchers.forEach((cb) =>
      cb({
        ...state.config,
        siteControl: { defaultMode: 'never', rules: [] as Array<{ pattern: string; mode: string }> },
      })
    );
    expect(live()).toHaveLength(0);
  });

  it('never publishes: sub-frames only follow', async () => {
    state.frameAnswer = async () => ({ enabled: true, freshSince: 1 });
    await boot();
    expect(published()).toEqual([]);
  });
});
