// @vitest-environment happy-dom
import CodeMirror from 'codemirror';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { DATA_OMNI } from '@/constants';
import { PageTranslator as BasePageTranslator, type PageTranslatorOptions } from './page-translation';
import * as skipPolicyModule from './skip-policy';

/**
 * The happy-dom MutationObserver keep-alive shim (pinning happy-dom's
 * WeakRef'd record-dispatch closure against mid-test GC) lives in
 * vitest.setup.ts, global for every test file — see its write-up there for the
 * root-cause analysis of the flakiness this file used to show.
 */

/**
 * Every PageTranslator a test constructs. afterEach force-stops them all: a
 * test that dies mid-way must never leak a live observer / timer / stylesheet
 * into the next one (classic cross-test pollution). stop() is idempotent, so
 * the explicit in-test stop() calls stay as they are — they also assert the
 * teardown behaviour this wrapper cannot.
 */
const liveTranslators = new Set<BasePageTranslator>();
class PageTranslator extends BasePageTranslator {
  constructor(root: Element, opts: PageTranslatorOptions) {
    super(root, opts);
    liveTranslators.add(this);
  }
}

// Page translation now streams over the batch Port. We mock the client and keep
// `translateBatch` as the configurable backing fn (its `{ items }` arg + return
// `{ items }` mirror the old proxy shape, so the existing call-inspection tests
// and behaviour overrides carry over unchanged). The streamed result is replayed
// as per-segment `onSegDone` callbacks.
const { translateBatch, summarizePage, segStreams } = vi.hoisted(() => ({
  translateBatch: vi.fn(),
  summarizePage: vi.fn(),
  // Each stream's onSeg handler, in call order — lets a test replay raw
  // mid-flight deltas (the token-sweep and spinner-state paths are otherwise
  // unreachable, since the mock jumps straight to segDone).
  segStreams: [] as Array<(index: number, delta: string) => void>,
}));
vi.mock('@/services/translation/contract', () => ({
  getTranslationService: () => ({ summarizePage }),
}));
vi.mock('@/services/stream/batch-client', () => ({
  streamBatchTranslate: (
    meta: object,
    items: string[],
    handlers: { onSeg?: (index: number, delta: string) => void; onSegDone: (index: number, text: string) => void }
  ) => {
    if (handlers.onSeg) segStreams.push(handlers.onSeg);
    return {
      done: Promise.resolve(translateBatch({ items, ...meta })).then((res: { items: Array<string | undefined> }) => {
        res.items.forEach((text, i) => handlers.onSegDone(i + 1, text ?? ''));
      }),
      cancel: () => {},
    };
  },
}));

// Stub IntersectionObserver: report every observed element as immediately visible.
class IOStub {
  constructor(private cb: (entries: Array<{ isIntersecting: boolean; target: Element }>) => void) {}
  observe(el: Element) {
    this.cb([{ isIntersecting: true, target: el }]);
  }
  unobserve() {}
  disconnect() {}
}

// Manual observer for viewport/clipping and scroll-backlog regressions.
class ControlledIO {
  static instance: ControlledIO;
  readonly observed = new Set<Element>();
  constructor(private cb: (entries: Array<{ isIntersecting: boolean; target: Element }>) => void) {
    ControlledIO.instance = this;
  }
  observe(el: Element) {
    this.observed.add(el);
  }
  unobserve(el: Element) {
    this.observed.delete(el);
  }
  disconnect() {
    this.observed.clear();
  }
  emit(elements: Element[], isIntersecting: boolean) {
    this.cb(elements.filter((el) => this.observed.has(el)).map((target) => ({ target, isIntersecting })));
  }
}

// Default headroom covers the fill path's requestAnimationFrame hop (~16ms in
// happy-dom) even under CI load — 10ms flaked when the machine was busy.
const tick = (ms = 40) => new Promise((r) => setTimeout(r, ms));
// Shared outcome-poller for POSITIVE conditions — debounce chains + rAF hops
// fire arbitrarily late under suite load (a fixed 300ms and even a 3000ms
// budget both flaked in CI-like contention), so poll generously. NEGATIVE
// assertions (nothing should happen) keep their fixed waits — there the
// elapsed time IS the assertion.
const waitFor = async (cond: () => boolean, timeoutMs = 5000) => {
  const t0 = Date.now();
  while (!cond() && Date.now() - t0 < timeoutMs) await tick(20);
};

const waitForDone = async (count = 1, root: ParentNode = document) => {
  const done = () => root.querySelectorAll(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`);
  await waitFor(() => done().length === count);
  expect(done()).toHaveLength(count);
};

beforeEach(() => {
  summarizePage.mockReset();
  summarizePage.mockResolvedValue('');
  (globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver = IOStub;
  segStreams.length = 0;
  translateBatch.mockReset();
  translateBatch.mockImplementation(async ({ items }: { items: string[] }) => ({
    items: items.map((s) => `[t]${s}`),
    providerId: 'mock',
  }));
  // Fresh <body> per test: cheap per-test DOM isolation — every test's root is
  // a body no earlier test (or stray observer) can see, and module-level state
  // keyed on the root (page-context views) starts clean. Leaked observers are
  // stopped in afterEach; the keep-alive shim above makes live ones reliable.
  document.body.replaceWith(document.createElement('body'));
});

afterEach(() => {
  // Force-stop every instance a test constructed — belt and braces against
  // cross-test pollution from a test that died before its own pt.stop().
  for (const pt of liveTranslators) pt.stop();
  liveTranslators.clear();
  document.body.innerHTML = '';
});

describe('PageTranslator', () => {
  it('injects translation nodes with translated text for visible units', async () => {
    // ControlledIO, not IOStub: packing is a property of ONE observer delivery
    // (see enqueue — the flush timer is not reset per arrival), and discovery
    // is chunked across 0ms tasks under a 6ms budget. With an auto-visible
    // observer a busy machine splits the two <p>s across two scan chunks, the
    // first one's flush fires between them, and the packing assertion fails on
    // timing rather than on behaviour. Emitting both in one delivery tests the
    // contract the assertion is actually about.
    globalThis.IntersectionObserver = ControlledIO as unknown as typeof IntersectionObserver;
    document.body.innerHTML = '<p>Hello world</p><p>Second para</p>';
    const [first, second] = Array.from(document.querySelectorAll('p'));
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitFor(() => ControlledIO.instance.observed.has(first) && ControlledIO.instance.observed.has(second));
    ControlledIO.instance.emit([first, second], true);
    await waitForDone(2);

    const gloss = document.querySelectorAll(`[${DATA_OMNI.translated}]`);
    expect(gloss.length).toBe(2);
    expect(gloss[0].textContent).toContain('[t]Hello world');
    expect(gloss[1].textContent).toContain('[t]Second para');
    // Discovery may yield between units under load; each source must still be
    // requested exactly once, regardless of how the scheduler groups batches.
    expect(translateBatch.mock.calls.flatMap(([request]) => (request as { items: string[] }).items)).toEqual([
      'Hello world',
      'Second para',
    ]);
    pt.stop();
  });

  it.each(['scroll away', 'remove source', 'restart'])('rechecks async detection after %s', async (action) => {
    globalThis.IntersectionObserver = ControlledIO as unknown as typeof IntersectionObserver;
    document.body.innerHTML = '<p>Content awaiting language detection</p>';
    const el = document.querySelector('p')!;
    let release!: (skip: boolean) => void;
    const detect = vi
      .spyOn(skipPolicyModule, 'detectSaysSkip')
      .mockImplementationOnce(
        () =>
          new Promise<boolean>((resolve) => {
            release = resolve;
          })
      )
      .mockResolvedValue(false);
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    try {
      pt.start();
      await waitFor(() => ControlledIO.instance.observed.has(el));
      ControlledIO.instance.emit([el], true);
      await waitFor(() => !!release);
      expect(release).toBeTypeOf('function');
      if (action === 'scroll away') ControlledIO.instance.emit([el], false);
      else if (action === 'remove source') el.remove();
      else {
        pt.stop();
        pt.start();
      }
      release(false);
      await tick();
      expect(translateBatch).not.toHaveBeenCalled();
      expect(document.querySelector(`[${DATA_OMNI.translated}]`)).toBeNull();
      if (action !== 'remove source') {
        ControlledIO.instance.emit([el], true);
        await waitFor(() => translateBatch.mock.calls.length === 1);
        expect(translateBatch).toHaveBeenCalledOnce();
      }
    } finally {
      pt.stop();
      detect.mockRestore();
    }
  });

  it('waits for intersection instead of translating window-aligned but clipped content', async () => {
    globalThis.IntersectionObserver = ControlledIO as unknown as typeof IntersectionObserver;
    document.body.innerHTML = '<div style="overflow:hidden;height:20px"><p>Clipped panel content</p></div>';
    const el = document.querySelector('p')!;
    el.getBoundingClientRect = () => ({ top: 100, bottom: 140, left: 0, right: 200 }) as DOMRect;
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    try {
      pt.start();
      await waitFor(() => ControlledIO.instance.observed.has(el));
      ControlledIO.instance.emit([el], false);
      await tick();
      expect(translateBatch).not.toHaveBeenCalled();
      expect(document.querySelector('[data-omni-translated]')).toBeNull();
      ControlledIO.instance.emit([el], true);
      await waitFor(() => translateBatch.mock.calls.length === 1);
      expect(translateBatch).toHaveBeenCalledOnce();
    } finally {
      pt.stop();
    }
  });

  it('defers a queued unit that exits before dispatch, then translates it on re-entry once', async () => {
    globalThis.IntersectionObserver = ControlledIO as unknown as typeof IntersectionObserver;
    document.body.innerHTML = '<p>Paragraph scrolled past</p>';
    const el = document.querySelector('p')!;
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 20 });
    try {
      pt.start();
      await waitFor(() => ControlledIO.instance.observed.has(el));
      ControlledIO.instance.emit([el], true);
      ControlledIO.instance.emit([el], false);
      await tick(60);
      expect(translateBatch).not.toHaveBeenCalled();
      expect(document.querySelector('[data-omni-translated]')).toBeNull();
      ControlledIO.instance.emit([el], true);
      ControlledIO.instance.emit([el], true);
      await waitFor(() => translateBatch.mock.calls.length === 1);
      expect(translateBatch).toHaveBeenCalledOnce();
      expect(translateBatch.mock.calls[0][0].items).toEqual(['Paragraph scrolled past']);
    } finally {
      pt.stop();
    }
  });

  it('bounds active batches and drops scrolled-past backlog before a slot opens', async () => {
    globalThis.IntersectionObserver = ControlledIO as unknown as typeof IntersectionObserver;
    document.body.innerHTML = Array.from({ length: 30 }, (_, i) => `<p>Reading paragraph number ${i}</p>`).join('');
    const elements = [...document.querySelectorAll('p')];
    const releases: Array<() => void> = [];
    translateBatch.mockImplementation(
      ({ items }: { items: string[] }) =>
        new Promise((resolve) => {
          releases.push(() => resolve({ items: items.map((s) => `[t]${s}`) }));
        })
    );
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      maxBatchItems: 1,
    });
    try {
      pt.start();
      await waitFor(() => ControlledIO.instance.observed.size === elements.length);
      ControlledIO.instance.emit(elements, true);
      await tick();
      expect(translateBatch).toHaveBeenCalledTimes(2);
      expect(document.querySelectorAll('[data-omni-translated]')).toHaveLength(2);
      ControlledIO.instance.emit(elements.slice(0, -1), false);
      releases[0]();
      await waitFor(() => translateBatch.mock.calls.length === 3);
      expect(translateBatch).toHaveBeenCalledTimes(3);
      expect(translateBatch.mock.calls[2][0].items).toEqual(['Reading paragraph number 29']);
      releases[1]();
      releases[2]();
      await tick();
      expect(translateBatch).toHaveBeenCalledTimes(3);
      ControlledIO.instance.emit([elements[10]], true);
      await waitFor(() => translateBatch.mock.calls.length === 4);
      expect(translateBatch.mock.calls[3][0].items).toEqual(['Reading paragraph number 10']);
      releases[3]();
    } finally {
      pt.stop();
      releases.forEach((release) => release());
    }
  });

  it('releases a failed batch slot so queued visible content can finish', async () => {
    document.body.innerHTML = '<p>First paragraph fails</p><p>Second paragraph works</p><p>Third paragraph works</p>';
    translateBatch.mockRejectedValueOnce(new Error('rate limited'));
    const pt = new PageTranslator(document.body, { source: 'en', target: 'zh-CN', maxBatchItems: 1, flushDelayMs: 0 });
    try {
      pt.start();
      await waitFor(() => document.querySelectorAll(`[${DATA_OMNI.state}="done"]`).length === 2);
      expect(translateBatch).toHaveBeenCalledTimes(3);
      expect(document.querySelectorAll(`[${DATA_OMNI.state}="done"]`)).toHaveLength(2);
      expect(document.querySelector(`[${DATA_OMNI.state}="error"]`)?.textContent).toContain('rate limited');
    } finally {
      pt.stop();
    }
  });

  it('old streams cannot fill or release slots belonging to a restarted session', async () => {
    document.body.innerHTML = '<p>First paragraph</p><p>Second paragraph</p><p>Third paragraph</p>';
    const releases: Array<() => void> = [];
    translateBatch.mockImplementation(
      ({ items }: { items: string[] }) =>
        new Promise((resolve) => {
          releases.push(() => resolve({ items: items.map((s) => `[t]${s}`) }));
        })
    );
    const pt = new PageTranslator(document.body, { source: 'en', target: 'zh-CN', maxBatchItems: 1, flushDelayMs: 0 });
    try {
      pt.start();
      await waitFor(() => releases.length === 2);
      pt.stop();
      pt.start();
      await waitFor(() => releases.length === 4);
      releases[0]();
      releases[1]();
      segStreams[0](1, 'stale stream');
      await tick();
      expect(translateBatch).toHaveBeenCalledTimes(4);
      expect(document.querySelectorAll(`[${DATA_OMNI.state}="done"]`)).toHaveLength(0);
      expect(document.body.textContent).not.toContain('stale stream');
      releases[2]();
      await waitFor(() => releases.length === 5);
      expect(translateBatch).toHaveBeenCalledTimes(5);
    } finally {
      pt.stop();
      releases.forEach((release) => release());
    }
  });

  it('orders a batch closest-to-viewport first at flush time (scroll-past backlog)', async () => {
    // DOM order is farthest-first on purpose: the sort, not the walk, must
    // decide prompt order. happy-dom rects are all zeros, so hand each unit a
    // rect that places it far below / just below / inside the viewport.
    document.body.innerHTML =
      '<p id="far">Far below content</p><p id="mid">Mid distance content</p><p id="near">On screen content</p>';
    const rect = (top: number) => () => ({ top, bottom: top + 50, left: 0, right: 100 }) as DOMRect;
    const h = window.innerHeight;
    document.getElementById('far')!.getBoundingClientRect = rect(h + 2000);
    document.getElementById('mid')!.getBoundingClientRect = rect(h + 600);
    document.getElementById('near')!.getBoundingClientRect = rect(100);
    // One observer delivery, like the test above: with an auto-visible observer
    // the three units can land in separate scan chunks, each starting its own
    // batch, and the single-batch premise this ordering assertion rests on
    // fails on machine load rather than on the sort.
    globalThis.IntersectionObserver = ControlledIO as unknown as typeof IntersectionObserver;
    const paragraphs = Array.from(document.querySelectorAll('p'));
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitFor(() => paragraphs.every((el) => ControlledIO.instance.observed.has(el)));
    ControlledIO.instance.emit(paragraphs, true);
    await waitFor(() => translateBatch.mock.calls.length > 0);

    expect(translateBatch).toHaveBeenCalledOnce();
    const sent = (translateBatch.mock.calls[0][0] as { items: string[] }).items;
    expect(sent).toEqual(['On screen content', 'Mid distance content', 'Far below content']);
    pt.stop();
  });

  it('Formatted translation off: the engine sees plain text and the translation carries no inline markup', async () => {
    document.body.innerHTML = '<p>Hello <a href="/x">world</a> and <b>friends</b> of the web</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0, richText: false });
    pt.start();
    await waitFor(() => !!document.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`));

    // Engine input is the visible text — no {{n}} placeholder protocol.
    const sent = (translateBatch.mock.calls.at(-1)![0] as { items: string[] }).items;
    expect(sent[0]).not.toContain('{{');
    expect(sent[0]).toContain('Hello world and friends of the web');
    // The gloss is plain text — the source's inline tags are not reproduced.
    const gloss = document.querySelector(`[${DATA_OMNI.translated}]`)!;
    expect(gloss.querySelector('a, b')).toBeNull();
    expect(gloss.textContent).toContain('[t]Hello world and friends of the web');
    pt.stop();
  });

  it('Formatted translation default (on): placeholders flow to the engine and markup is restored', async () => {
    document.body.innerHTML = '<p>Hello <a href="/x">world</a> of links and other words</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);

    const sent = (translateBatch.mock.calls.at(-1)![0] as { items: string[] }).items;
    expect(sent[0]).toContain('{{0}}');
    const gloss = document.querySelector(`[${DATA_OMNI.translated}]`)!;
    expect(gloss.querySelector('a')).not.toBeNull();
    pt.stop();
  });

  it('Whole-page context on: batches issued AFTER the overview lands carry it; SPA nav invalidates it', async () => {
    summarizePage.mockResolvedValue('K8s 运维指南概览');
    // enough prose to clear the 600-char floor
    document.body.innerHTML = `<p>${'K8s operations '.repeat(50)}</p>`;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      pageContext: true,
    });
    pt.start();
    await waitForDone(1);
    expect(summarizePage).toHaveBeenCalledOnce();
    // first batch raced the summary — it may or may not carry it; force a NEW batch after it landed
    document.body.insertAdjacentHTML('beforeend', '<p>Late paragraph after summary</p>');
    await waitFor(() =>
      translateBatch.mock.calls.some(([request]) => request.items.includes('Late paragraph after summary'))
    );
    const last = translateBatch.mock.calls.at(-1)![0] as { context?: { summary?: string } };
    expect(last.context?.summary).toBe('K8s 运维指南概览');
    pt.stop();
  });

  it.each([
    ['#section-two', 1],
    ['#/settings', 2],
    ['#!/settings', 2],
  ])('Whole-page context on: moving to %s leaves %i overview(s) requested', async (hash, overviews) => {
    summarizePage.mockResolvedValue('Overview');
    document.body.innerHTML = `<p>${'Reference manual text '.repeat(50)}</p>`;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      pageContext: true,
    });
    const url = location.href;
    try {
      pt.start();
      await waitForDone(1);
      location.hash = hash;
      window.dispatchEvent(new Event('hashchange'));
      await tick(400); // past the settle delay after a navigation
      document.body.insertAdjacentHTML('beforeend', '<p>Paragraph added after the jump</p>');
      await waitForDone(2);
      expect(summarizePage).toHaveBeenCalledTimes(overviews);
    } finally {
      pt.stop();
      history.replaceState(null, '', url);
    }
  });

  it('Whole-page context on: re-translating asks for a fresh overview', async () => {
    summarizePage.mockResolvedValue('Overview');
    document.body.innerHTML = `<p>${'Reference manual text '.repeat(50)}</p>`;
    const run = async (freshSince?: number) => {
      const pt = new PageTranslator(document.body, {
        source: 'auto',
        target: 'zh-CN',
        flushDelayMs: 0,
        pageContext: true,
        freshSince: () => freshSince,
      });
      pt.start();
      await waitForDone(1);
      pt.stop();
    };
    await run();
    await run(1234);
    await run(1234); // the same re-translation, toggled
    expect(summarizePage.mock.calls.map((args) => args[2])).toEqual([undefined, 1234]);
  });

  it('Whole-page context on: a view with nothing to translate never sends its text', async () => {
    // An editor frame: every block is editable, so no unit is ever translated.
    document.body.innerHTML = `<div contenteditable="true"><p>${'Private draft text '.repeat(50)}</p></div>`;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      pageContext: true,
    });
    pt.start();
    await tick();
    await tick();
    expect(summarizePage).not.toHaveBeenCalled();
    pt.stop();
  });

  it('Whole-page context on: a draft in an editor on the page never reaches the summary', async () => {
    const draft = 'Confidential draft numbers '.repeat(30);
    document.body.innerHTML = `<p>${'Harbor logbook notes '.repeat(40)}</p><div contenteditable="true"><p>${draft}</p></div>`;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      pageContext: true,
    });
    pt.start();
    await waitForDone(1);
    await waitFor(() => summarizePage.mock.calls.length === 1);
    const sampled = summarizePage.mock.calls[0][0] as string;
    expect(sampled).toContain('Harbor logbook notes');
    expect(sampled).not.toContain('Confidential draft');
    pt.stop();
  });

  it('samples public prose without CodeMirror 5, other editors or opted-out subtrees', async () => {
    const prose = 'External reading exercise '.repeat(30).trim();
    document.body.innerHTML = `<p>${prose}</p>
      <div class="monaco-editor"><p>MonacoDraft</p></div>
      <div class="CodeMirror">OtherDraft</div>
      <div translate="no">Private notes</div><div class="notranslate">Private comments</div>
      <div contenteditable="plaintext-only">Private draft</div>`;
    const cm = CodeMirror(document.body, { value: '', viewportMargin: Infinity });
    cm.setValue('ConfidentialDraftAlpha');
    expect(cm.getWrapperElement().textContent).toContain('ConfidentialDraftAlpha');
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      pageContext: true,
    });
    pt.start();
    await waitFor(() => summarizePage.mock.calls.length > 0);
    expect(summarizePage).toHaveBeenCalledWith(prose, 'zh-CN', undefined);
    expect(translateBatch.mock.calls.flatMap(([r]) => r.items)).toEqual([prose]);
  });

  it.each([false, true])('samples only the visible parts of details (open=%s)', async (open) => {
    const index = 'Browse the collection by topic '.repeat(300);
    const article = 'Divers discovered a trading vessel on the sea floor. '.repeat(16).trim();
    document.body.innerHTML = `<details ${open ? 'open' : ''}><summary>All topics</summary><p>${index}</p></details>
      <article><h1>Maritime archaeology news</h1><p>${article}</p></article>`;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      pageContext: true,
    });
    pt.start();
    await waitFor(() => summarizePage.mock.calls.length > 0);
    const sample = summarizePage.mock.calls[0][0] as string;
    expect(sample).toBe(
      open ? `All topics ${index}`.slice(0, 8000) : `All topics Maritime archaeology news ${article}`
    );
  });

  it.each(['translate', 'class'])('skips the summary when html opts out via %s', async (attr) => {
    const html = document.documentElement;
    html.setAttribute(attr, attr === 'translate' ? 'no' : 'notranslate');
    try {
      document.body.innerHTML = `<p>${'Opted out at document root. '.repeat(32)}</p>`;
      const pt = new PageTranslator(document.body, {
        source: 'auto',
        target: 'zh-CN',
        flushDelayMs: 0,
        pageContext: true,
      });
      pt.start();
      await waitForDone();
      expect(summarizePage).not.toHaveBeenCalled();
    } finally {
      html.removeAttribute(attr);
    }
  });

  it.each([true, false])('translates comments independently of block reply editors (richText=%s)', async (richText) => {
    document.body.innerHTML = `<div>The photos clearly show the old river bed.<div contenteditable="true"><br></div></div>
      <div>Direct comment with a hidden reply form.<form hidden><div contenteditable>HiddenDraft</div></form></div>
      <div>Final remark with a <a href="#">useful link</a> in context.<div contenteditable>ReplyDraft</div></div>`;
    const editor = document.querySelector('[contenteditable]')!;
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0, richText });
    pt.start();
    const items = () => translateBatch.mock.calls.flatMap(([r]) => r.items);
    await waitFor(() => items().length >= 3, 3000);
    expect(items()).toEqual([
      'The photos clearly show the old river bed.',
      'Direct comment with a hidden reply form.',
      richText
        ? 'Final remark with a {{0}}useful link{{1}} in context.'
        : 'Final remark with a useful link in context.',
    ]);
    await waitForDone(3);
    expect(document.querySelectorAll('[contenteditable]')).toHaveLength(3);
    expect(editor.previousElementSibling?.hasAttribute(DATA_OMNI.translated)).toBe(true);
    editor.textContent = 'RevisedDraft';
    await tick();
    pt.stop();
    expect(document.querySelector('[contenteditable]')).toBe(editor);
    expect(editor.textContent).toBe('RevisedDraft');
    expect(JSON.stringify(translateBatch.mock.calls)).not.toContain('Draft');
  });

  it.each(['Short comment', 'A longer comment whose translation would be hidden by the height limit.'])(
    'places the translation outside a clipped comment with an editor (%s)',
    async (text) => {
      document.body.innerHTML = `<div style="height:20px;overflow-y:hidden">${text}<div contenteditable>Draft</div></div>`;
      const comment = document.querySelector('div')!;
      const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
      pt.start();
      await waitForDone();
      expect(comment.hasAttribute(DATA_OMNI.clipped)).toBe(true);
      expect(comment.nextElementSibling?.textContent).toBe(`[t]${text}`);
      expect(comment.querySelector(`[${DATA_OMNI.translated}]`)).toBeNull();
      pt.stop();
      expect(comment.hasAttribute(DATA_OMNI.clipped)).toBe(false);
      expect(comment.textContent).toBe(text + 'Draft');
    }
  );

  it.each(['<br><br>', '\n\n'])('keeps the last translated paragraph before a reply editor (%j)', async (separator) => {
    document.body.innerHTML = `<div style="white-space:pre-wrap">First paragraph about the river.${separator}Second paragraph about the mountain.<div contenteditable>Draft</div></div>`;
    const editor = document.querySelector('[contenteditable]')!;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(2);
    expect(editor.previousElementSibling?.getAttribute(DATA_OMNI.seg)).toBe('1');
    expect(editor.previousElementSibling?.textContent).toContain('Second paragraph');
    expect(editor.nextElementSibling).toBeNull();
    pt.stop();
    expect(editor.textContent).toBe('Draft');
  });

  it.each([true, false])(
    'keeps the translation before a revealed or replaced reply form (richText=%s)',
    async (richText) => {
      const text = 'The final comment describes the forest.';
      const form = '<form><div contenteditable="">PrivateDraft</div><button>Send reply</button></form>';
      document.body.innerHTML = `<div>${text}${form}</div>`;
      const comment = document.querySelector('div')!;
      const reply = comment.querySelector('form')!;
      reply.hidden = true;
      const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0, richText });
      pt.start();
      await waitForDone();
      reply.hidden = false;
      await tick(150);
      expect(reply.previousElementSibling?.textContent).toBe('[t]' + text);
      comment.innerHTML = text + form;
      await waitForDone();
      expect(comment.querySelector('form')?.previousElementSibling?.textContent).toBe('[t]' + text);
      comment.firstChild!.textContent = 'New public comment.';
      await waitFor(
        () => comment.querySelector('form')?.previousElementSibling?.textContent === '[t]New public comment.',
        3000
      );
      expect(translateBatch.mock.calls.flatMap(([r]) => r.items)).toEqual([text, 'New public comment.']);
      pt.stop();
      expect(comment.innerHTML).toBe('New public comment.' + form);
    }
  );

  it.each(['inline', 'inline-block', 'block'])('places translations beside prose around %s forms', async (display) => {
    const form = `<form style="display:${display}"><input placeholder="Search"></form>`;
    const text = 'Please search the library.';
    document.body.innerHTML = `<section>${text}${form}</section><section>${form}${text}</section>`;
    const [after, before] = document.querySelectorAll('form');
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(2);
    expect(after.previousSibling?.textContent).toBe('[t]' + text);
    expect(before.nextSibling?.textContent).toBe(text);
    expect(before.nextSibling?.nextSibling?.textContent).toBe('[t]' + text);
    expect(document.querySelectorAll('input')).toHaveLength(2);
  });

  it('moves just the final translation when a form is inserted at the end of the prose', async () => {
    document.body.innerHTML = '<div>First paragraph about the river.<br>Second paragraph about the mountain.</div>';
    const row = document.querySelector('div')!;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(2);
    const [first, last] = row.querySelectorAll(`[${DATA_OMNI.translated}]`);
    const form = document.createElement('form');
    form.innerHTML = '<div contenteditable>PrivateDraft</div>';
    last.before(form);
    await waitFor(() => form.previousSibling === last, 1200);
    expect(form.previousSibling).toBe(last);
    expect(first.nextSibling?.nodeName).toBe('BR');
    expect(translateBatch).toHaveBeenCalledTimes(1);
  });

  it('leaves the first translation anchored when the last paragraph has no translation', async () => {
    document.body.innerHTML = '<div>First paragraph about the river.<br>Second paragraph about the mountain.</div>';
    translateBatch.mockResolvedValueOnce({ items: ['Translated first paragraph{{0}}'], providerId: 'mock' });
    const row = document.querySelector('div')!;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone();
    const first = row.querySelector(`[${DATA_OMNI.translated}]`)!;
    expect(first.nextSibling?.nodeName).toBe('BR');
    row.insertAdjacentHTML('beforeend', '<form><label>New question</label><input></form>');
    await waitForDone(2);
    expect(first.nextSibling?.nodeName).toBe('BR');
  });

  it('keeps independent form content translatable beside loose text', async () => {
    document.body.innerHTML =
      '<div>Instructions<form><p>Read this article before answering.</p><div contenteditable>PrivateDraft</div></form></div>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(2);
    expect(translateBatch.mock.calls.flatMap(([r]) => r.items)).toEqual([
      'Instructions',
      'Read this article before answering.',
    ]);
    expect(document.querySelector('form p')?.textContent).toContain('[t]Read this article');
    expect(JSON.stringify(translateBatch.mock.calls)).not.toContain('PrivateDraft');
  });

  it.each([false, true])(
    'translates a labeled form separately from loose text (initially hidden=%s)',
    async (hidden) => {
      const question = 'What did you learn from this course?';
      document.body.innerHTML = `<div>Feedback form<form><label for="topic">${question}</label><input id="topic"><div contenteditable>PrivateDraft</div><button>Submit response</button></form></div>`;
      const form = document.querySelector('form')!;
      form.hidden = hidden;
      const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
      pt.start();
      if (hidden) {
        await waitForDone();
        expect(form.previousElementSibling?.textContent).toBe('[t]Feedback form');
        form.hidden = false;
      }
      await waitForDone(3);
      expect(form.previousElementSibling?.textContent).toBe('[t]Feedback form');
      expect(form.querySelector('label')?.textContent).toBe(question + '[t]' + question);
      expect(form.querySelector('button')?.textContent).toBe('Submit response[t]Submit response');
      expect(translateBatch.mock.calls.flatMap(([r]) => r.items).sort()).toEqual([
        'Feedback form',
        'Submit response',
        question,
      ]);
      expect(JSON.stringify(translateBatch.mock.calls)).not.toContain('PrivateDraft');
      pt.stop();
      expect(form.querySelector('[contenteditable]')?.textContent).toBe('PrivateDraft');
    }
  );

  it.each([false, true])('keeps the outer translation stable across form validation (labeled=%s)', async (labeled) => {
    const text = 'A comment outside the form.';
    document.body.innerHTML = `<div>${text}<form>${labeled ? '<label>Question</label>' : ''}<div contenteditable>PrivateDraft</div><button>Reply</button></form></div>`;
    const form = document.querySelector('form')!;
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(labeled ? 3 : 1);
    const outer = form.previousElementSibling;
    const notice = document.createElement('span');
    notice.textContent = 'Please enter more text.';
    form.append(notice);
    await waitFor(() => !!notice.querySelector(`[${DATA_OMNI.translated}]`), 2000);
    expect(notice.textContent).toContain('[t]Please enter');
    expect(form.previousElementSibling).toBe(outer);
    notice.remove();
    await tick(300);
    expect(form.previousElementSibling).toBe(outer);
    expect(outer?.textContent).toBe('[t]' + text);
    const items = translateBatch.mock.calls.flatMap(([r]) => r.items);
    expect(items.filter((s) => s === text)).toHaveLength(1);
    expect(JSON.stringify(items)).not.toContain('PrivateDraft');
  });

  it('keeps the same source while a form swaps its editor for status text and back', async () => {
    document.body.innerHTML = '<div>Course feedback<form><div contenteditable>PrivateDraft</div></form></div>';
    const form = document.querySelector('form')!;
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone();
    const outer = form.previousElementSibling;
    form.innerHTML = '<p>Saving changes</p>';
    await waitForDone(2);
    expect(form.querySelector('p')?.textContent).toBe('Saving changes[t]Saving changes');
    expect(form.previousElementSibling).toBe(outer);
    form.innerHTML = '<label>New answer</label><div contenteditable>NewPrivateDraft</div>';
    await waitForDone(2);
    expect(form.previousElementSibling).toBe(outer);
    expect(translateBatch.mock.calls.flatMap(([r]) => r.items)).toEqual([
      'Course feedback',
      'Saving changes',
      'New answer',
    ]);
  });

  it('restores split paragraphs without merging text nodes in the reply editor', async () => {
    document.body.innerHTML = `<div style="white-space:pre-wrap">First paragraph about the river.\n\nSecond paragraph about the mountain.<form><div contenteditable>Draft</div></form></div>`;
    const editor = document.querySelector('[contenteditable]')!;
    const tail = document.createTextNode(' continuation');
    editor.appendChild(tail);
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(2);
    pt.stop();
    expect(editor.childNodes).toHaveLength(2);
    expect(editor.lastChild).toBe(tail);
    expect(document.querySelector('div')?.firstChild?.textContent).toContain('Second paragraph');
  });

  it.each([true, false])('skips inline editors and preserves edits on stop (richText=%s)', async (richText) => {
    document.body.innerHTML = `<p>Public paragraph</p>
      <p>Project title: <span contenteditable="true">DraftBeta</span></p>
      <p>Notes: <code><span contenteditable>NestedDraft</span></code></p>
      <p><a contenteditable="plaintext-only">LinkDraft</a></p>`;
    const editor = document.querySelector('[contenteditable]')!;
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0, richText });
    pt.start();
    await waitFor(() => document.querySelector(`[${DATA_OMNI.state}="done"]`) !== null);
    expect(document.querySelectorAll('[contenteditable]')).toHaveLength(3);
    expect(translateBatch.mock.calls.flatMap(([r]) => r.items)).toEqual(['Public paragraph']);
    editor.textContent = 'RevisedDraft';
    await tick();
    pt.stop();
    expect(document.querySelector('[contenteditable]')).toBe(editor);
    expect(editor.textContent).toBe('RevisedDraft');
    expect(JSON.stringify(translateBatch.mock.calls)).not.toContain('RevisedDraft');
  });

  it('a designMode document (an iframe rich-text editor) is never translated or sampled', async () => {
    document.body.innerHTML = `<p>${'Private draft for the board '.repeat(40)}</p><p>Second draft line</p>`;
    document.designMode = 'on';
    try {
      expect(document.designMode).toBe('on');
      const pt = new PageTranslator(document.body, {
        source: 'auto',
        target: 'zh-CN',
        flushDelayMs: 0,
        pageContext: true,
      });
      pt.start();
      await tick();
      await tick();
      expect(translateBatch).not.toHaveBeenCalled();
      expect(summarizePage).not.toHaveBeenCalled();
      expect(document.querySelector(`[${DATA_OMNI.translated}]`)).toBeNull();
      pt.stop();
    } finally {
      document.designMode = 'off';
    }
  });

  it('applies the inherited site, when given, to the site rules', async () => {
    document.body.innerHTML = '<p>Hello inherited site</p>';
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      domain: 'parent.example',
    });
    pt.start();
    await waitForDone(1);
    const meta = translateBatch.mock.calls[0][0] as { context?: { domain?: string } };
    expect(meta.context?.domain).toBe('parent.example');
    pt.stop();
  });

  it('Whole-page context off (default): no summary call, no summary in context', async () => {
    document.body.innerHTML = '<p>Hello plain</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);
    expect(summarizePage).not.toHaveBeenCalled();
    const meta = translateBatch.mock.calls[0][0] as { context?: { summary?: string } };
    expect(meta.context?.summary).toBeUndefined();
    pt.stop();
  });

  it('sends the page title + host as request context (domain sense for the model, site rules for the resolver)', async () => {
    document.title = 'My Article — Example Site';
    document.body.innerHTML = '<p>Hello context</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);

    const meta = translateBatch.mock.calls[0][0] as { context?: { title?: string; domain?: string } };
    expect(meta.context?.title).toBe('My Article — Example Site');
    expect(meta.context?.domain).toBe(location.hostname || undefined);
    pt.stop();
    document.title = '';
  });

  it('preserves inline tags through placeholder restore', async () => {
    translateBatch.mockImplementation(async ({ items }: { items: string[] }) => ({
      // echo back the placeholder text unchanged (a faithful translator keeps placeholders)
      items: items.map((s) => s.replace('Hello', '你好')),
      providerId: 'mock',
    }));
    document.body.innerHTML = '<p>Hello <a href="/x">world</a></p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitFor(() => document.querySelectorAll(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`).length === 1);

    const gloss = document.querySelector(`[${DATA_OMNI.translated}]`)!;
    const link = gloss.querySelector('a');
    expect(link).not.toBeNull();
    expect(link!.getAttribute('href')).toBe('/x');
    expect(gloss.textContent).toContain('你好');
    pt.stop();
  });

  it('stop() restores the page exactly (removes translation + clears markers)', async () => {
    document.body.innerHTML = '<p>Hello world</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);
    expect(document.querySelectorAll(`[${DATA_OMNI.translated}]`).length).toBe(1);

    pt.stop();
    expect(document.querySelectorAll(`[${DATA_OMNI.translated}]`).length).toBe(0);
    expect(document.querySelectorAll(`[${DATA_OMNI.walked}]`).length).toBe(0);
    expect(document.body.innerHTML).toBe('<p>Hello world</p>');
  });

  it('uses inline mode for flex children — appended inside, no block sibling', async () => {
    // Block children of a flex row: each is its own unit; a block translation sibling
    // would add a flex item and break the row → must inject inline.
    document.body.innerHTML = '<div id="row" style="display:flex"><div>Item one</div><div>Item two</div></div>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(2);

    const row = document.getElementById('row')!;
    expect(row.children.length).toBe(2); // no extra flex items injected into the row
    expect(document.querySelectorAll('aie-omt-inline[data-omni-translated]').length).toBe(2);
    expect(document.querySelectorAll('aie-omt-block').length).toBe(0);
    const firstCell = row.children[0];
    expect(firstCell.lastElementChild?.getAttribute(DATA_OMNI.layout)).toBe('inline');
    expect(firstCell.textContent).toContain('[t]Item one'); // translation lives inside the cell
    pt.stop();
  });

  it('long table cell → inline (no stray block sibling inside the <tr>)', async () => {
    // A block translation sibling of a <td> would be a stray non-cell node breaking the
    // table. Long cell text must therefore inject inline (appended inside the td).
    const long = 'This table cell holds a long sentence that exceeds the inline threshold for sure here.';
    document.body.innerHTML = `<table><tbody><tr><td>${long}</td></tr></tbody></table>`;
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);

    const tr = document.querySelector('tr')!;
    expect(tr.querySelector('aie-omt-block')).toBeNull(); // no stray block node in the row
    const td = document.querySelector('td')!;
    expect(td.querySelector('aie-omt-inline[data-omni-translated]')).not.toBeNull();
    expect(td.textContent).toContain(`[t]${long}`); // translation lives inside the cell
    pt.stop();
  });

  it('content link in prose → translation stays at the paragraph level, NOT inside the link', async () => {
    // A prose link is not its own unit; the surrounding direct text stops the
    // descent at the <p>, so the translation must never bury itself in the inline link
    // (which would make it clickable / inherit link styling). Real-browser block
    // nav-link same-line descent is verified separately in the browser.
    document.body.innerHTML = '<p>see <a href="/x">this</a> now</p>'; // short → inline mode
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);

    const a = document.querySelector('a')!;
    expect(a.querySelector('[data-omni-translated]')).toBeNull(); // never inside the content link
    const gloss = document.querySelector('aie-omt-inline[data-omni-translated]')!;
    expect(gloss.parentElement?.tagName.toLowerCase()).toBe('p'); // at the paragraph level
    pt.stop();
  });

  it('nav link unit (whole content is one <a>) → translation carries NO duplicate <a>', async () => {
    // A TOC/sidebar item `<li><a><span>text</span></a>`: the link wraps the
    // entire unit. The translation must reproduce only the text, never a second working
    // <a href> (which, appended inside the original <a>, is an invalid a-in-a).
    document.body.innerHTML = '<li><a href="#prereq"><span>Prerequisites</span></a></li>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);

    const gloss = document.querySelector(`aie-omt-inline[${DATA_OMNI.translated}]`)!;
    expect(gloss.querySelector('a')).toBeNull(); // no reproduced link inside the translation
    expect(gloss.textContent).toContain('[t]Prerequisites');
    // exactly one anchor on the page — the original, untouched
    expect(document.querySelectorAll('a[href="#prereq"]').length).toBe(1);
    pt.stop();
  });

  it('link group (Prev/Next pager: 2+ sibling links, no prose) → each link its own unit, no block reproducing both', async () => {
    document.body.innerHTML =
      '<div id="pager">' +
      '<a href="/prev" rel="prev"><span>Previous<br><span>Quick Start</span></span></a>' +
      '<a href="/next" rel="next"><span>Next<br><span>Hello World</span></span></a>' +
      '</div>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitFor(() => document.querySelectorAll(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`).length === 2);

    const pager = document.getElementById('pager')!;
    // No single block gloss reproducing BOTH cards as siblings of the container.
    expect(pager.parentElement!.querySelector('aie-omt-block')).toBeNull();
    // Each link got its own inline gloss, appended inside that link.
    const prev = pager.querySelector('a[rel="prev"]')!;
    const next = pager.querySelector('a[rel="next"]')!;
    expect(prev.querySelector('[data-omni-translated]')).not.toBeNull();
    expect(next.querySelector('[data-omni-translated]')).not.toBeNull();
    // No gloss reproduces a duplicate <a href> link.
    for (const g of document.querySelectorAll('[data-omni-translated]')) {
      expect(g.querySelector('a')).toBeNull();
    }
    // Still exactly the two original anchors.
    expect(document.querySelectorAll('#pager > a').length).toBe(2);
    pt.stop();
  });

  it('partial content link (link wraps only part of the unit) → translation KEEPS the link', async () => {
    translateBatch.mockImplementation(async ({ items }: { items: string[] }) => ({
      items: items.map((s) => s.replace('see', '见').replace('this', '这个')),
      providerId: 'mock',
    }));
    document.body.innerHTML = '<p>see <a href="/x">this</a> now</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);

    const gloss = document.querySelector(`[${DATA_OMNI.translated}]`)!;
    expect(gloss.querySelector('a')?.getAttribute('href')).toBe('/x'); // link preserved in translation
    pt.stop();
  });

  it('a trailing empty marker child does not orphan the element text', async () => {
    // An empty, non-inline marker child (e.g. a perf/telemetry custom element at
    // the end of a heading or link) must NOT turn its parent into a non-leaf and
    // drop the parent's own text.
    document.body.innerHTML = '<h2 id="ttl">A heading whose text must survive a trailing marker<x-mark></x-mark></h2>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);

    const sent = translateBatch.mock.calls.flatMap((c) => c[0].items as string[]).join(' ');
    expect(sent).toContain('A heading whose text must survive a trailing marker');
    expect(document.querySelector('[data-omni-translated]')).not.toBeNull();
    pt.stop();
  });

  it('hidden subtree ([hidden] / display:none) is NOT translated', async () => {
    document.body.innerHTML =
      '<p>Visible text here</p>' +
      '<div hidden><p>Hidden menu item</p></div>' +
      '<div style="display:none"><p>Collapsed template content</p></div>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);

    const items = translateBatch.mock.calls.flatMap((c) => c[0].items as string[]);
    expect(items).toContain('Visible text here');
    expect(items).not.toContain('Hidden menu item'); // [hidden] subtree pruned
    // Exactly one gloss — only the visible paragraph.
    expect(document.querySelectorAll('[data-omni-translated]').length).toBe(1);
    pt.stop();
  });

  it('icon-only link (only an sr-only label + svg) is NOT translated', async () => {
    document.body.innerHTML =
      '<div class="social">' +
      '<a href="https://github.com/x"><span class="sr-only">GitHub</span><svg viewBox="0 0 1 1"></svg></a>' +
      '<a href="https://discord.gg/x"><span class="sr-only">Discord</span><svg viewBox="0 0 1 1"></svg></a>' +
      '</div>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await tick();

    // No translation injected for icon-only links (the sr-only label is not visible text).
    expect(document.querySelectorAll('[data-omni-translated]').length).toBe(0);
    expect(translateBatch).not.toHaveBeenCalled();
    pt.stop();
  });

  it('visible text + sr-only label → translates the visible text, drops sr-only from translation', async () => {
    // A control with a real visible label AND an sr-only helper: translate the
    // visible label only; the sr-only text must not enter the translation.
    document.body.innerHTML = '<button><span class="sr-only">extra context</span>Save</button>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);

    const gloss = document.querySelector('[data-omni-translated]')!;
    expect(gloss).not.toBeNull();
    expect(gloss.textContent).toContain('[t]Save');
    expect(gloss.textContent).not.toContain('extra context'); // sr-only not reproduced
    pt.stop();
  });

  it('pre-skips already-target-language units before translating (no RPC, no spinner)', async () => {
    document.body.innerHTML =
      '<p>这是一段已经是中文的内容，不应该被发去翻译。</p>' + // already zh → pre-skip
      '<p>在 JavaScript 中引擎负责执行代码并优化性能。</p>' + // zh-dominant with a term → pre-skip
      '<p>This whole line is English and must be translated now.</p>' + // en → translate
      '<p>これは日本語の文です。</p>'; // Japanese (kana) → translate to zh
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(2);

    const sent = translateBatch.mock.calls.flatMap((c) => c[0].items as string[]).join(' ');
    expect(sent).toContain('This whole line is English'); // English sent
    expect(sent).toContain('これは'); // Japanese sent (kana ⇒ translate)
    expect(sent).not.toContain('已经是中文'); // already Chinese not sent
    expect(sent).not.toContain('引擎负责执行'); // Han-dominant not sent
    pt.stop();
  });

  it('already-target / untranslatable text (engine returns it unchanged) → no translation', async () => {
    // The engine echoes the input back (text is already the target language, or a
    // bare proper noun). We must not inject a translation that just duplicates the source.
    translateBatch.mockImplementation(async ({ items }: { items: string[] }) => ({
      items: items.map((s) => s), // unchanged
      providerId: 'mock',
    }));
    document.body.innerHTML = '<p>这是一段已经是中文的文本，不需要再翻译。</p><p>Translate me please now</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await tick();

    const ps = document.querySelectorAll('p');
    expect(ps[0].querySelector('[data-omni-translated]')).toBeNull(); // unchanged → dropped
    expect(ps[1].querySelector('[data-omni-translated]')).toBeNull(); // also unchanged here → dropped
    expect(document.querySelectorAll('[data-omni-translated]').length).toBe(0);
    pt.stop();
  });

  it('already-target text that contained inline tags (engine drops placeholders) → no translation', async () => {
    // The engine returns the visible text unchanged but WITHOUT the placeholder
    // markers ({{0}}…) — so it equals unit.text, not unit.serialized.text. The
    // guard must compare against the plain visible text too, or a duplicate translation
    // survives. Source is already Chinese, with an inline <code> in the middle.
    translateBatch.mockImplementation(async ({ items }: { items: string[] }) => ({
      // strip the {{n}} placeholders the serializer inserted for <code> → plain text
      items: items.map((s) => s.replace(/\{\{\d+\}\}/g, '代码')),
      providerId: 'mock',
    }));
    document.body.innerHTML = '<p>这段文本里有一个 <code>代码</code> 词，整体已是中文无需翻译。</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await tick();

    expect(document.querySelectorAll('[data-omni-translated]').length).toBe(0); // unchanged vs visible → dropped
    pt.stop();
  });

  it('host removes a translated source → its orphaned afterend translation is swept', async () => {
    // The clipped-source fallback puts the translation as an afterend SIBLING (not inside
    // the source), so when a host surgically removes only the source element the
    // sibling would be left orphaned. onMutations(removedNodes) must sweep it by
    // walkId. (happy-dom has no layout, so we hand-build the afterend-sibling
    // shape a real clip would produce.)
    const host = document.createElement('div');
    const src = document.createElement('p');
    src.setAttribute(DATA_OMNI.walked, '');
    src.setAttribute(DATA_OMNI.walkId, 'u-orphan');
    src.textContent = 'مصدر';
    const gloss = document.createElement('aie-omt-block');
    gloss.setAttribute(DATA_OMNI.translated, '');
    gloss.setAttribute(DATA_OMNI.walkId, 'u-orphan');
    gloss.textContent = '译文';
    host.append(src, gloss);
    document.body.appendChild(host);

    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await tick();
    expect(document.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.walkId}="u-orphan"]`)).not.toBeNull();

    src.remove(); // host removes ONLY the source → afterend gloss now orphaned
    // Poll for the sweep (the observer callback chain runs on microtasks +
    // timers); the assertion below still fails hard if it never happens.
    await waitFor(() => !document.querySelector(`[${DATA_OMNI.walkId}="u-orphan"][${DATA_OMNI.translated}]`));
    expect(document.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.walkId}="u-orphan"]`)).toBeNull();
    pt.stop();
  });

  it('host MOVES a translated source (remove + re-add) → keeps its translation, does not drop it', async () => {
    // A drag-reorder / virtual-list recycle / keyed reconcile moves a node: it
    // appears in removedNodes AND addedNodes of the same batch. By the time the
    // observer runs the source is re-attached (isConnected), so we must NOT treat
    // it as removed — its inside translation moved with it and must survive, and the unit
    // must stay tracked (not silently dropped from translation forever).
    document.body.innerHTML =
      '<div id="from"><p>A fairly long paragraph that goes into block mode for sure here please.</p></div>' +
      '<div id="to"></div>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);
    const p = document.querySelector('p')!;
    expect(p.querySelector('[data-omni-translated]')).not.toBeNull();
    expect(document.querySelectorAll('[data-omni-translated]').length).toBe(1);

    document.getElementById('to')!.appendChild(p); // MOVE the source across containers
    await tick();

    // translation still present, still inside the moved source, still exactly one.
    expect(p.parentElement?.id).toBe('to');
    expect(p.querySelector('[data-omni-translated]')).not.toBeNull();
    expect(document.querySelectorAll('[data-omni-translated]').length).toBe(1);
    pt.stop();
  });

  it('routes by text length: short → inline (same line), long → block (own line)', async () => {
    const longText = 'This is a fairly long paragraph of prose that clearly exceeds the inline threshold for sure.';
    document.body.innerHTML = `<h2>Quick Start</h2><p>${longText}</p>`;
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(2);

    const heading = document.querySelector('h2')!;
    const para = document.querySelector('p')!;
    // Short heading → inline translation appended INSIDE, on the same line.
    expect(heading.querySelector('aie-omt-inline[data-omni-translated]')).not.toBeNull();
    expect(heading.querySelector('aie-omt-block')).toBeNull();
    // Long paragraph → block translation appended INSIDE the source (groups with the
    // text, on its own line via display:block), NOT an afterend sibling.
    expect(para.querySelector('aie-omt-block[data-omni-translated]')).not.toBeNull();
    expect(para.nextElementSibling?.tagName.toLowerCase()).not.toBe('aie-omt-block');
    expect(para.querySelector('aie-omt-inline')).toBeNull();
    pt.stop();
  });
});

describe('PageTranslator — dynamic content (reveal / text change / node pool)', () => {
  // Longer than the 150ms dynamic-flush debounce with headroom for timer
  // latency. For NEGATIVE assertions (nothing should happen) a fixed wait is
  // the point — the elapsed time IS the assertion.
  const dynamicTick = () => tick(300);

  it.each(['replace', 'copy'])('tracks cloned rows independently of the original (%s)', async (action) => {
    document.body.innerHTML = '<section><p>Original published post</p></section>';
    const row = document.querySelector('section')!;
    const source = row.firstElementChild!;
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone();
    const id = source.getAttribute(DATA_OMNI.walkId);
    const original = source.lastChild;
    const clone = row.cloneNode(true) as Element;
    const copy = clone.firstElementChild!;
    if (action === 'replace') row.replaceWith(clone);
    else row.after(clone);
    await waitFor(() => copy.getAttribute(DATA_OMNI.walkId) !== id, 1200);
    await waitForDone(1, copy);
    expect(copy.getAttribute(DATA_OMNI.walkId)).not.toBe(id);
    expect(copy.textContent).toBe('Original published post[t]Original published post');
    if (action === 'copy') {
      clone.remove();
      await tick();
      expect(source.lastChild).toBe(original);
      expect(source.getAttribute(DATA_OMNI.walkId)).toBe(id);
    }
  });

  it('sweeps glosses once per root for a batch rewrite, preserving unchanged translations', async () => {
    document.body.innerHTML = '<p id="stable">Stable sentence</p><div id="host"></div>';
    const shadow = document.getElementById('host')!.attachShadow({ mode: 'open' });
    const sources: Element[] = [];
    for (const root of [document.body, shadow]) {
      for (let i = 0; i < 8; i++) {
        const p = document.createElement('p');
        p.textContent = `Original sentence ${sources.length}`;
        root.append(p);
        sources.push(p);
      }
    }
    const selector = `[${DATA_OMNI.translated}]`;
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    const finished = (prefix: string) => sources.every((p) => p.querySelector(selector)?.textContent?.includes(prefix));
    await waitFor(() => finished('[t]Original'));
    expect(finished('[t]Original')).toBe(true);
    const stable = document.getElementById('stable')!;
    const stableGloss = stable.querySelector(selector);
    const lightQueries = vi.spyOn(document.body, 'querySelectorAll');
    const shadowQueries = vi.spyOn(shadow, 'querySelectorAll');
    try {
      sources.forEach((p, i) => {
        (p.firstChild as Text).data = `Updated sentence ${i}`;
      });
      (stable.firstChild as Text).data = 'Stable sentence';
      await waitFor(() => finished('[t]Updated'));
      expect(finished('[t]Updated')).toBe(true);
      expect(sources.every((p) => p.querySelectorAll(selector).length === 1)).toBe(true);
      expect(stable.querySelector(selector)).toBe(stableGloss);
      expect(lightQueries.mock.calls.filter(([s]) => s === selector)).toHaveLength(1);
      expect(shadowQueries.mock.calls.filter(([s]) => s === selector)).toHaveLength(1);
    } finally {
      lightQueries.mockRestore();
      shadowQueries.mockRestore();
      pt.stop();
    }
  });

  it('translates a hidden panel when it is REVEALED (tabs/accordion pattern)', async () => {
    document.body.innerHTML = '<div id="panel" hidden><p>Hidden tab content</p></div><p>Visible text</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);
    const panel = document.getElementById('panel')!;
    // Walk-pruned while hidden: no marks, no gloss inside.
    expect(panel.querySelector(`[${DATA_OMNI.translated}]`)).toBeNull();

    panel.removeAttribute('hidden'); // the host reveals the tab — attributes-only change
    await waitFor(() => !!panel.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`));

    expect(panel.querySelector(`[${DATA_OMNI.translated}]`)?.textContent).toContain('[t]Hidden tab content');
    pt.stop();
  });

  it('replaces a stale translation when the source TEXT changes in place (characterData)', async () => {
    document.body.innerHTML = '<p id="chat">First message</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);
    const p = document.getElementById('chat')!;
    expect(p.querySelector(`[${DATA_OMNI.translated}]`)?.textContent).toContain('[t]First message');

    // In-place swap, no childList record — the characterData half of the
    // observer contract. (This test once re-poked up to 4× because happy-dom's
    // WeakRef'd MO callback could die mid-suite — see the keep-alive shim at
    // the top; delivery is deterministic now.)
    (p.firstChild as Text).data = 'Second message';
    await waitFor(
      () => document.querySelector(`[${DATA_OMNI.translated}]`)?.textContent?.includes('[t]Second') ?? false
    );

    const glosses = document.querySelectorAll(`[${DATA_OMNI.translated}]`);
    expect(glosses[0]?.textContent).toContain('[t]Second');
    expect(glosses.length).toBe(1); // stale gloss replaced, not accumulated
    expect(glosses[0].textContent).toContain('[t]Second message');
    pt.stop();
  });

  it('translates a skeleton element filled with a text node AFTER the walk', async () => {
    document.body.innerHTML = '<p id="skeleton"></p><p>Real text</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);
    const skeleton = document.getElementById('skeleton')!;
    expect(skeleton.querySelector(`[${DATA_OMNI.translated}]`)).toBeNull();

    skeleton.appendChild(document.createTextNode('Streamed-in content')); // bare text node, no element added
    // childList record on the skeleton → addedNodes text → onTextChanged → rescan.
    await waitFor(() => !!skeleton.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`));

    expect(skeleton.querySelector(`[${DATA_OMNI.translated}]`)?.textContent).toContain('[t]Streamed-in content');
    pt.stop();
  });

  it('re-translates a pooled node re-attached with STALE marks (virtual list)', async () => {
    document.body.innerHTML = '<div id="list"><p id="row">Row content</p></div>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);
    const row = document.getElementById('row')!;
    expect(row.hasAttribute(DATA_OMNI.walked)).toBe(true);

    // Batch 1: the virtual list pools the node (detach) → tracking pruned.
    row.remove();
    await tick(30);
    // The pool reuses the node for a DIFFERENT item: content rewritten (which
    // also wipes the old inside gloss), but last attachment's marks survive.
    row.textContent = 'Recycled row content';
    // Batch 2: re-attached later with stale marks from previous attachment.
    document.getElementById('list')!.appendChild(row);
    const refilled = () => !!row.querySelector(`[${DATA_OMNI.translated}]`)?.textContent?.includes('[t]Recycled');
    await waitFor(refilled);

    const gloss = row.querySelector(`[${DATA_OMNI.translated}]`);
    expect(gloss?.textContent).toContain('[t]Recycled row content'); // NOT skipped-forever
    expect(document.querySelectorAll(`[${DATA_OMNI.translated}]`).length).toBe(1);
    pt.stop();
  });

  it('the rescan healer NEVER refills stale translation onto a recycled node (guard in refillFromCache)', async () => {
    document.body.innerHTML = '<p id="row">Original text</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);
    const row = document.getElementById('row')!;
    expect(row.querySelector(`[${DATA_OMNI.translated}]`)?.textContent).toContain('[t]Original text');

    // Recycle: the host wipes the content (gloss goes with it) but the walked
    // marks + unit tracking survive — then a full rescan fires (shadow attach).
    row.textContent = 'Recycled different text';
    pt.notifyShadowAttached();
    await waitFor(
      () =>
        row
          .querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`)
          ?.textContent?.includes('[t]Recycled different text') === true
    );

    // The healer must NOT resurrect '[t]Original text' onto the changed node.
    const gloss = row.querySelector(`[${DATA_OMNI.translated}]`);
    expect(gloss?.textContent ?? '').not.toContain('[t]Original text');
    pt.stop();
  });

  it('an EMPTY segDone drops the gloss quietly (engine gave up ≠ error banner)', async () => {
    translateBatch.mockImplementation(async ({ items }: { items: string[] }) => ({
      items: items.map(() => ''), // the batch fallback's documented give-up
      providerId: 'mock',
    }));
    document.body.innerHTML = '<p>Untranslatable-ish</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await tick(60);

    expect(document.querySelectorAll(`[${DATA_OMNI.translated}]`).length).toBe(0); // no stuck spinner…
    expect(document.querySelector(`[${DATA_OMNI.state}="error"]`)).toBeNull(); // …and no error marker
    pt.stop();
  });

  it('streaming display sweeps ~n tokens — whole ones AND a trailing half-token', async () => {
    document.body.innerHTML = '<p>Alpha beta gamma delta epsilon</p>';
    // Hold the batch open: the sweep only matters while the stream is in flight.
    let release!: (v: { items: string[] }) => void;
    translateBatch.mockImplementation(() => new Promise((r) => (release = r)));
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitFor(() => segStreams.length > 0 && !!release);

    const emit = segStreams.at(-1)!;
    emit(1, '第一段[[ab12cd~n]]第二');
    emit(1, '段[[ab12cd~'); // a delta can cut a token anywhere
    await waitFor(() => document.querySelector(`[${DATA_OMNI.translated}]`)?.textContent === '第一段\n第二段');

    const gloss = document.querySelector(`[${DATA_OMNI.translated}]`)!;
    expect(gloss.getAttribute(DATA_OMNI.state)).toBe('streaming');
    expect(gloss.textContent).toBe('第一段\n第二段'); // token → break, half-token hidden
    emit(1, 'n]]{{0}}第三段{{1');
    await waitFor(() => gloss.textContent!.includes('第三段'));
    expect(gloss.textContent).toBe('第一段\n第二段\n第三段'); // inline placeholders hidden too

    release({ items: ['[t]final text'] });
    await waitForDone();
    expect(document.querySelector(`[${DATA_OMNI.translated}]`)!.textContent).toContain('[t]final text');
    pt.stop();
  });

  it('does not self-trigger: its own gloss writes cause no re-translation loop', async () => {
    document.body.innerHTML = '<p>Loop check text</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);
    expect(translateBatch).toHaveBeenCalledOnce();

    await dynamicTick(); // let any (wrong) scheduled rescan/retranslate fire
    await dynamicTick();

    expect(translateBatch).toHaveBeenCalledOnce(); // still exactly one batch
    expect(document.querySelectorAll(`[${DATA_OMNI.translated}]`).length).toBe(1);
    pt.stop();
  });
});

describe('PageTranslator — shadow DOM (open roots)', () => {
  function mountShadowHost(initialHtml = '<p>Shadow paragraph text</p>') {
    const host = document.createElement('div');
    host.id = 'sd-host';
    document.body.appendChild(host);
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = initialHtml;
    return { host, shadow };
  }

  it('translates content inside an open shadow root (gloss + styles land IN the root)', async () => {
    document.body.innerHTML = '<p>Light DOM text</p>';
    const { shadow } = mountShadowHost();
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitFor(() => !!shadow.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`));

    expect(shadow.querySelector(`[${DATA_OMNI.translated}]`)?.textContent).toContain('[t]Shadow paragraph text');
    // Styles don't pierce shadow boundaries — the root needs its own copy
    // (constructable sheet, or the <style data-omni-styles> fallback).
    const styled = (shadow.adoptedStyleSheets?.length ?? 0) > 0 || !!shadow.querySelector('style[data-omni-styles]');
    expect(styled).toBe(true);
    pt.stop();
  });

  it('observes mutations INSIDE the root: content added after start gets translated', async () => {
    document.body.innerHTML = '<p>Light DOM text</p>';
    const { shadow } = mountShadowHost();
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitFor(() => !!shadow.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`));

    const late = document.createElement('p');
    late.textContent = 'Added inside the shadow later';
    shadow.appendChild(late);
    await waitFor(() => !!late.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`));

    expect(late.querySelector(`[${DATA_OMNI.translated}]`)?.textContent).toContain('[t]Added inside the shadow later');
    pt.stop();
  });

  it('adopts a shadow HOST added after start (discovered via the light-DOM observer)', async () => {
    document.body.innerHTML = '<p>Light DOM text</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);

    const { shadow } = mountShadowHost('<p>Late host shadow text</p>');
    // Production fires TWO discovery signals for a late host: the light-DOM MO
    // record AND the MAIN-world attachShadow hook. Exercise the second one too,
    // exactly as a real page would.
    pt.notifyShadowAttached();
    await waitFor(() => !!shadow.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`));
    expect(shadow.querySelector(`[${DATA_OMNI.translated}]`)?.textContent).toContain('[t]Late host shadow text');
    pt.stop();
  });

  it('stop() sweeps glosses and marks OUT of shadow roots (they are separate query scopes)', async () => {
    document.body.innerHTML = '';
    const { shadow } = mountShadowHost();
    const original = shadow.innerHTML;
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitFor(() => !!shadow.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`));

    pt.stop();
    expect(shadow.querySelectorAll(`[${DATA_OMNI.translated}]`).length).toBe(0);
    expect(shadow.querySelectorAll(`[${DATA_OMNI.walked}]`).length).toBe(0);
    expect(shadow.innerHTML).toBe(original); // byte-exact restore inside the root too
  });

  it('never translates our own surface hosts', async () => {
    document.body.innerHTML = '<p>Light DOM text</p>';
    const own = document.createElement('aie-omt-surface');
    document.body.appendChild(own);
    const ownShadow = own.attachShadow({ mode: 'open' });
    ownShadow.innerHTML = '<p>Our own panel text</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);

    expect(ownShadow.querySelector(`[${DATA_OMNI.translated}]`)).toBeNull();
    expect(ownShadow.querySelector(`[${DATA_OMNI.walked}]`)).toBeNull();
    pt.stop();
  });
});

describe('PageTranslator — dynamic entries respect skip-context ancestors (final-review H1/H2)', () => {
  it('typing inside a contenteditable editor NEVER injects translation (walk prunes at the ancestor; mutations start inside)', async () => {
    document.body.innerHTML =
      '<p>Normal page text</p><div id="editor" contenteditable="true"><div id="line">draft line</div></div>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitFor(() => !!document.querySelector(`[${DATA_OMNI.translated}]`));

    // Simulate typing: characterData + a text-node swap deep inside the editor.
    const line = document.getElementById('line')!;
    (line.firstChild as Text).data = 'draft line grew longer';
    line.appendChild(document.createTextNode(' and more'));
    await tick(300); // full debounce window

    const editor = document.getElementById('editor')!;
    expect(editor.querySelector(`[${DATA_OMNI.translated}]`)).toBeNull();
    expect(editor.querySelector(`[${DATA_OMNI.walked}]`)).toBeNull();
    pt.stop();
  });

  it('text swapped inside a <pre> (syntax highlighter rewrite) is not translated', async () => {
    // A CODE pre (highlighter class fingerprint) — a plain prose <pre> translates now.
    document.body.innerHTML =
      '<p>Prose text here</p><pre class="highlight"><span id="tok">const value = compute()</span></pre>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitFor(() => !!document.querySelector(`[${DATA_OMNI.translated}]`));

    const tok = document.getElementById('tok')!;
    (tok.firstChild as Text).data = 'const highlighted = rewrite()';
    await tick(300);

    expect(document.querySelector(`pre [${DATA_OMNI.translated}]`)).toBeNull();
    pt.stop();
  });

  it('a LATE segDone for a retired unit does not resurrect its gloss', async () => {
    // Hold the first batch open until after the unit is retranslated away.
    let releaseFirst!: (res: { items: string[] }) => void;
    let call = 0;
    translateBatch.mockImplementation(({ items }: { items: string[] }) => {
      call++;
      if (call === 1) return new Promise((res) => (releaseFirst = res));
      return Promise.resolve({ items: items.map((s: string) => `[t]${s}`) });
    });
    document.body.innerHTML = '<p id="msg">Original text</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitFor(
      () => !!releaseFirst && !!document.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="pending"]`)
    );

    const p = document.getElementById('msg')!;
    (p.firstChild as Text).data = 'Replaced text'; // retranslate retires the old unit
    await waitFor(
      () => document.querySelector(`[${DATA_OMNI.translated}]`)?.textContent?.includes('[t]Replaced') ?? false
    );

    releaseFirst({ items: ['[t]Original text'] }); // the OLD unit's segDone arrives late
    await tick(120);

    const glosses = [...document.querySelectorAll(`[${DATA_OMNI.translated}]`)];
    expect(glosses).toHaveLength(1); // no resurrected duplicate under the dead walkId
    expect(glosses[0].textContent).toContain('[t]Replaced');
    expect(document.querySelector(`[${DATA_OMNI.state}="error"]`)).toBeNull(); // and no conjured error gloss
    pt.stop();
  });

  it('a no-op text commit (identical text) keeps the existing gloss — no spinner churn', async () => {
    document.body.innerHTML = '<p id="same">Stable sentence</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitFor(() => !!document.querySelector(`[${DATA_OMNI.translated}]`));
    expect(translateBatch).toHaveBeenCalledOnce();
    const glossBefore = document.querySelector(`[${DATA_OMNI.translated}]`);

    (document.getElementById('same')!.firstChild as Text).data = 'Stable sentence'; // identical commit
    await tick(300);

    expect(document.querySelector(`[${DATA_OMNI.translated}]`)).toBe(glossBefore); // same node, untouched
    expect(translateBatch).toHaveBeenCalledOnce(); // no second request
    pt.stop();
  });
});

it('puts its stylesheet back after the page replaces the adopted ones', async () => {
  document.body.innerHTML = '<div></div>';
  const shadow = document.querySelector('div')!.attachShadow({ mode: 'open' });
  shadow.innerHTML = '<p>Shadow text</p>';
  const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
  pt.start();
  await waitForDone(1, shadow);
  const own = new CSSStyleSheet();
  for (const root of [document, shadow]) {
    expect(root.adoptedStyleSheets).toHaveLength(1);
    root.adoptedStyleSheets = [own];
  }
  document.body.append(document.createElement('hr'));
  await waitFor(() => shadow.adoptedStyleSheets.length === 2);
  for (const root of [document, shadow]) expect(root.adoptedStyleSheets).toHaveLength(2);
  pt.stop();
  for (const root of [document, shadow]) expect(root.adoptedStyleSheets).toEqual([own]);
});

describe('three-state view lifecycle', () => {
  it('start stamps the configured mode, setDisplayMode flips it live without re-translating, stop clears it', async () => {
    document.body.innerHTML = '<p>Hello world</p>';
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      displayMode: 'translation',
    });
    pt.start();
    await waitForDone(1);
    expect(document.documentElement.getAttribute(DATA_OMNI.display)).toBe('translation');
    const callsBefore = translateBatch.mock.calls.length;

    pt.setDisplayMode('original');
    expect(document.documentElement.getAttribute(DATA_OMNI.display)).toBe('original');
    pt.setDisplayMode('bilingual');
    expect(document.documentElement.hasAttribute(DATA_OMNI.display)).toBe(false);
    // Pure attribute writes — switching modes never issues a translate call.
    expect(translateBatch.mock.calls.length).toBe(callsBefore);

    pt.setDisplayMode('translation');
    pt.stop();
    // stop() restores the untouched page — the mode marker goes with it.
    expect(document.documentElement.hasAttribute(DATA_OMNI.display)).toBe(false);
  });

  it('setDisplayMode before start is remembered and applied by start', async () => {
    document.body.innerHTML = '<p>Hello world</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.setDisplayMode('original'); // inactive: remembered, not applied
    expect(document.documentElement.hasAttribute(DATA_OMNI.display)).toBe(false);
    pt.start();
    await waitForDone(1);
    expect(document.documentElement.getAttribute(DATA_OMNI.display)).toBe('original');
    pt.stop();
  });
});

describe('SPA re-injection protection', () => {
  // A DONE gloss means the final fill ran and the HTML cache holds its payload —
  // deleting a still-streaming gloss exercises the (separate) pending path.
  const doneGloss = () => document.querySelector<HTMLElement>(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`);

  it('a host-deleted gloss is re-injected from the cached HTML — zero extra translate calls', async () => {
    document.body.innerHTML = '<p>Hello world</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitFor(() => doneGloss() !== null);
    expect(doneGloss()!.textContent).toContain('[t]Hello world');
    const calls = translateBatch.mock.calls.length;

    doneGloss()!.remove(); // the host's keyed re-render eats our node
    pt.notifyShadowAttached(); // second healing path — see the cap test's note
    await waitFor(() => doneGloss() !== null);

    const revived = doneGloss();
    expect(revived).not.toBeNull();
    expect(revived!.textContent).toContain('[t]Hello world');
    expect(translateBatch.mock.calls.length).toBe(calls); // refilled from cache, not re-translated
    pt.stop();
  });

  it('concedes after MAX_REINJECT rounds against a host that keeps deleting', async () => {
    document.body.innerHTML = '<p>Hello world</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();

    for (let round = 0; round < 3; round++) {
      await waitFor(() => doneGloss() !== null);
      expect(doneGloss(), `round ${round}: gloss should exist before deletion`).not.toBeNull();
      doneGloss()!.remove();
      // Belt and braces: the eviction path answers the removal record, and the
      // RESCAN healer answers this nudge — production has both signals, and
      // driving both keeps the round count deterministic here.
      pt.notifyShadowAttached();
    }
    // Third re-injection was the last allowed — the fourth deletion sticks.
    await waitFor(() => doneGloss() !== null);
    expect(doneGloss()).not.toBeNull();
    doneGloss()!.remove();
    pt.notifyShadowAttached();
    await tick(300); // NEGATIVE assertion — a fixed wait is the point (covers the 150ms rescan debounce)
    expect(document.querySelector(`[${DATA_OMNI.translated}]`)).toBeNull();
    pt.stop();
  });

  it('tries once more after the rounds run out, then leaves the host alone', async () => {
    vi.useFakeTimers();
    try {
      document.body.innerHTML = '<p>Hello world</p>';
      new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 }).start();
      await vi.advanceTimersByTimeAsync(300);
      const evictAll = async () => {
        let rounds = 0;
        for (; doneGloss(); rounds++) {
          doneGloss()!.remove();
          await vi.advanceTimersByTimeAsync(300);
        }
        return rounds;
      };
      expect(await evictAll()).toBe(4); // three heals, then the one that sticks
      await vi.advanceTimersByTimeAsync(5_000);
      expect(doneGloss()?.textContent).toBe('[t]Hello world');
      await evictAll();
      await vi.advanceTimersByTimeAsync(60_000);
      expect(doneGloss()).toBeNull();
      expect(translateBatch).toHaveBeenCalledOnce();
    } finally {
      for (const pt of liveTranslators) pt.stop();
      vi.useRealTimers();
    }
  });

  it('the unchanged-drop is OUR removal — never resurrected, never re-translated', async () => {
    translateBatch.mockImplementation(async ({ items }: { items: string[] }) => ({
      items: [...items], // engine returns the input unchanged (already target language)
      providerId: 'mock',
    }));
    document.body.innerHTML = '<p>Hello world</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await tick();
    expect(document.querySelector(`[${DATA_OMNI.translated}]`)).toBeNull(); // dropped as unchanged
    const calls = translateBatch.mock.calls.length;
    await tick(80); // give any (wrong) resurrection loop time to fire
    expect(document.querySelector(`[${DATA_OMNI.translated}]`)).toBeNull();
    expect(translateBatch.mock.calls.length).toBe(calls);
    pt.stop();
  });

  it('a gloss evicted while still PENDING re-enters the pipeline', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    translateBatch.mockImplementationOnce(async ({ items }: { items: string[] }) => {
      await gate; // hold the first batch open so the gloss stays a spinner
      return { items: items.map((s) => `[t]${s}`), providerId: 'mock' };
    });
    document.body.innerHTML = '<p>Hello world</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitFor(
      () =>
        translateBatch.mock.calls.length === 1 &&
        !!document.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="pending"]`)
    );
    const spinner = document.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="pending"]`);
    expect(spinner).not.toBeNull();

    spinner!.remove(); // host eats the pending gloss
    await waitFor(() => translateBatch.mock.calls.length >= 2);
    release();
    await waitForDone();

    // The unit re-entered the pipeline: a second translate call filled a fresh gloss.
    expect(translateBatch.mock.calls.length).toBeGreaterThanOrEqual(2);
    const revived = document.querySelector(`[${DATA_OMNI.translated}]`);
    expect(revived).not.toBeNull();
    expect(revived!.textContent).toContain('[t]Hello world');
    pt.stop();
  });
});

describe('<pre> translation (prose vs code)', () => {
  it('a PLAIN <pre> (mail archive / poetry) translates, keeping its newlines in the payload', async () => {
    document.body.innerHTML = '<pre>First line of the letter\nSecond line follows here</pre>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);
    const gloss = document.querySelector(`pre [${DATA_OMNI.translated}]`);
    expect(gloss).not.toBeNull();
    // The engine received the RAW text — line structure intact, not collapsed.
    const sent = translateBatch.mock.calls.flatMap((c) => c[0].items as string[]);
    expect(sent.some((s) => s.includes('First line of the letter\nSecond line follows here'))).toBe(true);
    pt.stop();
  });

  it('pre>code (the Markdown code-block shape) stays untranslated', async () => {
    document.body.innerHTML = '<p>Prose here</p><pre><code>const x = compute()\nreturn x</code></pre>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);
    expect(document.querySelector(`p [${DATA_OMNI.translated}]`)).not.toBeNull();
    expect(document.querySelector(`pre [${DATA_OMNI.translated}]`)).toBeNull();
    pt.stop();
  });

  it('a highlighter-classed <pre> (no <code> child) stays untranslated', async () => {
    document.body.innerHTML =
      '<div class="highlight"><pre><span>def compute():</span></pre></div><pre class="language-js"><span>let y</span></pre>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await tick();
    expect(document.querySelector(`pre [${DATA_OMNI.translated}]`)).toBeNull();
    pt.stop();
  });
});

describe('closed shadow roots (chrome.dom probe + late-attach signal)', () => {
  type ChromeStub = { chrome?: { dom?: { openOrClosedShadowRoot?: (el: Element) => ShadowRoot | null } } };
  const g = globalThis as ChromeStub;
  const closedRoots = new WeakMap<Element, ShadowRoot>();
  const stubChromeDom = () => {
    g.chrome = { dom: { openOrClosedShadowRoot: (el) => closedRoots.get(el) ?? null } };
  };
  const attachClosed = (host: Element, html: string) => {
    const root = host.attachShadow({ mode: 'closed' });
    root.innerHTML = html;
    closedRoots.set(host, root);
    return root;
  };
  afterEach(() => {
    delete g.chrome;
  });

  it('translates content inside a CLOSED root when the probe API exists', async () => {
    stubChromeDom();
    document.body.innerHTML = '<x-closed></x-closed>';
    const root = attachClosed(document.querySelector('x-closed')!, '<p>Closed shadow paragraph</p>');
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1, root);
    const gloss = root.querySelector(`[${DATA_OMNI.translated}]`);
    expect(gloss).not.toBeNull();
    expect(gloss!.textContent).toContain('[t]Closed shadow paragraph');
    pt.stop();
    expect(root.querySelector(`[${DATA_OMNI.translated}]`)).toBeNull(); // restore sweeps closed roots too
  });

  it('a root attached AFTER the walk is picked up by the notifyShadowAttached rescan', async () => {
    stubChromeDom();
    document.body.innerHTML = '<p>Light text</p><x-late></x-late>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitFor(() => !!document.querySelector(`p [${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`));
    expect(document.querySelector(`p [${DATA_OMNI.translated}]`)).not.toBeNull();

    // attachShadow on the already-walked host — NO light-DOM mutation fires.
    const root = attachClosed(document.querySelector('x-late')!, '<p>Late closed content</p>');
    pt.notifyShadowAttached(); // what the MAIN-world hook's signal triggers
    await waitFor(() => !!root.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`));
    const gloss = root.querySelector(`[${DATA_OMNI.translated}]`);
    expect(gloss).not.toBeNull();
    expect(gloss!.textContent).toContain('[t]Late closed content');
    pt.stop();
  });
});

describe('<pre> leaf semantics (loose text, wrappers, inline code)', () => {
  it('a container with LOOSE TEXT beside a code-pre still translates the prose', async () => {
    document.body.innerHTML = '<div id="mix">Intro prose here <pre><code>const x = 1</code></pre> closing prose.</div>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);
    const sent = translateBatch.mock.calls.flatMap((c) => c[0].items as string[]).join('|');
    expect(sent).toContain('Intro prose here');
    expect(sent).toContain('closing prose');
    expect(sent).not.toContain('const x = 1'); // the code never rides along
    expect(document.querySelector(`#mix [${DATA_OMNI.translated}]`)).not.toBeNull();
    expect(document.querySelector(`pre [${DATA_OMNI.translated}]`)).toBeNull();
    pt.stop();
  });

  it('a wrapper div whose ONLY child is a code-pre produces no unit at all', async () => {
    document.body.innerHTML = '<p>Real prose</p><div class="highlight"><pre><span>def compute():</span></pre></div>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);
    const sent = translateBatch.mock.calls.flatMap((c) => c[0].items as string[]).join('|');
    expect(sent).not.toContain('def compute'); // code text never reaches the engine
    expect(document.querySelector('.highlight [' + 'data-omni-translated' + ']')).toBeNull();
    pt.stop();
  });

  it('a PROSE pre containing an inline <code> snippet still translates', async () => {
    document.body.innerHTML = '<pre>The changelog says <code>--flag</code> was removed.\nSecond line of prose.</pre>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);
    expect(document.querySelector(`pre [${DATA_OMNI.translated}]`)).not.toBeNull();
    pt.stop();
  });
});

describe('re-injection cap hardening (element-keyed + decay + stale guard)', () => {
  const anyGloss = () => document.querySelector<HTMLElement>(`[${DATA_OMNI.translated}]`);

  it('a host that keeps eating PENDING glosses runs out of rounds (cap survives the re-walk id change)', async () => {
    // Every batch stalls forever — glosses never leave the pending state.
    translateBatch.mockImplementation(() => new Promise(() => {}));
    document.body.innerHTML = '<p>Hello world</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();

    // Initial + up to MAX_REINJECT re-walks = bounded; afterwards the host wins.
    for (let round = 0; round < 6; round++) {
      await waitFor(() => anyGloss() !== null, 1000);
      const g = anyGloss();
      if (!g) break;
      g.remove();
      pt.notifyShadowAttached(); // also drive the rescan healer — production fires both signals
      await tick(200);
    }
    await tick(300);
    expect(anyGloss()).toBeNull(); // conceded — no unbounded pending loop
    // 1 initial batch + at most MAX_REINJECT re-walk batches (each re-walk re-enqueues once).
    expect(translateBatch.mock.calls.length).toBeLessThanOrEqual(4);
    pt.stop();
  });

  it('an eviction in the SAME commit as a text change never refills the stale translation', async () => {
    document.body.innerHTML = '<p id="tgt">Hello world</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitFor(() => anyGloss()?.getAttribute(DATA_OMNI.state) === 'done');

    // One React-style commit: swap the text AND delete our gloss.
    const p = document.getElementById('tgt')!;
    anyGloss()!.remove();
    (p.firstChild as Text).data = 'Completely new text';
    await tick(60); // eviction path runs on the MO batch — must NOT refill "[t]Hello world"
    const early = anyGloss();
    expect(early?.textContent ?? '').not.toContain('[t]Hello world');

    // The debounced retranslate then owns it with the NEW text.
    await waitFor(() => (anyGloss()?.textContent ?? '').includes('[t]Completely new text'));
    expect(anyGloss()!.textContent).toContain('[t]Completely new text');
    pt.stop();
  });

  it('benign re-renders spaced past the decay window never exhaust the cap', async () => {
    vi.useFakeTimers({ toFake: ['Date'] }); // only Date.now — real timers keep driving the pipeline
    try {
      document.body.innerHTML = '<p>Hello world</p>';
      const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
      pt.start();
      const done = () => document.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`);
      for (let round = 0; round < 6; round++) {
        const t0 = Date.now();
        while (!done() && Date.now() - t0 < 3000) await new Promise((r) => setTimeout(r, 20));
        expect(done(), `round ${round}`).not.toBeNull();
        done()!.remove();
        pt.notifyShadowAttached();
        vi.setSystemTime(Date.now() + 6_000); // next attempt lands past REINJECT_DECAY_MS
        await new Promise((r) => setTimeout(r, 250));
      }
      // Six evictions, all re-injected — a benign host never starves.
      expect(done()).not.toBeNull();
      pt.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('mutations INSIDE an adopted closed root are observed (eviction heals there too)', async () => {
    const closedRoots = new WeakMap<Element, ShadowRoot>();
    (globalThis as { chrome?: unknown }).chrome = {
      dom: { openOrClosedShadowRoot: (el: Element) => closedRoots.get(el) ?? null },
    };
    try {
      document.body.innerHTML = '<x-c></x-c>';
      const host = document.querySelector('x-c')!;
      const root = host.attachShadow({ mode: 'closed' });
      root.innerHTML = '<p>Closed content here</p>';
      closedRoots.set(host, root);
      const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
      pt.start();
      await waitFor(() => root.querySelector(`[${DATA_OMNI.translated}]`) !== null);

      root.querySelector(`[${DATA_OMNI.translated}]`)!.remove(); // host re-render inside the CLOSED root
      await waitFor(() => root.querySelector(`[${DATA_OMNI.translated}]`) !== null);
      expect(root.querySelector(`[${DATA_OMNI.translated}]`)).not.toBeNull(); // MO on the closed root delivered
      pt.stop();
    } finally {
      delete (globalThis as { chrome?: unknown }).chrome;
    }
  });
});

describe('Paragraph interleaving paragraphInterleave', () => {
  const multiPara = '<p>First paragraph here<br><br>Second paragraph here<br>Third paragraph here</p>';

  it('OFF (default): whole translation stays one gloss at the unit end', async () => {
    document.body.innerHTML = multiPara;
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);
    const glosses = document.querySelectorAll(`[${DATA_OMNI.translated}]`);
    expect(glosses.length).toBe(1);
    expect(document.querySelectorAll(`[${DATA_OMNI.seg}]`).length).toBe(0);
    pt.stop();
  });

  it('ON: each translated paragraph lands after its source paragraph', async () => {
    document.body.innerHTML = multiPara;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(3);
    const p = document.querySelector('p')!;
    const glosses = p.querySelectorAll(`[${DATA_OMNI.translated}]`);
    expect(glosses.length).toBe(3); // one per paragraph
    expect(p.querySelectorAll(`[${DATA_OMNI.seg}]`).length).toBe(2); // segments 2..3 marked
    // Paragraph 1's gloss sits BEFORE the first <br> group (right after its text).
    const firstBr = p.querySelector('br')!;
    expect(glosses[0].nextElementSibling).toBe(firstBr);
    expect(glosses[0].textContent).toContain('[t]First paragraph here');
    expect(glosses[2].textContent).toContain('Third paragraph here');
    // The last gloss is the unit's last element (after the third paragraph).
    expect(p.lastElementChild).toBe(glosses[2]);
    pt.stop();
  });

  it('ON: single-paragraph units are untouched; toggle-off restores byte-exact', async () => {
    document.body.innerHTML = '<p>Just one paragraph</p>' + multiPara;
    const before = '<p>Just one paragraph</p>' + multiPara;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(4);
    expect(document.querySelectorAll('p')[0].querySelectorAll(`[${DATA_OMNI.translated}]`).length).toBe(1);
    pt.stop();
    expect(document.body.innerHTML).toBe(before);
  });

  it('ON: a full rescan leaves an INTACT interleave alone — same nodes, no re-place (F3)', async () => {
    document.body.innerHTML = multiPara;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(3);
    const p = document.querySelector('p')!;
    const before = [...p.querySelectorAll(`[${DATA_OMNI.translated}]`)];
    expect(before.length).toBe(3);
    // Two SPA-style full rescans in a row: the healer must recognise the
    // fingerprint (data-omni-parts) as intact and not rebuild the layout.
    pt.notifyShadowAttached();
    await tick(300);
    pt.notifyShadowAttached();
    await tick(300);
    const after = [...p.querySelectorAll(`[${DATA_OMNI.translated}]`)];
    expect(after.length).toBe(3);
    after.forEach((node, i) => expect(node).toBe(before[i])); // node identity — never re-created
    // A REAL eviction still heals: chew one segment out, rescan, layout returns.
    p.querySelector(`[${DATA_OMNI.seg}]`)!.remove();
    await waitForDone(3);
    pt.notifyShadowAttached();
    await waitFor(() => p.querySelectorAll(`[${DATA_OMNI.translated}]`).length === 3);
    expect(p.querySelectorAll(`[${DATA_OMNI.translated}]`).length).toBe(3);
    pt.stop();
  });

  it('ON: engine that eats a <br> falls back to the whole-block layout', async () => {
    translateBatch.mockImplementation(async ({ items }: { items: string[] }) => ({
      // Strip ALL placeholders — restored html has no <br>, counts mismatch.
      items: items.map((s: string) => `[t]${s.replace(/\{\{\d+\}\}/g, ' ')}`),
      providerId: 'mock',
    }));
    document.body.innerHTML = multiPara;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(1);
    const glosses = document.querySelectorAll(`[${DATA_OMNI.translated}]`);
    expect(glosses.length).toBe(1); // fallback: single whole-block gloss
    expect(document.querySelectorAll(`[${DATA_OMNI.seg}]`).length).toBe(0);
    pt.stop();
  });
});

describe('Paragraph interleaving — structural safety (review fixes)', () => {
  it('a <br> nested inside an inline child forces the whole-block fallback', async () => {
    // Counts LOOK equal (1 nested break both sides) but interleaving would
    // slice the reproduced <a> markup and insert a gloss inside the link.
    document.body.innerHTML =
      '<p>Contact us: <a href="/x">line one of the address<br>line two of it</a> and see more.</p>';
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(1);
    expect(document.querySelectorAll(`[${DATA_OMNI.translated}]`).length).toBe(1); // whole block
    expect(document.querySelectorAll(`[${DATA_OMNI.seg}]`).length).toBe(0);
    expect(document.querySelector('a')!.querySelector(`[${DATA_OMNI.translated}]`)).toBeNull();
    pt.stop();
  });

  it('comments inside a <br> run do not break the group (still interleaves)', async () => {
    document.body.innerHTML = '<p>First paragraph here<br><!-- sep --><br>Second paragraph here</p>';
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(2);
    const p = document.querySelector('p')!;
    expect(p.querySelectorAll(`[${DATA_OMNI.translated}]`).length).toBe(2);
    expect(p.querySelectorAll(`[${DATA_OMNI.seg}]`).length).toBe(1);
    pt.stop();
  });

  it('a unit OPENING on a <br> falls back to the whole block (no empty stray gloss)', async () => {
    // Placeholder-position-preserving mock: a real engine keeps the leading
    // {{n}} at the head, so the translated FIRST paragraph is empty (the
    // default mock's [t] prefix would fabricate content before the break).
    translateBatch.mockImplementation(async ({ items }: { items: string[] }) => ({
      items: items.map((s: string) => s.replace(/^((?:\{\{\d+\}\})*)/, '$1[t]')),
      providerId: 'mock',
    }));
    document.body.innerHTML = '<p><br>Starts after a break with enough text to go block mode</p>';
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(1);
    const glosses = document.querySelectorAll(`[${DATA_OMNI.translated}]`);
    expect(glosses.length).toBe(1);
    expect(glosses[0].textContent!.trim().length).toBeGreaterThan(0);
    pt.stop();
  });

  it('partial eviction heals: host deletes the PRIMARY gloss → full re-place from cache', async () => {
    document.body.innerHTML = '<p>First paragraph here<br><br>Second paragraph here</p>';
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(2);
    const p = document.querySelector('p')!;
    expect(p.querySelectorAll(`[${DATA_OMNI.translated}]`).length).toBe(2);
    // Host evicts the PRIMARY (non-seg) gloss only.
    p.querySelector(`[${DATA_OMNI.translated}]:not([${DATA_OMNI.seg}])`)!.remove();
    await waitForDone(2);
    const glosses = p.querySelectorAll(`[${DATA_OMNI.translated}]`);
    expect(glosses.length).toBe(2); // fully re-placed
    expect(glosses[0].textContent).toContain('First paragraph here');
    pt.stop();
  });

  it('partial eviction heals: host deletes a SEGMENT → full re-place from cache', async () => {
    document.body.innerHTML = '<p>First paragraph here<br><br>Second paragraph here</p>';
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitFor(() => document.querySelectorAll(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`).length === 2);
    const p = document.querySelector('p')!;
    p.querySelector(`[${DATA_OMNI.seg}]`)!.remove();
    await waitFor(() => p.querySelectorAll(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`).length === 2);
    const glosses = p.querySelectorAll(`[${DATA_OMNI.translated}]`);
    expect(glosses.length).toBe(2);
    expect(glosses[1].textContent).toContain('Second paragraph here');
    pt.stop();
  });
});

describe('Paragraph interleaving — self-eviction loop guard (oracle B-1)', () => {
  it('a SECOND partial eviction still heals (the re-place must not burn the quota on itself)', async () => {
    document.body.innerHTML = '<p>First paragraph here<br><br>Second paragraph here</p>';
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(2);
    const p = document.querySelector('p')!;
    p.querySelector(`[${DATA_OMNI.seg}]`)!.remove();
    await waitForDone(2);
    expect(p.querySelectorAll(`[${DATA_OMNI.translated}]`).length).toBe(2); // healed once
    // Host strikes again within the decay window — an un-marked self-removal
    // would have saturated bumpReinject (3 attempts) during the first heal.
    p.querySelector(`[${DATA_OMNI.seg}]`)!.remove();
    await waitForDone(2);
    const glosses = p.querySelectorAll(`[${DATA_OMNI.translated}]`);
    expect(glosses.length).toBe(2); // healed AGAIN
    expect(glosses[1].textContent).toContain('Second paragraph here');
    pt.stop();
  });
});

describe('Paragraph interleaving — newline paragraphs (pre-wrap hosts, v2)', () => {
  const PRE = 'style="white-space:pre-wrap"';

  it('interleaves \\n-separated paragraphs of a single text node (the X/Threads shape)', async () => {
    document.body.innerHTML = `<div ${PRE}>First tweet paragraph right here\n\nSecond paragraph of the tweet\n\nThird one closes it out</div>`;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(3);
    const div = document.querySelector('div')!;
    const glosses = [...div.querySelectorAll(`[${DATA_OMNI.translated}]`)];
    expect(glosses.length).toBe(3);
    expect(div.querySelectorAll(`[${DATA_OMNI.seg}]`).length).toBe(2);
    expect(div.hasAttribute(DATA_OMNI.split)).toBe(true);
    expect(glosses[0].textContent).toContain('First tweet paragraph');
    expect(glosses[2].textContent).toContain('Third one closes');
    // Each gloss sits right after its source paragraph: the node FOLLOWING
    // gloss #0 must be the text node that STARTS with the separator newlines.
    const after = glosses[0].nextSibling!;
    expect(after.nodeType).toBe(3);
    expect((after.textContent ?? '').startsWith('\n\n')).toBe(true);
    pt.stop();
    // Byte-exact restore: the split nodes have been rejoined, marker gone.
    expect(document.body.innerHTML).toBe(
      `<div ${PRE}>First tweet paragraph right here\n\nSecond paragraph of the tweet\n\nThird one closes it out</div>`
    );
    pt.stop();
  });

  it('a trailing \\n on the source preserves newline interleave layout', async () => {
    // Edge runs are whitespace, not separators; only interior runs count as split boundaries.
    document.body.innerHTML = `<div ${PRE}>First paragraph text here\n\nSecond paragraph text here\n</div>`;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(2);
    const div = document.querySelector('div')!;
    expect(div.querySelectorAll(`[${DATA_OMNI.translated}]`).length).toBe(2);
    expect(div.querySelectorAll(`[${DATA_OMNI.seg}]`).length).toBe(1);
    pt.stop();
    // Byte-exact restore including the trailing newline.
    expect(document.body.innerHTML).toBe(`<div ${PRE}>First paragraph text here\n\nSecond paragraph text here\n</div>`);
  });

  it('does NOT interleave when white-space does not preserve newlines', async () => {
    document.body.innerHTML = '<div>Newlines collapse here\n\nso this is really one flowing paragraph</div>';
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(1);
    expect(document.querySelectorAll(`[${DATA_OMNI.translated}]`).length).toBe(1);
    expect(document.querySelectorAll(`[${DATA_OMNI.seg}]`).length).toBe(0);
    expect(document.querySelector(`[${DATA_OMNI.split}]`)).toBeNull();
    pt.stop();
  });

  it('mixed direct <br> + newline shape falls back to the whole block', async () => {
    document.body.innerHTML = `<div ${PRE}>Alpha paragraph text<br>Beta paragraph text\n\nGamma paragraph text</div>`;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(1);
    expect(document.querySelectorAll(`[${DATA_OMNI.translated}]`).length).toBe(1);
    expect(document.querySelector(`[${DATA_OMNI.split}]`)).toBeNull();
    pt.stop();
  });

  // happy-dom's Ranges are static. Model the DOM replace-data step for
  // full writes only. core-browser exercises the native behavior directly.
  function trackFullWrites() {
    const ranges = vi.spyOn(document, 'createRange');
    onTestFinished(() => ranges.mockRestore());
    return (text: Text, value: string) => {
      text.data = value;
      for (const { value: range } of ranges.mock.results) {
        if (range?.startContainer === text && range.endContainer === text) range.collapse(true);
      }
    };
  }

  it.each(['live', 'stopped', 'detached', 'pooled'])(
    'restores split text when a virtual list reuses a row (%s)',
    async (phase) => {
      const write = trackFullWrites();
      const original = 'First paragraph about morning.\n\nSecond paragraph is obsolete.';
      document.body.innerHTML = `<div ${PRE}>${original}<form><div contenteditable>Draft</div></form></div>`;
      const row = document.querySelector('div')!;
      const first = row.firstChild as Text;
      const editor = row.querySelector('[contenteditable]')!;
      const tail = document.createTextNode(' continuation');
      editor.appendChild(tail);
      const pt = new PageTranslator(document.body, {
        source: 'auto',
        target: 'zh-CN',
        flushDelayMs: 0,
        paragraphInterleave: true,
      });
      pt.start();
      await waitForDone(2);
      const oldId = row.getAttribute(DATA_OMNI.walkId);
      row.remove();
      if (phase === 'detached' || phase === 'pooled') {
        // Stop before or after MutationObserver delivers the removal.
        if (phase === 'pooled') await tick();
        pt.stop();
        document.body.append(row);
      } else {
        await tick();
        document.body.append(row);
        await waitFor(() => row.getAttribute(DATA_OMNI.walkId) !== oldId);
        await waitForDone(2);
        expect(row.getAttribute(DATA_OMNI.walkId)).not.toBe(oldId);
        if (phase === 'stopped') pt.stop();
      }
      if (phase !== 'live') expect(first.data).toBe(original);
      // Frameworks keep the original text node and write the entire new post to it.
      const replacement = 'Replacement post for a new day.';
      write(first, replacement);
      if (phase === 'live') {
        await waitForDone();
        expect(row.querySelector(`[${DATA_OMNI.translated}]`)?.textContent).toBe('[t]' + replacement);
        pt.stop();
      }
      expect(row.firstChild).toBe(first);
      expect(row.textContent).toBe(replacement + 'Draft continuation');
      expect(editor.childNodes).toHaveLength(2);
      expect(editor.lastChild).toBe(tail);
      expect(row.hasAttribute(DATA_OMNI.split)).toBe(false);
      expect(row.hasAttribute(DATA_OMNI.walked)).toBe(false);
      expect(row.hasAttribute(DATA_OMNI.walkId)).toBe(false);
    }
  );

  it.each(['stop', 'detach', 'refill'])(
    'preserves host highlighting and every following paragraph on %s',
    async (action) => {
      const original = 'A city on a calm and sunny afternoon.\n\nA second paragraph.\n\nA third paragraph.';
      document.body.innerHTML = `<div ${PRE}>${original}</div>`;
      const row = document.querySelector('div')!;
      const pt = new PageTranslator(document.body, {
        source: 'auto',
        target: 'zh-CN',
        flushDelayMs: 0,
        paragraphInterleave: true,
      });
      pt.start();
      await waitForDone(3);
      const range = document.createRange();
      range.setStart(row.firstChild!, 2);
      range.setEnd(row.firstChild!, 6);
      const mark = document.createElement('mark');
      range.surroundContents(mark);
      if (action === 'detach') {
        row.remove();
        await tick();
      } else if (action === 'refill') {
        row.querySelector(`[${DATA_OMNI.seg}]`)!.remove();
        await waitForDone(3);
      }
      pt.stop();
      expect(row.textContent).toBe(original);
      expect(row.querySelector('mark')).toBe(mark);
      expect(mark.textContent).toBe('city');
    }
  );

  it('preserves the suffix when a host pulls the start of a paragraph into a new inline element', async () => {
    const original = 'First paragraph about the river.\n\nSecond paragraph about the mountain.';
    document.body.innerHTML = `<div ${PRE}>${original}</div>`;
    const row = document.querySelector('div')!;
    const first = row.firstChild as Text;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(2);
    const word = document.createElement('strong');
    word.textContent = first.substringData(0, 5);
    first.deleteData(0, 5);
    first.before(word);
    pt.stop();
    expect(row.textContent).toBe(original);
    expect(row.firstChild).toBe(word);
  });

  it.each(['replace', 'insert', 'space', 'append'])('keeps all paragraphs after a local edit (%s)', async (edit) => {
    const suffix = '\n\nSecond paragraph.\n\nThird paragraph.';
    document.body.innerHTML = `<div ${PRE}>First  paragraph about the river.${suffix}</div>`;
    const row = document.querySelector('div')!;
    const head = row.firstChild as Text;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(3);
    if (edit === 'replace') head.replaceData(1, 1, 'u');
    if (edit === 'insert') head.insertData(0, 'New ');
    if (edit === 'space') head.deleteData(5, 1);
    if (edit === 'append') head.appendData('\nMore details.');
    const expected = head.data + suffix;
    if (edit === 'replace') {
      await waitFor(() => translateBatch.mock.calls.length > 1);
      await waitForDone(3);
    }
    pt.stop();
    expect(row.firstChild).toBe(head);
    expect(row.textContent).toBe(expected);
  });

  it.each([
    ['First\nparagraph about the river.', true],
    ['First paragraph\n\nabout the river.', true],
    ['First paragraph about the lake.', true],
    ['Updated: First paragraph about the river.', true],
    ['First paragraph', true],
    ['', true],
    ['First paragraph about the river.\n\nNew second paragraph.', false],
    ['First paragraph about the river.\n\nSecond paragraph.', false],
  ] as const)(
    'handles full Text.data writes without losing or duplicating paragraphs (%j)',
    async (value, keepTail) => {
      const write = trackFullWrites();
      const suffix = '\n\nSecond paragraph.';
      document.body.innerHTML = `<div ${PRE}>First paragraph about the river.${suffix}</div>`;
      const row = document.querySelector('div')!;
      const head = row.firstChild as Text;
      const pt = new PageTranslator(document.body, {
        source: 'auto',
        target: 'zh-CN',
        flushDelayMs: 0,
        paragraphInterleave: true,
      });
      pt.start();
      await waitForDone(2);
      write(head, value);
      pt.stop();
      expect(row.textContent).toBe(value + (keepTail ? suffix : ''));
    }
  );

  it('preserves independent edits to the first and last paragraphs across an unchanged middle', async () => {
    const write = trackFullWrites();
    const original = 'First paragraph about the river.\n\nSecond paragraph.\n\nThird paragraph.';
    document.body.innerHTML = `<div ${PRE}>${original}</div>`;
    const row = document.querySelector('div')!;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(3);
    const [first, , last] = Array.from(row.childNodes).filter((n): n is Text => n.nodeType === 3);
    // A full write collapses the live Range. Only the edit to the last
    // paragraph distinguishes this from replacing the entire post.
    write(first, 'A different introduction.');
    last.appendData(' Another detail.');
    pt.stop();
    expect(row.textContent).toBe('A different introduction.\n\nSecond paragraph.\n\nThird paragraph. Another detail.');
  });

  it('host framework rewriting the first half deletes OUR untouched leftovers and retranslates clean', async () => {
    const write = trackFullWrites();
    document.body.innerHTML = `<div ${PRE}>Original first paragraph\n\nOriginal second paragraph</div>`;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(2);
    const div = document.querySelector('div')!;
    expect(div.querySelectorAll(`[${DATA_OMNI.translated}]`).length).toBe(2);
    // React-style rewrite: the framework holds the FIRST text node and writes
    // the complete new tweet into it — our minted continuation is now a stale
    // duplicate.
    const firstText = [...div.childNodes].find((n) => n.nodeType === 3)!;
    write(firstText as Text, 'Replaced whole tweet text in one node');
    // characterData → retranslate debounce → rewalk → re-translate
    await waitFor(() => (div.textContent ?? '').includes('[t]Replaced whole tweet'));
    const text = div.textContent ?? '';
    expect(text).not.toContain('Original second'); // stale leftover deleted
    expect(text).toContain('Replaced whole tweet');
    expect(text).toContain('[t]Replaced whole tweet'); // retranslated
    pt.stop();
  });
});

describe('Paragraph interleaving — edge cases (evidence gate, nl refill)', () => {
  const PRE = 'style="white-space:pre-wrap"';

  it('B-1: a text change ELSEWHERE in the unit must NOT delete minted host paragraphs', async () => {
    // The X shape: text node with paragraphs + an inline span (hashtag/label).
    document.body.innerHTML = `<div ${PRE}>Alpha paragraph text here\n\nBeta paragraph text here <span id="tag">#x</span></div>`;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(2);
    const div = document.querySelector('div')!;
    expect(div.querySelectorAll(`[${DATA_OMNI.translated}]`).length).toBe(2);
    // Host edits ONLY the span — the retained split halves are untouched.
    document.getElementById('tag')!.textContent = '#y';
    await waitFor(() =>
      [...div.querySelectorAll(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`)].some((g) =>
        g.textContent?.includes('#y')
      )
    );
    const text = div.textContent ?? '';
    // The real host paragraph must survive.
    expect(text).toContain('Beta paragraph text here');
    expect(text).toContain('#y');
    pt.stop();
    expect(document.body.innerHTML).toContain('Beta paragraph text here');
  });

  it('B-2: partial eviction of a NEWLINE-interleaved unit heals from cache', async () => {
    document.body.innerHTML = `<div ${PRE}>First newline paragraph here\n\nSecond newline paragraph here</div>`;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(2);
    const div = document.querySelector('div')!;
    expect(div.querySelectorAll(`[${DATA_OMNI.translated}]`).length).toBe(2);
    div.querySelector(`[${DATA_OMNI.seg}]`)!.remove();
    await waitForDone(2);
    const glosses = div.querySelectorAll(`[${DATA_OMNI.translated}]`);
    expect(glosses.length).toBe(2); // re-placed, not permanently lost
    expect(glosses[1].textContent).toContain('Second newline paragraph');
    pt.stop();
  });
});

describe('Paragraph interleaving — X multi-span shape (v2.1 DOM carving)', () => {
  it('interleaves newlines buried inside inline spans (the real tweetText shape)', async () => {
    // X slices tweet prose into multiple inline <span>s; the \n separators
    // live INSIDE span text nodes, never as direct children of the unit.
    document.body.innerHTML =
      '<div style="white-space:pre-wrap"><span>Trust her tonight friends \n\n1u- </span><span>Kayla Thornton</span><span> Over 8.5 Points\n\nAlready dropped fifteen against this team recently.</span></div>';
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(3);
    const div = document.querySelector('div')!;
    const glosses = [...div.querySelectorAll(`[${DATA_OMNI.translated}]`)];
    expect(glosses.length).toBe(3); // 2 newline runs → 3 paragraphs
    expect(div.querySelectorAll(`[${DATA_OMNI.seg}]`).length).toBe(2);
    expect(glosses[0].textContent).toContain('Trust her tonight');
    expect(glosses[1].textContent).toContain('Over 8.5 Points');
    expect(glosses[2].textContent).toContain('Already dropped fifteen');
    // Reproduced inline markup survives the carve: the second paragraph's
    // gloss contains the reproduced <span> boundary without broken tags.
    pt.stop();
    expect(document.body.innerHTML).toBe(
      '<div style="white-space:pre-wrap"><span>Trust her tonight friends \n\n1u- </span><span>Kayla Thornton</span><span> Over 8.5 Points\n\nAlready dropped fifteen against this team recently.</span></div>'
    );
    pt.stop();
  });
});

describe('Paragraph interleaving — no carving into interactive elements (v2.1 self-review)', () => {
  it('newlines inside an <a> never mint segments — gloss must not become link content', async () => {
    document.body.innerHTML =
      '<div style="white-space:pre-wrap">Intro text before the linked address here <a href="/x">First address line\n\nSecond address line</a> trailing text after</div>';
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      paragraphInterleave: true,
    });
    pt.start();
    await waitForDone(1);
    const div = document.querySelector('div')!;
    expect(div.querySelectorAll(`[${DATA_OMNI.translated}]`).length).toBe(1); // whole block
    expect(document.querySelector('a')!.querySelector(`[${DATA_OMNI.translated}]`)).toBeNull();
    expect(div.querySelector(`[${DATA_OMNI.split}]`)).toBeNull();
    pt.stop();
  });
});

describe('units without a box of their own (display: contents)', () => {
  // The browser never reports a boxless target, and stays silent when a target is observed twice.
  class BoxIO extends ControlledIO {
    override observe(el: Element) {
      if (this.observed.has(el)) return;
      super.observe(el);
      if ((el as HTMLElement).style.display !== 'contents') this.emit([el], true);
    }
  }
  const items = () => translateBatch.mock.calls.flatMap(([r]) => (r as { items: string[] }).items);
  const start = (markup: string) => {
    globalThis.IntersectionObserver = BoxIO as unknown as typeof IntersectionObserver;
    document.body.innerHTML = markup;
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    return pt;
  };
  const contents = (inner: string) => `<div style="display:contents">${inner}</div>`;

  it('translates bare text through the box around it, shared by its neighbours', async () => {
    start(`<section>${contents('First cell')}${contents('Second cell')}</section>`);
    await waitForDone(2);
    // A third one joins while the box has no other unit waiting.
    document.querySelector('section')!.insertAdjacentHTML('beforeend', contents('Third cell'));
    await waitForDone(3);
    expect(items().sort()).toEqual(['First cell', 'Second cell', 'Third cell']);
    expect(ControlledIO.instance.observed.size).toBe(0);
  });

  it('notices a unit joining a box that is already observed', async () => {
    let release!: () => void;
    const detect = vi
      .spyOn(skipPolicyModule, 'detectSaysSkip')
      .mockImplementationOnce(() => new Promise((resolve) => (release = () => resolve(false))));
    try {
      start(`<section>${contents('First cell')}</section>`);
      await waitFor(() => !!release);
      document.querySelector('section')!.insertAdjacentHTML('beforeend', contents('Second cell'));
      await waitForDone(1);
      release();
      await waitForDone(2);
      expect(items()).toEqual(['Second cell', 'First cell']);
    } finally {
      detect.mockRestore();
    }
  });

  it('prefers the box of its own content, and follows a replacement', async () => {
    globalThis.IntersectionObserver = ControlledIO as unknown as typeof IntersectionObserver;
    document.body.innerHTML = `<section>${contents('<span>Cell text</span>')}</section>`;
    new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 }).start();
    const io = () => ControlledIO.instance;
    await waitFor(() => io()?.observed.size === 1);
    expect([...io().observed]).toEqual([document.querySelector('span')]);
    document.querySelector('span')!.outerHTML = '<span>Cell text</span>';
    await waitFor(() => io().observed.has(document.querySelector('span')!));
    expect([...io().observed]).toEqual([document.querySelector('span')]);
    io().emit([document.querySelector('span')!], true);
    await waitForDone(1);
  });

  it('keeps a shared box observed until its last unit goes, and drops everything on stop', async () => {
    globalThis.IntersectionObserver = ControlledIO as unknown as typeof IntersectionObserver;
    document.body.innerHTML = `<section>${contents('First cell')}${contents('Second cell')}</section>`;
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    const section = document.querySelector('section')!;
    await waitFor(() => document.querySelectorAll(`[${DATA_OMNI.walked}]`).length === 2);
    const observed = ControlledIO.instance.observed;
    expect([...observed]).toEqual([section]);
    section.firstElementChild!.remove();
    await tick();
    expect([...observed]).toEqual([section]);
    section.firstElementChild!.remove();
    await tick();
    expect(observed.size).toBe(0);
    section.innerHTML = contents('Third cell');
    await waitFor(() => observed.size === 1);
    pt.stop();
    const maps = pt as unknown as { boxes: Map<unknown, unknown>; boxUnits: Map<unknown, unknown> };
    expect([maps.boxes.size, maps.boxUnits.size]).toEqual([0, 0]);
  });
});

it('refreshes the translation when an inline source element is removed', async () => {
  document.body.innerHTML = '<p>This is a sentence with <strong>important extra words</strong> at the end.</p>';
  const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
  try {
    pt.start();
    await waitFor(() => !!document.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`));
    const before = translateBatch.mock.calls.length;
    document.querySelector('p > strong')!.remove();
    await waitFor(() => translateBatch.mock.calls.length > before);
    expect(translateBatch.mock.calls.length).toBeGreaterThan(before);
  } finally {
    pt.stop();
  }
});

it('retranslates the enclosing paragraph when inline content is added without creating nested units', async () => {
  document.body.innerHTML = '<p>This sentence has its original context.</p>';
  const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
  try {
    pt.start();
    await waitFor(() => !!document.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`));
    const p = document.querySelector('p')!;
    p.insertAdjacentHTML('beforeend', '<em> Additional context matters.</em>');
    await waitFor(
      () => p.querySelector(`[${DATA_OMNI.translated}]`)?.textContent?.includes('Additional context matters') === true
    );
    expect(p.querySelectorAll(`[${DATA_OMNI.translated}]`)).toHaveLength(1);
    expect(p.querySelector('em')!.querySelector(`[${DATA_OMNI.translated}]`)).toBeNull();
    expect(p.querySelector(`[${DATA_OMNI.translated}]`)?.textContent).toContain(
      'This sentence has its original context. Additional context matters.'
    );
  } finally {
    pt.stop();
  }
});

describe('inline content streamed into a block', () => {
  const glosses = () => [...document.querySelectorAll(`[${DATA_OMNI.translated}]`)];
  const items = () => translateBatch.mock.calls.flatMap(([r]) => (r as { items: string[] }).items);
  const start = async (markup: string) => {
    document.body.innerHTML = markup;
    new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 }).start();
    await tick();
  };
  const settled = (text: string) => waitFor(() => glosses().some((g) => g.textContent === `[t]${text}`));

  it.each([
    ['spans', (word: string) => Object.assign(document.createElement('span'), { textContent: word })],
    [
      'spans filled after insertion',
      (word: string) => {
        const span = document.createElement('span');
        setTimeout(() => (span.textContent = word), 5);
        return span;
      },
    ],
  ])('gives one translation of the whole paragraph (%s)', async (_, make) => {
    await start('<p></p>');
    const p = document.querySelector('p')!;
    for (const word of ['The quick ', 'brown fox ', 'jumps over']) {
      p.append(make(word));
      await tick(200);
    }
    await settled('The quick brown fox jumps over');
    expect(glosses().map((g) => g.textContent)).toEqual(['[t]The quick brown fox jumps over']);
    expect(glosses()[0].parentElement).toBe(p);
    // Every request reads the source from its start, without earlier translations.
    for (const item of items())
      expect(item.replace(/{{\d+}}/g, '').trim()).toMatch(/^The quick( brown fox( jumps over)?)?$/);
    expect(document.querySelectorAll(`[${DATA_OMNI.walked}]`)).toHaveLength(1);
  });

  it('uses the block above nested inline elements', async () => {
    await start('<p><b><i></i></b></p>');
    document.querySelector('i')!.append('Nested words');
    await settled('Nested words');
    expect(document.querySelector('p')!.hasAttribute(DATA_OMNI.walked)).toBe(true);
    expect(glosses()).toHaveLength(1);
  });

  it('retires the units inside a container that becomes one block', async () => {
    await start('<div><span>Loose label</span><section>Block part</section></div>');
    await waitForDone(2);
    document.querySelector('section')!.remove();
    await waitFor(() => document.querySelector('div')!.hasAttribute(DATA_OMNI.walked));
    await waitForDone(1);
    expect(glosses().map((g) => g.textContent)).toEqual(['[t]Loose label']);
    expect(document.querySelector('span')!.hasAttribute(DATA_OMNI.walked)).toBe(false);
  });

  it('keeps a form inside the block as its own unit', async () => {
    await start('<div><form><p>Form question</p></form></div>');
    await waitForDone(1);
    const question = document.querySelector('form p')!;
    const id = question.getAttribute(DATA_OMNI.walkId);
    document.querySelector('div')!.prepend('Loose introduction');
    await waitForDone(2);
    expect(question.getAttribute(DATA_OMNI.walkId)).toBe(id);
    expect(items()).toEqual(['Form question', 'Loose introduction']);
  });

  it('adds block children without revisiting their siblings', async () => {
    await start('<div><p>First paragraph</p></div>');
    await waitForDone(1);
    const first = glosses()[0];
    document.querySelector('div')!.insertAdjacentHTML('beforeend', '<p>Second paragraph</p>');
    await waitForDone(2);
    expect(glosses()[0]).toBe(first);
    expect(items()).toEqual(['First paragraph', 'Second paragraph']);
  });

  it('leaves added inline content alone when its block opts out before the scan', async () => {
    await start('<section><p></p></section>');
    document.querySelector('p')!.innerHTML = '<span>Private words</span>';
    await tick(20);
    document.querySelector('section')!.setAttribute('translate', 'no');
    await tick(400);
    expect(items()).toEqual([]);
  });
});

it('yields discovery between slices and cancels unfinished scanning on stop', async () => {
  vi.useFakeTimers();
  let time = 0;
  const clock = vi.spyOn(performance, 'now').mockImplementation(() => time++);
  document.body.innerHTML = Array.from(
    { length: 200 },
    (_, i) => `<p>Paragraph number ${i} for incremental scanning.</p>`
  ).join('');
  const pt = new PageTranslator(document.body, { source: 'en', target: 'zh-CN', flushDelayMs: 100 });
  try {
    pt.start();
    expect(document.querySelectorAll(`[${DATA_OMNI.walked}]`)).toHaveLength(0);
    await vi.advanceTimersToNextTimerAsync();
    const discovered = document.querySelectorAll(`[${DATA_OMNI.walked}]`).length;
    expect(discovered).toBeGreaterThan(0);
    expect(discovered).toBeLessThan(200);
    pt.stop();
    await vi.runAllTimersAsync();
    expect(document.querySelectorAll(`[${DATA_OMNI.walked}]`)).toHaveLength(0);
    expect(translateBatch).not.toHaveBeenCalled();
  } finally {
    pt.stop();
    clock.mockRestore();
    vi.useRealTimers();
  }
});

describe('text that keeps changing', () => {
  const items = () => translateBatch.mock.calls.flatMap(([r]) => (r as { items: string[] }).items);
  const gloss = () => document.querySelector(`[${DATA_OMNI.translated}]`);
  const write = (text: string) => ((document.querySelector('p')!.firstChild as Text).data = text);
  beforeEach(async () => {
    vi.useFakeTimers();
    document.body.innerHTML = '<p>Updated at first</p>';
    new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 }).start();
    await vi.advanceTimersByTimeAsync(300);
    expect(gloss()?.textContent).toBe('[t]Updated at first');
  });
  afterEach(() => {
    for (const pt of liveTranslators) pt.stop();
    vi.useRealTimers();
  });

  it('retranslates a single edit, and later separate edits, without a wait', async () => {
    for (const text of ['Edited once', 'Edited a minute later']) {
      write(text);
      await vi.advanceTimersByTimeAsync(300);
      expect(gloss()?.textContent).toBe(`[t]${text}`);
      await vi.advanceTimersByTimeAsync(60_000);
    }
    expect(items()).toHaveLength(3);
  });

  it.each([200, 1000, 5000])('stops requesting every value of text changing each %i ms', async (interval) => {
    for (let n = 1; n <= 40; n++) {
      write(`Updated ${n} units ago`);
      await vi.advanceTimersByTimeAsync(interval);
      // Whatever is shown describes the text beside it.
      if (gloss()) expect(gloss()!.textContent).toBe(`[t]Updated ${n} units ago`);
    }
    expect(items().length).toBeLessThanOrEqual(7);
    await vi.advanceTimersByTimeAsync(15_000);
    expect(gloss()?.textContent).toBe('[t]Updated 40 units ago');
    expect(items().at(-1)).toBe('Updated 40 units ago');
  });

  it('translates a finished stream soon after its last piece', async () => {
    for (let n = 1; n <= 40; n++) {
      write(`Streamed answer ${'word '.repeat(n)}`);
      await vi.advanceTimersByTimeAsync(100);
    }
    await vi.advanceTimersByTimeAsync(1000);
    expect(gloss()?.textContent?.trim()).toBe(`[t]Streamed answer ${'word '.repeat(40)}`.trim());
    expect(items().length).toBeLessThanOrEqual(4);
  });

  it('does not hold back other elements, or translate after stop', async () => {
    for (let n = 1; n <= 5; n++) {
      write(`Tick number ${n}`);
      await vi.advanceTimersByTimeAsync(1000);
    }
    document.body.insertAdjacentHTML('beforeend', '<h2>Fresh heading</h2>');
    await vi.advanceTimersByTimeAsync(300);
    expect(items()).toContain('Fresh heading');
    const before = items().length;
    for (const pt of liveTranslators) pt.stop();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(items()).toHaveLength(before);
  });
});

it('reopening with page context preserves both pre-summary and post-summary batches', async () => {
  let resolveSummary!: (summary: string) => void;
  summarizePage.mockImplementation(
    () =>
      new Promise<string>((resolve) => {
        resolveSummary = resolve;
      })
  );
  const original = 'Repository installation instructions and configuration options. '.repeat(12);
  document.body.innerHTML = `<p>${original}</p>`;
  const options = { source: 'en', target: 'zh-CN', flushDelayMs: 0, pageContext: true } as const;
  const first = new PageTranslator(document.body, options);
  first.start();
  await waitFor(() => translateBatch.mock.calls.length > 0);
  expect(translateBatch.mock.calls[0][0].context.summary).toBeUndefined();
  resolveSummary('Repository overview');
  await tick();
  document.body.insertAdjacentHTML('beforeend', '<p>Additional usage examples below the fold.</p>');
  await waitFor(() => translateBatch.mock.calls.length === 2);
  expect(translateBatch.mock.calls[1][0].context.summary).toBe('Repository overview');
  await tick();
  const firstContexts = new Map<string, string | undefined>();
  for (const [request] of translateBatch.mock.calls) {
    for (const item of request.items) firstContexts.set(item, request.context.summary);
  }
  expect(firstContexts.size).toBe(2);
  first.stop();
  translateBatch.mockClear();
  const second = new PageTranslator(document.body, options);
  second.start();
  await waitFor(() => translateBatch.mock.calls.length === 2);
  const contexts = new Map<string, string | undefined>();
  for (const [request] of translateBatch.mock.calls) {
    for (const item of request.items) contexts.set(item, request.context.summary);
  }
  expect(contexts).toEqual(firstContexts);
  expect(contexts.get('Additional usage examples below the fold.')).toBe('Repository overview');
  expect(summarizePage).toHaveBeenCalledOnce();
  second.stop();
});

it.each(
  (['bilingual', 'translation'] as const).flatMap((displayMode) =>
    ['hidden', 'style', 'class', 'aria-hidden'].map((attribute) => ({ displayMode, attribute }))
  )
)(
  'refreshes the owning unit when inline $attribute visibility changes in $displayMode mode without nested glosses',
  async ({ attribute, displayMode }) => {
    const sheet = document.createElement('style');
    sheet.textContent = '.hidden-inline-content { display:none }';
    document.head.append(sheet);
    document.body.innerHTML = '<p>This sentence has <span>additional visible context</span> for readers.</p>';
    const p = document.querySelector('p')!;
    const span = p.querySelector('span')!;
    const hide = () =>
      span.setAttribute(
        attribute,
        {
          hidden: '',
          style: 'display:none',
          class: 'hidden-inline-content',
          'aria-hidden': 'true',
        }[attribute]!
      );
    hide();
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0, displayMode });
    const gloss = () => p.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`);
    try {
      pt.start();
      await waitFor(() => !!gloss());
      expect(gloss()?.textContent).not.toContain('additional visible context');
      span.removeAttribute(attribute);
      await waitFor(() => gloss()?.textContent?.includes('additional visible context') === true);
      expect(gloss()?.textContent).toContain('additional visible context');
      expect(p.querySelectorAll(`[${DATA_OMNI.translated}]`)).toHaveLength(1);
      expect(span.querySelector(`[${DATA_OMNI.translated}]`)).toBeNull();
      hide();
      await waitFor(() => !!gloss() && !gloss()?.textContent?.includes('additional visible context'));
      expect(gloss()?.textContent).not.toContain('additional visible context');
      expect(p.querySelectorAll(`[${DATA_OMNI.translated}]`)).toHaveLength(1);
      const calls = translateBatch.mock.calls.length;
      const originalGloss = gloss();
      span.setAttribute('style', 'color:red');
      // Preserve hidden state for the style case while changing only styling.
      if (attribute === 'style') span.setAttribute('style', 'display:none;color:red');
      p.classList.add('cosmetic-change');
      await tick(350);
      expect(translateBatch.mock.calls.length).toBe(calls);
      expect(gloss()).toBe(originalGloss);
    } finally {
      pt.stop();
      sheet.remove();
    }
  }
);

it.each(['class', 'style'])('refreshes tracked descendant units after ancestor %s changes', async (attribute) => {
  const sheet = document.createElement('style');
  sheet.textContent = '.compact .extra, [style*="--compact: 1"] .extra, [aria-hidden="true"] .extra { display:none }';
  document.head.append(sheet);
  document.body.innerHTML =
    '<section><p>First sentence <span class="extra">extra first context</span>.</p><p>Second sentence <span class="extra">extra second context</span>.</p></section><p>Unrelated sentence for readers.</p>';
  const section = document.querySelector('section')!;
  const hide = () =>
    section.setAttribute(
      attribute,
      attribute === 'class' ? 'compact' : attribute === 'style' ? '--compact: 1' : 'true'
    );
  hide();
  const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
  const glosses = () => [...section.querySelectorAll(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`)];
  try {
    pt.start();
    await waitForDone(3);
    expect(glosses().every((el) => !el.textContent?.includes('extra'))).toBe(true);
    section.removeAttribute(attribute);
    await waitFor(() => glosses().length === 2 && glosses().every((el) => el.textContent?.includes('extra')));
    expect(glosses()).toHaveLength(2);
    expect(glosses().every((el) => el.textContent?.includes('extra'))).toBe(true);
    expect(section.querySelector('.extra')?.querySelector(`[${DATA_OMNI.translated}]`)).toBeNull();
    hide();
    await waitFor(() => glosses().length === 2 && glosses().every((el) => !el.textContent?.includes('extra')));
    expect(glosses().every((el) => !el.textContent?.includes('extra'))).toBe(true);
    const previous = glosses();
    const calls = translateBatch.mock.calls.length;
    section.classList.add('cosmetic');
    section.style.color = 'red';
    await tick(400);
    expect(glosses()).toEqual(previous);
    expect(translateBatch.mock.calls).toHaveLength(calls);
  } finally {
    pt.stop();
    sheet.remove();
  }
});

it('checks shadow descendants when inherited host styling changes their visible source', async () => {
  document.body.innerHTML = '<section><div id="shadow-host"></div></section>';
  const section = document.querySelector('section')!;
  const shadow = section.querySelector('#shadow-host')!.attachShadow({ mode: 'open' });
  shadow.innerHTML = '<p>Shadow sentence <span class="extra">inherited extra context</span>.</p>';
  const extra = shadow.querySelector('.extra')!;
  const originalComputedStyle = window.getComputedStyle.bind(window);
  // Model a host custom property used by shadow CSS. Happy-dom does not
  // resolve inherited custom properties across shadow boundaries.
  const styles = vi.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudo) => {
    const computed = originalComputedStyle(el, pseudo);
    if (el !== extra) return computed;
    return new Proxy(computed, {
      get(target, key) {
        if (key === 'display') return section.classList.contains('compact') ? 'none' : 'inline';
        return Reflect.get(target, key, target);
      },
    });
  });
  section.className = 'compact';
  const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
  try {
    pt.start();
    await waitForDone(1, shadow);
    const gloss = () => shadow.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`);
    expect(gloss()?.textContent).not.toContain('inherited extra context');
    section.removeAttribute('class');
    await waitFor(() => !!gloss()?.textContent?.includes('inherited extra context'));
    expect(gloss()?.textContent).toContain('inherited extra context');
    expect(shadow.querySelectorAll(`[${DATA_OMNI.translated}]`)).toHaveLength(1);
    const previous = gloss();
    const calls = translateBatch.mock.calls.length;
    section.className = 'cosmetic';
    await tick(400);
    expect(gloss()).toBe(previous);
    expect(translateBatch.mock.calls).toHaveLength(calls);
  } finally {
    pt.stop();
    styles.mockRestore();
  }
});

it('retires changed tracked descendants under aria-hidden and rediscovers them on reveal', async () => {
  const sheet = document.createElement('style');
  sheet.textContent = '[aria-hidden="true"] .extra { display:none }';
  document.head.append(sheet);
  document.body.innerHTML =
    '<section><p>Readable sentence <span class="extra">extra context for readers</span>.</p></section>';
  const section = document.querySelector('section')!;
  const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
  const gloss = () => section.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`);
  try {
    pt.start();
    await waitForDone();
    expect(gloss()?.textContent).toContain('extra context');
    section.setAttribute('aria-hidden', 'true');
    await waitFor(() => !gloss());
    expect(gloss()).toBeNull();
    section.removeAttribute('aria-hidden');
    await waitFor(() => !!gloss());
    expect(gloss()?.textContent).toContain('extra context');
    expect(section.querySelectorAll(`[${DATA_OMNI.translated}]`)).toHaveLength(1);
  } finally {
    pt.stop();
    sheet.remove();
  }
});

it.each(['bilingual', 'translation'] as const)(
  'keeps a translated overflow tab stable in %s mode',
  async (displayMode) => {
    vi.useFakeTimers();
    let finish!: (result: { items: string[] }) => void;
    translateBatch.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        })
    );
    const sheet = document.createElement('style');
    sheet.textContent = 'nav a { display: flex } nav [aria-hidden="true"] { visibility: hidden }';
    document.head.append(sheet);
    document.body.innerHTML = '<nav><ul><li><a href="#license"><b>GPL-3.0</b> license</a></li></ul></nav>';
    const tab = document.querySelector('li')!;
    const link = tab.querySelector('a')!;
    const gloss = () => link.querySelector(`[${DATA_OMNI.translated}]`);
    let narrow = true;
    // Model the host measuring an item that fits alone but wraps with a gloss.
    // The hidden row still takes up space and participates in the next measurement.
    const measure = () => {
      const overflow = narrow && !!gloss();
      if (overflow === tab.hasAttribute('aria-hidden')) return;
      if (overflow) tab.setAttribute('aria-hidden', 'true');
      else tab.removeAttribute('aria-hidden');
    };
    const host = new MutationObserver(measure);
    host.observe(tab, { childList: true, subtree: true });
    const pt = new PageTranslator(document.body, { source: 'en', target: 'zh-CN', flushDelayMs: 0, displayMode });
    try {
      pt.start();
      await vi.waitFor(() => expect(tab.getAttribute('aria-hidden')).toBe('true'));
      const first = gloss();
      expect(first?.getAttribute(DATA_OMNI.state)).toBe('pending');
      await vi.advanceTimersByTimeAsync(400);
      finish({ items: ['GPL-3.0 许可证'] });
      await vi.advanceTimersByTimeAsync(1500);
      expect(translateBatch).toHaveBeenCalledTimes(1);
      expect(tab.getAttribute('aria-hidden')).toBe('true');
      expect(gloss()).toBe(first);
      expect(first?.textContent).toBe('GPL-3.0 许可证');

      narrow = false;
      measure();
      await vi.advanceTimersByTimeAsync(400);
      expect(gloss()).toBe(first);
      expect(translateBatch).toHaveBeenCalledTimes(1);

      narrow = true;
      measure();
      await vi.advanceTimersByTimeAsync(400);
      link.querySelector('b')!.textContent = 'MIT';
      await vi.advanceTimersByTimeAsync(400);
      expect(translateBatch).toHaveBeenCalledTimes(1);
      narrow = false;
      measure();
      await vi.waitFor(() => expect(gloss()?.textContent).toContain('MIT'));
      expect(translateBatch).toHaveBeenCalledTimes(2);
      expect(link.querySelectorAll(`[${DATA_OMNI.translated}]`)).toHaveLength(1);

      // An explicit opt-out still takes effect while the tab is folded away.
      narrow = true;
      measure();
      tab.closest('nav')!.setAttribute('translate', 'no');
      await vi.advanceTimersByTimeAsync(400);
      expect(gloss()).toBeNull();
      expect(translateBatch).toHaveBeenCalledTimes(2);
    } finally {
      host.disconnect();
      pt.stop();
      sheet.remove();
      vi.useRealTimers();
    }
  }
);

// Drive discovery, the visibility debounce and render frames on the same clock.
// Wait for marker retirement as well as gloss removal before revealing a source.
it.each(
  (['bilingual', 'translation'] as const).flatMap((displayMode) =>
    ['hidden', 'display', 'aria-hidden', 'translate', 'contenteditable', 'sr-only', 'ancestor-hidden'].map(
      (change) => ({ displayMode, change })
    )
  )
)(
  'retires clipped source glosses after $change and restores them once in $displayMode mode',
  async ({ displayMode, change }) => {
    vi.useFakeTimers();
    document.body.innerHTML =
      '<section><p style="overflow-y:hidden;max-height:100px">A long readable paragraph with enough source text to place the translation outside its clipped container.</p></section>';
    const source = document.querySelector('p')!;
    const ancestor = document.querySelector('section')!;
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0, displayMode });
    const glosses = () => [...document.querySelectorAll(`[${DATA_OMNI.translated}]`)];
    const hide = () => {
      if (change === 'hidden') source.hidden = true;
      else if (change === 'display') source.style.display = 'none';
      else if (change === 'sr-only') source.className = 'sr-only';
      else if (change === 'ancestor-hidden') ancestor.hidden = true;
      else source.setAttribute(change, change === 'translate' ? 'no' : 'true');
    };
    const reveal = () => {
      if (change === 'display') source.style.removeProperty('display');
      else if (change === 'sr-only') source.removeAttribute('class');
      else if (change === 'ancestor-hidden') ancestor.hidden = false;
      else source.removeAttribute(change);
    };
    try {
      pt.start();
      await vi.waitFor(() =>
        expect(document.querySelectorAll(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`)).toHaveLength(1)
      );
      expect(source.nextElementSibling).toBe(glosses()[0]);
      hide();
      await vi.waitFor(() => {
        expect(source.hasAttribute(DATA_OMNI.walked)).toBe(false);
        expect(glosses()).toHaveLength(0);
      });
      expect(glosses()).toHaveLength(0);
      reveal();
      await vi.waitFor(() =>
        expect(document.querySelectorAll(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`)).toHaveLength(1)
      );
      expect(glosses()).toHaveLength(1);
      expect(source.nextElementSibling).toBe(glosses()[0]);
      const requests = translateBatch.mock.calls.length;
      await vi.advanceTimersByTimeAsync(350);
      expect(glosses()).toHaveLength(1);
      expect(translateBatch.mock.calls).toHaveLength(requests);
    } finally {
      pt.stop();
      vi.useRealTimers();
    }
  }
);

it.each(['hidden', 'revealed'])('ignores retired clipped source batch results while %s', async (state) => {
  vi.useFakeTimers();
  let release!: (result: { items: string[] }) => void;
  translateBatch.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        release = resolve;
      })
  );
  document.body.innerHTML =
    '<p style="overflow-y:hidden;max-height:100px">A long readable paragraph with enough source text to place the translation outside its clipped container.</p>';
  const source = document.querySelector('p')!;
  const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
  const gloss = () => document.querySelector(`[${DATA_OMNI.translated}]`);
  try {
    pt.start();
    await vi.waitFor(() => {
      expect(release).toBeTypeOf('function');
      expect(source.hasAttribute(DATA_OMNI.walked)).toBe(true);
      expect(source.nextElementSibling).toBe(gloss());
      expect(gloss()).not.toBeNull();
    });
    source.hidden = true;
    await vi.waitFor(() => {
      expect(source.hasAttribute(DATA_OMNI.walked)).toBe(false);
      expect(gloss()).toBeNull();
    });
    if (state === 'hidden') {
      release({ items: ['STALE RESULT MUST NOT RETURN'] });
      await vi.advanceTimersByTimeAsync(250);
      expect(gloss()).toBeNull();
    }
    source.hidden = false;
    await vi.waitFor(() =>
      expect(document.querySelectorAll(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`)).toHaveLength(1)
    );
    const fresh = gloss();
    if (state === 'revealed') release({ items: ['STALE RESULT MUST NOT RETURN'] });
    await vi.advanceTimersByTimeAsync(350);
    expect(gloss()).toBe(fresh);
    expect(document.querySelectorAll(`[${DATA_OMNI.translated}]`)).toHaveLength(1);
    expect(gloss()?.textContent).not.toContain('STALE RESULT');
  } finally {
    pt.stop();
    vi.useRealTimers();
  }
});

describe.each([
  ['translate', 'no'],
  ['class', 'notranslate'],
])('opt-out boundary for %s="%s"', (attr, value) => {
  const html = document.documentElement;
  const glosses = (root: ParentNode = document) => [...root.querySelectorAll(`[${DATA_OMNI.translated}]`)];
  const items = () => translateBatch.mock.calls.flatMap(([r]) => (r as { items: string[] }).items);
  const start = async (markup: string, count: number) => {
    document.body.innerHTML = markup;
    new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 }).start();
    await waitForDone(count);
  };
  afterEach(() => html.removeAttribute(attr));

  it.each([
    ['unit', 'p'],
    ['wrapper', 'section'],
    ['body', 'body'],
  ])('keeps translations after a class and style change on the %s when html opts out', async (_, selector) => {
    html.setAttribute(attr, value);
    await start('<section><p>First paragraph</p><p>Second paragraph</p></section>', 2);
    const before = glosses();
    const el = document.querySelector<HTMLElement>(selector)!;
    el.classList.add('is-active');
    el.style.color = 'red';
    await tick(400);
    expect(glosses()).toEqual(before);
    expect(items()).toEqual(['First paragraph', 'Second paragraph']);
  });

  it('retranslates changed text when html opts out', async () => {
    html.setAttribute(attr, value);
    await start('<p>Original text</p>', 1);
    document.querySelector('p')!.firstChild!.nodeValue = 'Updated text';
    await waitFor(() => glosses()[0]?.textContent === '[t]Updated text');
    expect(glosses().map((g) => g.textContent)).toEqual(['[t]Updated text']);
    expect(items()).toEqual(['Original text', 'Updated text']);
  });

  it('keeps translations inside a shadow root when html opts out', async () => {
    html.setAttribute(attr, value);
    document.body.innerHTML = '<div></div>';
    const shadow = document.querySelector('div')!.attachShadow({ mode: 'open' });
    shadow.innerHTML = '<p>Shadow paragraph</p>';
    new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 }).start();
    await waitForDone(1, shadow);
    const before = glosses(shadow);
    shadow.querySelector('p')!.classList.add('is-active');
    await tick(400);
    expect(glosses(shadow)).toEqual(before);
    expect(items()).toEqual(['Shadow paragraph']);
  });

  it('ignores opt-outs above a root inside a shadow tree', async () => {
    document.body.innerHTML = '<div></div>';
    const host = document.querySelector('div')!;
    host.setAttribute(attr, value);
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = '<main><p>Shadow paragraph</p></main>';
    const root = shadow.querySelector('main')!;
    new PageTranslator(root, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 }).start();
    await waitForDone(1, shadow);
    const before = glosses(shadow);
    root.classList.add('is-active');
    await tick(400);
    expect(glosses(shadow)).toEqual(before);
    expect(items()).toEqual(['Shadow paragraph']);
  });

  it.each([
    ['unit', 'p'],
    ['wrapper', 'section'],
    ['root', 'body'],
  ])('retires translations when the %s opts out and restores them afterwards', async (_, selector) => {
    html.setAttribute(attr, value);
    await start('<section><p>Private paragraph</p></section>', 1);
    const el = document.querySelector(selector)!;
    el.setAttribute(attr, value);
    await waitFor(() => glosses().length === 0);
    expect(glosses()).toHaveLength(0);
    el.removeAttribute(attr);
    await waitForDone(1);
  });

  it('does not translate content added while the root itself opts out', async () => {
    document.body.setAttribute(attr, value);
    await start('', 0);
    document.body.innerHTML = '<p>Added paragraph</p>';
    await tick(400);
    expect(items()).toEqual([]);
    document.body.removeAttribute(attr);
    await waitForDone(1);
  });

  it('does not translate content added to a shadow root whose host opts out', async () => {
    document.body.innerHTML = '<div></div>';
    const host = document.querySelector('div')!;
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = '<p>First paragraph</p>';
    new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 }).start();
    await waitForDone(1, shadow);
    host.setAttribute(attr, value);
    await waitFor(() => glosses(shadow).length === 0);
    shadow.append(Object.assign(document.createElement('p'), { textContent: 'Added paragraph' }));
    await tick(400);
    expect(glosses(shadow)).toHaveLength(0);
    expect(items()).toEqual(['First paragraph']);
  });
});

describe('re-injection HTML cache (lastHtmlById) LRU cap', () => {
  // White-box peeks: the cache is private by design and invisible from the DOM
  // (an evicted unit still renders — only its zero-network heal source is gone).
  const htmlCache = (pt: PageTranslator) => (pt as unknown as { lastHtmlById: Map<string, string> }).lastHtmlById;
  const walkId = (sel: string) => document.querySelector(sel)!.getAttribute(DATA_OMNI.walkId)!;

  it('over the entry cap evicts the OLDEST unit first (LRU, not newest)', async () => {
    document.body.innerHTML =
      '<p id="u1">First cached unit</p><p id="u2">Second cached unit</p><p id="u3">Third cached unit</p>';
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      maxCachedHtmlEntries: 2,
    });
    pt.start();
    await waitForDone(3);

    const cache = htmlCache(pt);
    expect(cache.size).toBe(2);
    expect(cache.has(walkId('#u1'))).toBe(false); // oldest — evicted first
    expect(cache.has(walkId('#u2'))).toBe(true);
    expect(cache.has(walkId('#u3'))).toBe(true);
    pt.stop();
  });

  it('a cache refill counts as LRU use — the healed unit survives the next eviction', async () => {
    document.body.innerHTML = '<p id="u1">First cached unit</p><p id="u2">Second cached unit</p>';
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      maxCachedHtmlEntries: 2,
    });
    pt.start();
    await waitForDone(2);
    const cache = htmlCache(pt);
    expect([...cache.keys()]).toEqual([walkId('#u1'), walkId('#u2')]); // u1 is the oldest

    // Host deletes u1's translation → the SPA re-injection path refills it FROM CACHE
    // (zero network, no new batch — the peek above is also its LRU touch).
    document.querySelector('#u1 [data-omni-translated]')!.remove();
    await waitFor(() => !!document.querySelector('#u1 [data-omni-translated]'));
    const callsAfterHeal = translateBatch.mock.calls.length;

    // A third unit fills the cache past the cap — u2 (now the oldest) goes.
    document.body.insertAdjacentHTML('beforeend', '<p id="u3">Third cached unit</p>');
    await waitForDone(3);
    expect(cache.size).toBe(2);
    expect(cache.has(walkId('#u1'))).toBe(true); // touched by the refill
    expect(cache.has(walkId('#u2'))).toBe(false); // oldest after the touch
    expect(cache.has(walkId('#u3'))).toBe(true);
    expect(translateBatch.mock.calls.length).toBe(callsAfterHeal + 1); // only u3 requested
    pt.stop();
  });

  it('an evicted unit re-injects through the retranslate path — same text, so the Dexie cache serves it (zero network)', async () => {
    document.body.innerHTML =
      '<p id="u1">First cached unit</p><p id="u2">Second cached unit</p><p id="u3">Third cached unit</p>';
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      maxCachedHtmlEntries: 2,
    });
    pt.start();
    await waitForDone(3);
    const cache = htmlCache(pt);
    expect(cache.has(walkId('#u1'))).toBe(false); // u1's HTML was LRU-evicted

    // Host deletes u1's translation. Its cached HTML is gone, so the heal falls back to
    // re-entering the pipeline (rewalk → streamBatchTranslate). Production
    // serves that request from the Dexie translation cache — the payload is the
    // identical text, hence the identical cache key — and returns it with ZERO
    // network; the mock stands in for that cache-hit response here.
    const callsBefore = translateBatch.mock.calls.length;
    document.querySelector('#u1 [data-omni-translated]')!.remove();
    await waitFor(() => !!document.querySelector('#u1 [data-omni-translated]'));

    const healed = document.querySelector('#u1 [data-omni-translated]');
    expect(healed?.textContent).toContain('[t]First cached unit');
    expect(translateBatch.mock.calls.length).toBe(callsBefore + 1); // one re-request, not a silent give-up
    const resent = translateBatch.mock.calls.at(-1)![0] as { items: string[] };
    expect(resent.items).toEqual(['First cached unit']); // byte-identical payload → same cache key
    expect(cache.size).toBeLessThanOrEqual(2); // the cap holds across heals
    pt.stop();
  });

  it('the char budget evicts until it fits and never stores an entry that cannot fit alone', async () => {
    const long = 'x'.repeat(200); // cached html = '[t]' + the text
    document.body.innerHTML = `<p id="big">${long}</p>`;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      maxCachedHtmlChars: 15, // below one big entry AND below two tiny ones
    });
    pt.start();
    await waitForDone(1);
    // Rendered normally — only the re-injection source is skipped.
    expect(document.querySelector('#big [data-omni-translated]')?.textContent).toContain('[t]xxx');
    expect(htmlCache(pt).size).toBe(0);

    // Two small units (11 chars of cached html each) under a 15-char budget:
    // the older one goes when the second lands.
    document.body.innerHTML = '<p id="s1">Tiny one</p><p id="s2">Tiny two</p>';
    pt.notifyShadowAttached(); // full rescan picks up the swapped-in content
    await waitForDone(2);
    const cache = htmlCache(pt);
    expect(cache.size).toBe(1);
    expect(cache.has(walkId('#s2'))).toBe(true);
    pt.stop();
  });
});

describe('detached pruning + shadow-boundary orphan sweep', () => {
  it.each([false, true])(
    'restores the whole detached subtree even if stop races removal (delivered=%s)',
    async (delivered) => {
      const row = document.createElement('section');
      row.innerHTML =
        '<p>Single paragraph</p>' +
        '<p style="max-height:24px;overflow-y:hidden">This longer source clips its translation and needs an outside sibling.</p>' +
        '<p>First long paragraph<br>Second long paragraph in a row</p>' +
        '<div>Survey text<form><label>Question</label><div contenteditable>Draft</div><button>Next</button></form></div>';
      const original = row.innerHTML;
      document.body.append(row);
      const pt = new PageTranslator(document.body, {
        source: 'auto',
        target: 'zh-CN',
        flushDelayMs: 0,
        paragraphInterleave: true,
      });
      pt.start();
      await waitForDone(7);
      row.remove();
      if (delivered) await tick();
      pt.stop();
      document.body.append(row);
      expect(row.innerHTML).toBe(original);
      pt.start();
      await waitForDone(7);
      pt.stop();
      expect(row.innerHTML).toBe(original);
    }
  );

  const internals = (pt: PageTranslator) =>
    pt as unknown as {
      unitsById: Map<string, unknown>;
      lastHtmlById: Map<string, string>;
      pruneDetached: () => void;
    };

  it('removing a host with an adopted shadow root retires its units (tracking, HTML cache, IO target, glosses)', async () => {
    // ControlledIO: emit only ONE of the shadow's two units — the other stays
    // observed-but-undispatched, which is exactly the IO-pin leak shape (the
    // browser holds an IntersectionObserver target for a detached subtree).
    globalThis.IntersectionObserver = ControlledIO as unknown as typeof IntersectionObserver;
    document.body.innerHTML = '<div id="outer"><div id="host"></div></div>';
    const host = document.getElementById('host')!;
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = '<p id="s1">Shadow paragraph one here</p><p id="s2">Shadow paragraph two here</p>';
    const [s1, s2] = Array.from(shadow.querySelectorAll('p'));
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitFor(() => ControlledIO.instance.observed.has(s1) && ControlledIO.instance.observed.has(s2));
    ControlledIO.instance.emit([s1], true); // s1 translates; s2 keeps its IO registration
    await waitFor(() => !!shadow.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.state}="done"]`));
    expect(internals(pt).unitsById.size).toBe(2);
    expect(internals(pt).lastHtmlById.size).toBe(1); // s1's fill cached its HTML

    document.getElementById('outer')!.remove(); // the whole host leaves the document
    await waitFor(() => internals(pt).unitsById.size === 0);
    expect(internals(pt).unitsById.size).toBe(0); // both shadow units retired
    expect(internals(pt).lastHtmlById.size).toBe(0); // their re-injection sources dropped
    expect(ControlledIO.instance.observed.has(s2)).toBe(false); // IO target released
    expect(shadow.querySelectorAll(`[${DATA_OMNI.translated}]`)).toHaveLength(0); // orphaned gloss swept
    pt.stop();
  });

  it('the detached sweep is debounced: one pass per removal storm, then one per later batch', async () => {
    vi.useFakeTimers();
    try {
      document.body.innerHTML = '<div id="list"></div>';
      const list = document.getElementById('list')!;
      const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
      const prune = vi.spyOn(internals(pt), 'pruneDetached');
      pt.start();
      // Five removal batches (separate observer deliveries) inside one window.
      for (let i = 0; i < 5; i++) {
        const row = document.createElement('p');
        row.textContent = `Row ${i} content here`;
        list.appendChild(row);
        await vi.advanceTimersByTimeAsync(20);
        row.remove();
        await vi.advanceTimersByTimeAsync(20);
      }
      expect(prune).not.toHaveBeenCalled(); // still inside the first debounce window
      await vi.advanceTimersByTimeAsync(1000);
      expect(prune).toHaveBeenCalledTimes(1); // ONE sweep for the whole storm

      // A later batch schedules the next sweep — the window rate-limits, it does
      // not shut the sweeper down.
      const extra = document.createElement('p');
      extra.textContent = 'Late row content';
      list.appendChild(extra);
      await vi.advanceTimersByTimeAsync(20);
      extra.remove();
      await vi.advanceTimersByTimeAsync(20 + 1000);
      expect(prune).toHaveBeenCalledTimes(2);
      pt.stop();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('PageTranslator re-translate cutoff', () => {
  it('stamps every batch with the cutoff the getter returns at send time', async () => {
    globalThis.IntersectionObserver = ControlledIO as unknown as typeof IntersectionObserver;
    document.body.innerHTML = '<p>First paragraph</p><p>Second paragraph</p>';
    const [first, second] = Array.from(document.querySelectorAll('p'));
    let cutoff: number | undefined = 111;
    const pt = new PageTranslator(document.body, {
      source: 'auto',
      target: 'zh-CN',
      flushDelayMs: 0,
      freshSince: () => cutoff,
    });
    pt.start();
    await waitFor(() => ControlledIO.instance.observed.has(first) && ControlledIO.instance.observed.has(second));
    ControlledIO.instance.emit([first], true);
    await waitForDone(1);
    cutoff = 222; // a later batch reads the getter again
    ControlledIO.instance.emit([second], true);
    await waitForDone(2);
    const sent = translateBatch.mock.calls.map(([request]) => (request as { freshSince?: number }).freshSince);
    expect(sent).toEqual([111, 222]);
    pt.stop();
  });

  it('sends no cutoff field without one', async () => {
    document.body.innerHTML = '<p>Plain paragraph</p>';
    const pt = new PageTranslator(document.body, { source: 'auto', target: 'zh-CN', flushDelayMs: 0 });
    pt.start();
    await waitForDone(1);
    expect(translateBatch.mock.calls[0][0]).not.toHaveProperty('freshSince');
    pt.stop();
  });
});
