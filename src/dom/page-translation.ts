/**
 * @module dom/page-translation
 *
 * Orchestrates whole-page bilingual translation from the content side:
 *   - walk + label translation units (idempotent);
 *   - IntersectionObserver → lazy-translate units as they near the viewport;
 *   - MutationObserver → pick up dynamic content (skipping our own output to
 *     avoid self-trigger loops). Three dimensions, because pages change in
 *     three ways: childList (new/removed nodes), attributes (hidden panels
 *     REVEALED — tabs/accordions/details, which the walk pruned while hidden),
 *     and characterData + bare text nodes (skeletons filled in place, React
 *     swapping a text node under an already-walked element);
 *   - onUrlChange → re-scan after SPA navigations.
 *
 * Requests go through the service CONTRACT (proxy-service) — never the engine
 * internals. Batching here is a light debounce+chunk (the background owns the
 * real rate-limit/retry queue); content must not import queue/** (bundle red
 * line), so this stays dependency-free.
 */

import { DATA_OMNI } from '@/constants';
import type { BilingualStyle, DisplayMode, LangCode, SourceLang } from '@/data/models';
import { streamBatchTranslate, type BatchStreamHandle } from '@/services/stream/batch-client';
import { sweepNewlineTokensForDisplay } from '@/services/translation/batch/nl-token';
import { getTranslationService } from '@/services/translation/contract';
import { inSkippedAncestry, isInlineElement, isSkippedElement } from './filter';
import { restoreInline, splitHtmlByBreaks } from './inject/placeholder';
import { applyDisplayMode, ensurePresetStyles, removePresetStyles } from './inject/styles';
import { UnitLayout, unmarkSource } from './inject/unit-layout';
import { withViewportAnchor } from './inject/viewport-anchor';
import {
  ensureGlossNode,
  findGloss,
  glossNewlineRuns,
  insertAtUnitEnd,
  removeAllGloss,
  segGlosses,
  setError,
  setTranslatedHtml,
  sourceBreakGroups,
  sourceClips,
  sourceNewlineRuns,
  withDisplayModeNeutralized,
  type InjectMode,
  type NewlineRun,
} from './inject/wrapper';
import { onUrlChange } from './listen';
import { getPageContext, type PageContext } from './page-context';
import { EDITOR_SELECTOR, TABLE_INTERNAL_DISPLAYS, TABLE_PARENT_TAGS, UNIT_BOUNDARY_SELECTOR } from './policy';
import { detectSaysSkip, scriptSaysSkip, skipPolicy, type SkipPolicy } from './skip-policy';
import { independentForms, walkTranslationUnits, type TranslationUnit } from './traversal';
import { isHidden, isVisuallyHidden, visibleText } from './visibility';

/** Source-text length at/below which the translation goes inline (same line) vs block (own line). */
const INLINE_MAX_CHARS = 40;

/** SPA re-injection attempts per source element before conceding to a hostile host. */
const MAX_REINJECT = 3;
/** Keep scroll backlog on the page, where intersection changes can still remove it. */
const MAX_PAGE_BATCHES = 2;
/** Attempts older than this don't count — benign periodic re-renders never starve. */
const REINJECT_DECAY_MS = 5_000;
/** Longest wait for changing text to settle; changes further apart than this count as separate edits. */
const MAX_SETTLE_MS = 15_000;

/**
 * Caps on the re-injection HTML cache (`lastHtmlById`: one final rendered translation
 * HTML string per translated unit, the zero-network source for SPA re-injection).
 * Uncapped it grows with every unit ever translated on a long session — a heavy
 * page easily pins megabytes of strings. Two bounds because they police
 * different things:
 *   - ENTRY count keeps the per-unit bookkeeping proportional to what a session
 *     can actually revisit (500 units ≈ several screens of prose);
 *   - CHAR budget is the memory ceiling itself — a few giant units would sail
 *     past any sane entry count alone.
 * Both are LRU: the least-recently-filled/refilled unit is dropped first. An
 * evicted unit is never lost — its heal falls back to the retranslate path,
 * which the background serves from the Dexie translation cache (same text →
 * same cache key → zero network), so eviction costs a lookup, never a
 * re-translation.
 */
const MAX_CACHED_HTML_ENTRIES = 500;
/** ~2MB of cache payload (UTF-16 code units; a byte-precise allocator count would be noise). */
const MAX_CACHED_HTML_CHARS = 2 * 1024 * 1024;
/** Detached-unit sweep rate limit — see pruneDetached/schedulePruneDetached. */
const PRUNE_DEBOUNCE_MS = 1_000;

export interface PageTranslatorOptions {
  source: SourceLang;
  target: LangCode;
  /** The page's re-translate cutoff, read for every batch (see TranslateRequest.freshSince). */
  freshSince?: () => number | undefined;
  /**
   * The site whose rules (glossary, prompt style) apply. Defaults to this
   * document's hostname; an about:blank/srcdoc frame passes the site it inherits.
   */
  domain?: string;
  /** Languages the user already reads — never translate text detected as one. */
  skipLanguages?: readonly LangCode[];
  /** Opt-in visual treatment of the translation (blend/underline/highlight/…). */
  bilingualStyle?: BilingualStyle;
  /** Opt-in translation font — 'kai' switches to the brush/kai stack; 'inherit' follows the host. */
  translationFont?: 'kai' | 'inherit';
  /** Three-state view of the translated page (bilingual/translation/original). */
  displayMode?: DisplayMode;
  /** Whole-page context — summarize the page once, inject the overview into every batch. */
  pageContext?: boolean;
  /** Paragraph interleaving — interleave per-paragraph translation into multi-paragraph units (see AppearanceConfig). */
  paragraphInterleave?: boolean;
  /** Formatted translation — placeholder-preserve inline formatting. Default true; false sends/injects plain text. */
  richText?: boolean;
  /**
   * Plain-language copy for a failed unit, in the INTERFACE language. Injected
   * because i18n belongs to the entrypoint: `dom/**` must stay free of the
   * react-app layer, and the interface language follows translate.target at
   * runtime, so the string can only be resolved at failure time. Without it a
   * unit falls back to the raw engine message — English and jargon-heavy, but
   * still the truth about what went wrong.
   */
  errorText?: (raw: string) => string;
  /** Max units per translateBatch RPC. */
  maxBatchItems?: number;
  /** Debounce window to gather newly-visible units before flushing. */
  flushDelayMs?: number;
  /** Preload margin for the IntersectionObserver. */
  rootMargin?: string;
  /** LRU entry cap on the re-injection HTML cache (default MAX_CACHED_HTML_ENTRIES). */
  maxCachedHtmlEntries?: number;
  /** LRU char budget on the re-injection HTML cache (default MAX_CACHED_HTML_CHARS). */
  maxCachedHtmlChars?: number;
}

/**
 * Shared observer config (root document AND each adopted shadow root — the
 * observer's subtree doesn't cross shadow boundaries, so every root is its own
 * observe() target). Reveal-class attributes only — NOT our own data-omni-*
 * markers, so walking/labelling never feeds back into the observer.
 */
const MO_OPTIONS: MutationObserverInit = {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ['hidden', 'style', 'class', 'open', 'aria-hidden', 'translate', 'contenteditable'],
  characterData: true,
};

export class PageTranslator {
  private io: IntersectionObserver | null = null;
  private mo: MutationObserver | null = null;
  private stopUrl: (() => void) | null = null;
  private active = false;
  private readonly unitsById = new Map<string, TranslationUnit>();
  private readonly layouts = new Map<string, UnitLayout>();
  private readonly pending = new Map<string, TranslationUnit>();
  private readonly nearby = new Set<string>();
  /** The element observed for each waiting unit (see boxFor), and the units behind each one. */
  private readonly boxes = new Map<string, Element>();
  private readonly boxUnits = new Map<Element, Set<TranslationUnit>>();
  private readonly dispatching = new Set<string>();
  private processingBatches = 0;
  private epoch = 0;
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  /** In-flight batch streams, cancelled on stop(). */
  private readonly inflight = new Set<BatchStreamHandle>();
  /** unitId → accumulated raw stream text (progressive display before segDone). */
  private readonly streamAcc = new Map<string, string>();
  /** unitId → latest text awaiting a RAF write (coalesces chunk → DOM writes). */
  private readonly streamBuf = new Map<string, string>();
  private rafQueued = false;
  /** unitId → final segDone text awaiting one anchored fill pass per frame. */
  private readonly fillQueue = new Map<string, { unit: TranslationUnit; text: string }>();
  /** Elements already given the late retry — see bumpReinject. */
  private readonly retriedLate = new WeakSet<Element>();
  /** Final rendered HTML per unit — the zero-network source for SPA re-injection.
   *  Insertion order doubles as LRU order (touch = delete + re-set); bounded by
   *  the entry/char caps via cacheHtml (see MAX_CACHED_HTML_*). */
  private readonly lastHtmlById = new Map<string, string>();
  /** Running payload size of `lastHtmlById` (chars) — the budget side of the cap. */
  private cachedHtmlChars = 0;
  /** Re-injection attempts per SOURCE ELEMENT (WeakMap: element identity survives
   *  the pending-path re-walk that mints a fresh unit id; GC owns the cleanup). */
  private readonly reinjectCount = new WeakMap<Element, { n: number; ts: number }>();
  /** How each source element's text has been changing — see settleTime. */
  private readonly textChanges = new WeakMap<Element, { text: string; at: number; run: number; wait: number }>();
  /** Glosses WE removed on purpose (the unchanged-drop) — not host evictions. */
  private readonly selfRemovedGloss = new WeakSet<Element>();
  private fillRafQueued = false;
  /** Stable overview and per-text choices shared across off/on for this view. */
  private pageContext: PageContext | null = null;
  /** The current view's overview scope, opened on the first batch that needs it. */
  private contextScope: string | null = null;
  private contextTitle = '';

  /**
   * Every adopted host-page shadow root, OPEN and CLOSED alike (the walk
   * probes closed roots via anyShadowRoot) — styles + observer + gloss sweep
   * scope. A strong Set on purpose: stop() must sweep glosses out of each
   * root; cleared there, so detached roots don't outlive the session.
   */
  private readonly shadowRoots = new Set<ShadowRoot>();

  private readonly maxBatchItems: number;
  /** Char budget per batch — flush early so long paragraphs don't form a huge prompt. */
  private readonly maxBatchChars = 3000;
  private readonly flushDelayMs: number;
  private readonly rootMargin: string;
  private readonly policy: SkipPolicy;
  private readonly richText: boolean;
  /** Re-injection HTML cache caps (LRU) — see MAX_CACHED_HTML_*. */
  private readonly maxHtmlCacheEntries: number;
  private readonly maxHtmlCacheChars: number;

  constructor(
    private readonly root: Element,
    private readonly opts: PageTranslatorOptions
  ) {
    this.maxBatchItems = opts.maxBatchItems ?? 16;
    this.flushDelayMs = opts.flushDelayMs ?? 60;
    this.rootMargin = opts.rootMargin ?? '300px';
    this.policy = skipPolicy(opts.target, opts.skipLanguages ?? []);
    this.richText = opts.richText ?? true;
    this.maxHtmlCacheEntries = opts.maxCachedHtmlEntries ?? MAX_CACHED_HTML_ENTRIES;
    this.maxHtmlCacheChars = opts.maxCachedHtmlChars ?? MAX_CACHED_HTML_CHARS;
  }

  /**
   * What the engine sees for a unit — the single seam of formatted translation. Rich (default):
   * the placeholder serialization, restored to inline markup on fill. Plain: the
   * visible text with NO tags — cache keys derive from the sent text, so the two
   * modes never share cache entries. Plain mode sends no placeholders, so the
   * engine has no reason to emit `{{n}}`; if it hallucinates one anyway, it lands
   * as harmless literal text (restoreInline can't index empty tags — index 0 is
   * out of range, ok:false, and the fallback escapes it).
   */
  private payload(unit: TranslationUnit): { text: string; tags: string[] } {
    return this.richText ? unit.serialized : { text: unit.text, tags: [] };
  }

  start(): void {
    if (this.active) return;
    this.active = true;
    const epoch = ++this.epoch;
    ensurePresetStyles(this.root.ownerDocument);
    // The three-state view is a property of the TRANSLATED page — stamped on
    // start, live-switchable while active (setDisplayMode), cleared on stop.
    applyDisplayMode(this.root.ownerDocument, this.opts.displayMode ?? 'bilingual');

    this.io = new IntersectionObserver(
      (entries) => {
        if (epoch === this.epoch) this.onIntersect(entries);
      },
      { rootMargin: this.rootMargin }
    );
    // The observer exists BEFORE the first scan: a shadow root discovered
    // mid-walk is attached to this same instance immediately (adoptShadowRoot).
    this.mo = new MutationObserver((muts) => {
      if (epoch === this.epoch) this.onMutations(muts);
    });
    this.mo.observe(this.root, MO_OPTIONS);
    this.scan(this.root);
    this.fetchPageSummary();

    this.stopUrl = onUrlChange(() => {
      // Let the new view settle, then drop units the old view left detached and
      // pick up the new content (walk is idempotent).
      setTimeout(() => {
        if (!this.active || epoch !== this.epoch) return;
        this.pruneDetached();
        // A new view is a new page: the old overview no longer describes it.
        this.fetchPageSummary();
        this.scan(this.root);
      }, 300);
    });
  }

  /**
   * Scope the current view's overview. The page text is sampled only once a
   * batch is about to be translated, so a view with nothing visible to
   * translate (a hidden or off-screen frame, an editor) never sends it.
   */
  private fetchPageSummary(): void {
    this.contextTitle = this.root.ownerDocument.title.trim().slice(0, 200);
    this.pageContext = null;
    // An in-page anchor stays on the same view; only a hash route (#/, #!) is another page.
    const url = this.root.ownerDocument.location?.href.replace(/#(?![/!]).*$/, '');
    this.contextScope = this.opts.pageContext
      ? JSON.stringify([url, this.contextTitle, this.opts.source, this.opts.target, this.opts.freshSince?.()])
      : null;
  }

  /** Reuse the current view's overview without delaying viewport translation. */
  private viewContext(): PageContext | null {
    if (this.pageContext || this.contextScope === null) return this.pageContext;
    this.pageContext = getPageContext(this.root, this.contextScope, async () => {
      // Sample only when this view first needs an overview. Toggling
      // translation must not generate a new paraphrase.
      const text = sampleText(this.root as HTMLElement, 8000);
      if (text.length < 600) return '';
      return getTranslationService().summarizePage(text, this.opts.target, this.opts.freshSince?.());
    });
    return this.pageContext;
  }

  /**
   * A MAIN-world signal reported a shadow root attached AFTER its host was
   * walked (entrypoints/shadow-hook.content). No mutation ever fires inside a
   * tree we haven't adopted, so nudge the debounced rescan — the walk re-probes
   * every host (open and closed, via anyShadowRoot) and adopts what it finds.
   */
  notifyShadowAttached(): void {
    if (this.active) this.scheduleRescan(this.root);
  }

  /**
   * Switch the three-state view of the already-translated page — one attribute
   * write, no re-translation. Remembered on opts so glosses created later (and
   * a future start()) keep the mode.
   */
  setDisplayMode(mode: DisplayMode): void {
    this.opts.displayMode = mode;
    if (this.active) applyDisplayMode(this.root.ownerDocument, mode);
  }

  stop(): void {
    this.active = false;
    this.epoch++;
    if (this.scanTimer !== null) clearTimeout(this.scanTimer);
    this.scanTimer = null;
    this.scanCursor = null;
    this.scanQueue.clear();
    applyDisplayMode(this.root.ownerDocument, 'bilingual');
    this.io?.disconnect();
    this.mo?.disconnect();
    this.stopUrl?.();
    if (this.flushTimer) clearTimeout(this.flushTimer);
    if (this.dynamicTimer) clearTimeout(this.dynamicTimer);
    this.dynamicTimer = null;
    if (this.pruneTimer !== null) clearTimeout(this.pruneTimer);
    this.pruneTimer = null;
    this.rescanQueue.clear();
    this.retranslateQueue.clear();
    this.visibilityQueue.clear();
    // Abort any streaming batches so the background cancels their LLM calls.
    this.inflight.forEach((h) => h.cancel());
    this.inflight.clear();
    this.streamAcc.clear();
    this.streamBuf.clear();
    this.fillQueue.clear();
    // Restore the page: remove every injected translation + clear source markers,
    // anchored so the content the user is reading doesn't jump. Shadow roots
    // are their own querySelectorAll scopes — sweep each adopted one too, and
    // hand back their stylesheet: a sheet left adopted is still our fingerprint
    // on the host (and on the fallback path it is a literal <style> node in the
    // host <head>, which a serialized page would carry).
    const win = this.root.ownerDocument.defaultView;
    withViewportAnchor(() => {
      // Release by identity first, including units outside the observed trees
      // if stop beat the removal observer. Sweep any host-cloned markup last.
      for (const unit of this.unitsById.values()) this.releaseLayout(unit);
      removeAllGloss(this.root);
      this.shadowRoots.forEach((shadow) => removeAllGloss(shadow));
    }, win);
    removePresetStyles(this.root.ownerDocument);
    this.shadowRoots.forEach((shadow) => removePresetStyles(shadow));
    this.shadowRoots.clear();
    this.unitsById.clear();
    this.clearHtmlCache();
    this.pending.clear();
    this.nearby.clear();
    this.boxes.clear();
    this.boxUnits.clear();
    this.dispatching.clear();
    this.processingBatches = 0;
    this.flushTimer = null;
    this.io = this.mo = this.stopUrl = null;
  }

  /**
   * Decide how to inject a unit's translation based on text length and DOM context:
   * Short text (headings, nav items, labels) renders inline on the same line;
   * longer text (paragraphs) renders as a block below the source. Elements whose
   * parent layout cannot legally hold a block sibling (flex/grid tracks, table rows)
   * safely fall back to inline rendering.
   */
  private chooseMode(unit: TranslationUnit): InjectMode {
    // A short comment can be clipped just like a long one. Use the sibling
    // fallback only where the parent layout permits it.
    if (
      unit.text.length <= INLINE_MAX_CHARS &&
      !(unit.element.querySelector(UNIT_BOUNDARY_SELECTOR) && sourceClips(unit.element))
    )
      return 'inline';
    return this.blockSiblingIllegal(unit.element) ? 'inline' : 'block';
  }

  /**
   * True when an `afterend` block sibling would be illegal or break layout under
   * this element's parent — then long text falls back to inline (appended
   * inside, layout-safe) instead of a block sibling. Two families:
   *  - HORIZONTAL TRACKS (flex-row / grid): a block sibling becomes an extra
   *    flex/grid item and breaks the row.
   *  - TABLE INTERNALS (a `<tr>`/`<table>`/row-group parent): a block sibling of
   *    a `<td>`/`<tr>` is a stray non-cell node — invalid table structure. We
   *    check the PARENT, never the cell: a `<td>`'s OWN display is `table-cell`,
   *    which is a legal block container (appending inside is fine).
   */
  private blockSiblingIllegal(el: Element): boolean {
    const parent = el.parentElement;
    if (!parent) return false;
    // Tag-based table check first — non-layout engines don't report table display.
    if (TABLE_PARENT_TAGS.has(parent.tagName.toUpperCase())) return true;
    const win = el.ownerDocument.defaultView;
    if (!win?.getComputedStyle) return false;
    const pcs = win.getComputedStyle(parent);
    const pd = pcs.display;
    if ((pd === 'flex' || pd === 'inline-flex') && !pcs.flexDirection.startsWith('column')) return true;
    if (pd === 'grid' || pd === 'inline-grid') return true;
    return TABLE_INTERNAL_DISPLAYS.has(pd);
  }

  /**
   * Walk a subtree and register units with the browser's intersection test.
   * A window-relative bounding box alone ignores clipping by nested scroll
   * containers and can eagerly translate entire offscreen panels.
   */
  private readonly scanQueue = new Set<Element>();
  private scanCursor: { root: Element; repair: boolean; iterator: Generator<TranslationUnit | null> } | null = null;
  private scanTimer: ReturnType<typeof setTimeout> | null = null;

  private scan(root: Element): void {
    if (!this.active || !this.io) return;
    this.scanQueue.add(root);
    if (this.scanTimer === null) this.scanTimer = setTimeout(() => this.flushScans(), 0);
  }

  /** Bound discovery work per task; batch layout reads before marker writes. */
  private flushScans(): void {
    this.scanTimer = null;
    if (!this.active || !this.io) return;
    const deadline = performance.now() + 6;
    const found: TranslationUnit[] = [];
    do {
      if (!this.scanCursor) {
        const root = this.scanQueue.values().next().value as Element | undefined;
        if (!root) break;
        this.scanQueue.delete(root);
        if (!root.isConnected) continue;
        this.scanCursor = {
          root,
          repair: this.lastHtmlById.size > 0,
          iterator: walkTranslationUnits(root, undefined, (shadow) => this.adoptShadowRoot(shadow)),
        };
      }
      const { root, iterator, repair } = this.scanCursor;
      if (!root.isConnected) {
        this.scanCursor = null;
        continue;
      }
      const next = iterator.next();
      if (next.done) {
        this.scanCursor = null;
        // Initial discovery has no cached glosses to repair.
        if (repair) this.repairMissingGlosses(root);
      } else if (next.value) found.push(next.value);
    } while (performance.now() < deadline);
    const boxes = found.map((unit) => this.boxFor(unit.element));
    for (const [i, unit] of found.entries()) {
      if (!unit.element.isConnected || unit.element.hasAttribute(DATA_OMNI.walked)) continue;
      // Parts of this block were units of their own while it had another shape.
      // The walk read their marks and glosses as content: drop them, read again.
      const parts = this.unitsWithin(unit.element);
      if (parts.length) {
        for (const part of parts) {
          const id = part.getAttribute(DATA_OMNI.walkId);
          if (id && this.unitsById.get(id)?.element === part) this.retireUnit(id);
          unmarkSource(part);
        }
        this.scanQueue.add(unit.element);
        continue;
      }
      unit.element.setAttribute(DATA_OMNI.walked, '');
      unit.element.setAttribute(DATA_OMNI.walkId, unit.id);
      this.unitsById.set(unit.id, unit);
      this.watch(unit, boxes[i]);
    }
    if (this.scanCursor || this.scanQueue.size) this.scanTimer = setTimeout(() => this.flushScans(), 0);
  }

  /** Walked elements that belong to `block`'s own text; a form inside it keeps its separate units. */
  private unitsWithin(block: Element): Element[] {
    return [...block.querySelectorAll(`[${DATA_OMNI.walked}]`)].filter((el) => {
      const boundary = el.closest(UNIT_BOUNDARY_SELECTOR);
      return !boundary || boundary === block || !block.contains(boundary);
    });
  }

  /**
   * Re-injection HTML cache — a per-unit LRU. `lastHtmlById` is BOTH the store
   * and the recency order (Map iteration = insertion order; a touch is a
   * delete + re-set). Eviction is OLDEST-first under either cap; the entry just
   * written is the newest, so it survives unless it cannot fit the char budget
   * on its own (then it is never stored — its unit heals through the
   * retranslate path instead, where the background Dexie cache absorbs the
   * request with zero network).
   */
  private cacheHtml(id: string, html: string): void {
    this.dropCachedHtml(id); // re-insert = refresh recency
    if (html.length > this.maxHtmlCacheChars) return;
    this.lastHtmlById.set(id, html);
    this.cachedHtmlChars += html.length;
    while (this.lastHtmlById.size > this.maxHtmlCacheEntries || this.cachedHtmlChars > this.maxHtmlCacheChars) {
      const oldest = this.lastHtmlById.keys().next().value;
      if (oldest === undefined) break;
      this.dropCachedHtml(oldest);
    }
  }

  /** Read with a recency touch — a unit about to be re-rendered was just used. */
  private peekCachedHtml(id: string): string | undefined {
    const html = this.lastHtmlById.get(id);
    if (html === undefined) return undefined;
    this.lastHtmlById.delete(id);
    this.lastHtmlById.set(id, html);
    return html;
  }

  private dropCachedHtml(id: string): void {
    const html = this.lastHtmlById.get(id);
    if (html === undefined) return;
    this.lastHtmlById.delete(id);
    this.cachedHtmlChars -= html.length;
  }

  private clearHtmlCache(): void {
    this.lastHtmlById.clear();
    this.cachedHtmlChars = 0;
  }

  /**
   * The rescan half of SPA re-injection protection: a tracked unit whose translation
   * is GONE (host deleted it) but whose final HTML is cached gets it back.
   * The walk itself can't help — the source still carries its walked marker,
   * so it is skipped as "done". This complements the eviction path
   * (onMutations) with a trigger-independent healer, and runs ONLY on the
   * FULL rescans (URL change / shadow attach): incremental added-node scans
   * would pay an O(units) sweep for content the eviction path already covers.
   * A unit whose gloss WE dropped (unchanged) has no cached HTML — never
   * resurrected. Shares the per-element attempt cap with the eviction path.
   */
  private repairMissingGlosses(root: Element): void {
    if (root !== this.root) return;
    const win = this.root.ownerDocument.defaultView;
    // Anchored like every other height-changing pass — a full-page heal can
    // restore several blocks above the viewport at once.
    withViewportAnchor(() => {
      for (const [id, unit] of this.unitsById) {
        if (!this.lastHtmlById.has(id)) continue;
        if (!unit.element.isConnected) continue;
        this.refillFromCache(id, unit);
      }
    }, win);
  }

  /**
   * Guarded refill from the HTML cache — the one shared implementation both
   * healing paths use, so the gloss options can never drift between them.
   * True when a gloss was actually (re)created.
   */
  private refillFromCache(id: string, unit: TranslationUnit): boolean {
    const html = this.peekCachedHtml(id);
    if (!html) return false;
    const mode = this.layouts.get(id)?.mode ?? 'block';
    // A surviving gloss usually means "already there (paths raced)" — no
    // attempt burned. EXCEPT an interleaved multi-paragraph unit: the host
    // may have evicted individual SEGMENTS (or the primary — findGloss
    // excludes segments, so that reads as missing), and segment completeness
    // isn't statically checkable (placement depends on live DOM gates). Any
    // eviction on such a unit re-places the whole layout — zero network,
    // placeTranslatedHtml sweeps survivors first, bumpReinject caps hostile
    // loops exactly like every other heal.
    const existing = findGloss(unit, mode);
    const multiPara = this.opts.paragraphInterleave && (splitHtmlByBreaks(html).length > 1 || html.includes('\n'));
    if (existing && !multiPara) return false;
    if (existing && multiPara) {
      // Interleave intact? The placement fingerprint says how many glosses
      // this layout finished with; when they are all still live this is a
      // rescan passing by, not an eviction — return without burning quota.
      // A missing fingerprint (pre-stamp gloss) falls through: one re-place
      // stamps it and the next rescan short-circuits here.
      const expected = Number(existing.getAttribute(DATA_OMNI.parts) ?? '0');
      if (expected > 0 && 1 + segGlosses(unit).length === expected) return false;
    }
    // The source may have changed since this HTML was rendered (e.g. virtual-list
    // recycling, in-place text update) — verify text equality before refilling.
    if (visibleText(unit.element).replace(/\s+/g, ' ').trim() !== unit.text) return false;
    if (!this.bumpReinject(unit)) return false;
    if (existing) {
      // OUR removal — without the marker the observer reads it as a host
      // eviction and re-heals what we just re-placed, a self-feeding loop
      // that burns the whole reinject quota and then rejects REAL evictions
      // for the decay window (oracle review, B-1).
      this.selfRemovedGloss.add(existing);
      existing.remove();
    }
    this.placeTranslatedHtml(unit, this.glossFor(unit), html);
    return true;
  }

  /**
   * Count a re-injection attempt against the ELEMENT (not the unit id — the
   * pending-eviction path re-walks under a fresh id, and an id-keyed cap would
   * reset every cycle, letting a hostile host drive an unbounded re-translate
   * loop). Attempts DECAY: a host that re-renders benignly every few seconds
   * must not exhaust a lifetime budget — only a rapid delete loop (faster than
   * REINJECT_DECAY_MS per round) accumulates to the cap and concedes. A page
   * that was only busy starting up gets one more try once the attempts decay;
   * one per element, so a hostile host still wins.
   */
  private bumpReinject(unit: TranslationUnit): boolean {
    const el = unit.element;
    const now = Date.now();
    const prev = this.reinjectCount.get(el);
    const attempts = prev && now - prev.ts < REINJECT_DECAY_MS ? prev.n + 1 : 1;
    if (attempts > MAX_REINJECT) {
      if (!this.retriedLate.has(el)) {
        this.retriedLate.add(el);
        setTimeout(() => {
          if (this.unitsById.get(unit.id) === unit) this.reinjectEvicted(new Set([unit.id]));
        }, REINJECT_DECAY_MS);
      }
      return false;
    }
    this.reinjectCount.set(el, { n: attempts, ts: now });
    return true;
  }

  /**
   * First encounter with a host-page shadow root (open OR closed): give it the
   * gloss stylesheet (styles don't pierce shadow boundaries) and its own
   * observer attachment (neither does MutationObserver's subtree). The walk
   * itself already descends into the root — this is the per-root plumbing.
   */
  private adoptShadowRoot(shadow: ShadowRoot): void {
    if (this.shadowRoots.has(shadow)) return;
    this.shadowRoots.add(shadow);
    ensurePresetStyles(shadow);
    this.mo?.observe(shadow, MO_OPTIONS);
  }

  /**
   * Drop map entries whose source element has left the document (SPA route
   * change, virtual-list recycling). Without this `unitsById`/`layouts`/
   * `lastHtmlById` only ever grow over a long session and pin detached DOM from
   * being GC'd. Keyed on `isConnected`, so a node that was MOVED (still in the
   * tree) is kept.
   *
   * TIMING: on route change it runs immediately; on mutations it is scheduled
   * through schedulePruneDetached — a DEBOUNCED sweep (at most one per
   * PRUNE_DEBOUNCE_MS window, never postponed by a storm) rather than a pass
   * per mutation batch. The pass is O(units) while a chatty page delivers
   * batches every frame; once per second bounds that cost while detached units
   * (and the IntersectionObserver targets pinning them) linger at most one
   * extra second. Not per scanned subtree either — that would be
   * O(insertions × units).
   */
  private pruneDetached(): void {
    for (const [id, unit] of this.unitsById) {
      // Full per-unit retirement — hand-deleting a subset of the maps here
      // once leaked lastHtmlById (a rendered-HTML string per ever-seen unit)
      // over long SPA sessions, the exact growth this method exists to stop.
      if (!unit.element.isConnected) this.retireUnit(id);
    }
    // Shadow roots whose host left the document: stop pinning the whole
    // detached tree (long SPA sessions rotate components indefinitely). A
    // reused host re-adopts via the walk; MutationObserver holds targets
    // weakly, so no explicit un-observe is needed.
    for (const shadow of this.shadowRoots) {
      if (!shadow.host?.isConnected) this.shadowRoots.delete(shadow);
    }
  }

  /** Debounced entry point for the mutation-driven sweep — see pruneDetached. */
  private schedulePruneDetached(): void {
    if (this.pruneTimer !== null) return; // already pending — do NOT postpone it
    this.pruneTimer = setTimeout(() => {
      this.pruneTimer = null;
      if (!this.active) return;
      this.pruneDetached();
    }, PRUNE_DEBOUNCE_MS);
  }

  /**
   * The element whose visibility stands for `el`'s: normally itself. A
   * `display: contents` element has no box and would never be reported, so use
   * a child that shows part of its text, else the closest ancestor with a box.
   */
  private boxFor(el: Element): Element {
    const win = el.ownerDocument.defaultView;
    const boxless = (node: Element) => win?.getComputedStyle(node).display === 'contents';
    if (!boxless(el)) return el;
    for (const child of el.children) {
      if (child.hasAttribute(DATA_OMNI.translated) || boxless(child) || isHidden(child)) continue;
      if (visibleText(child).trim()) return child;
    }
    let cur: Element = el;
    while (boxless(cur)) {
      const tree = cur.getRootNode();
      const parent = cur.parentElement ?? (tree instanceof ShadowRoot ? tree.host : null);
      if (!parent) break;
      cur = parent;
    }
    return cur;
  }

  private watch(unit: TranslationUnit, box: Element): void {
    if (this.boxes.get(unit.id) === box) return;
    this.unwatch(unit);
    this.boxes.set(unit.id, box);
    const units = this.boxUnits.get(box);
    if (units) {
      // Observing a target again reports nothing; the new unit needs a fresh report.
      units.add(unit);
      this.io?.unobserve(box);
    } else this.boxUnits.set(box, new Set([unit]));
    this.io?.observe(box);
  }

  private unwatch(unit: TranslationUnit): void {
    const box = this.boxes.get(unit.id);
    if (!box) return;
    this.boxes.delete(unit.id);
    const units = this.boxUnits.get(box);
    units?.delete(unit);
    if (units?.size) return;
    this.boxUnits.delete(box);
    this.io?.unobserve(box);
  }

  private onIntersect(entries: IntersectionObserverEntry[]): void {
    if (!this.active) return;
    for (const entry of entries) {
      // Copied, because enqueue() stops watching a unit it skips.
      for (const unit of [...(this.boxUnits.get(entry.target) ?? [])]) {
        if (entry.isIntersecting) {
          this.nearby.add(unit.id);
          this.enqueue(unit);
        } else {
          this.nearby.delete(unit.id);
          this.pending.delete(unit.id);
        }
      }
    }
  }

  private onMutations(muts: MutationRecord[]): void {
    if (!this.active) return; // queued records can still arrive after disconnect — ignore
    // Assigning adoptedStyleSheets raises no event; a page that does it usually changes its DOM too.
    ensurePresetStyles(this.root.ownerDocument);
    this.shadowRoots.forEach((shadow) => ensurePresetStyles(shadow));
    const orphanIds = new Set<string>();
    const evictedIds = new Set<string>();
    let sawRemovals = false;
    for (const m of muts) {
      // Ignore mutations inside our own output (spinner/innerHTML/stream text
      // updates). characterData records target a TEXT node — resolve to its
      // element before the closest() check, or our own stream writes loop back.
      // A childList record on an adopted SHADOW ROOT targets the root itself
      // (nodeType 11): there is no element — and nothing above a root can be
      // our gloss — so it passes the guard with targetEl null.
      const isRootTarget = m.target.nodeType === 11;
      const targetEl = m.target.nodeType === 1 ? (m.target as Element) : isRootTarget ? null : m.target.parentElement;
      if (!isRootTarget && (!targetEl || targetEl.closest?.(`[${DATA_OMNI.translated}]`))) continue;

      // The walk prunes at ANCESTOR level (a contenteditable editor, a <pre>),
      // so nodes inside such subtrees carry no marker — but mutation records
      // START inside them (typing = characterData on a line-div deep in the
      // editor). Without this chain re-check we'd inject translation into content the
      // user is writing. Gates every dynamic entry below.
      // A shadow root is judged by its host.
      const contextEl = targetEl ?? (m.target as ShadowRoot).host;
      const skippedContext = inSkippedAncestry(contextEl, this.root);

      if (m.type === 'attributes') {
        // Visibility changes inside a unit can change its source text. Queue
        // the owning unit, never an inner rescan that could mint nested glosses.
        // The debounced visibleText comparison discards styling-only changes,
        // including our own source styling. Check the holder before skipped
        // ancestry: setting aria-hidden itself makes the changed span skipped.
        const holder = targetEl?.closest(`[${DATA_OMNI.walked}]`);
        if (holder) this.scheduleRetranslate(holder);
        else if (targetEl && !skippedContext) this.scheduleRescan(targetEl);
        // Ancestor selectors and inherited CSS variables can change text inside
        // already walked descendants, which a reveal rescan deliberately skips.
        if (targetEl) {
          this.visibilityQueue.add(targetEl);
          this.scheduleDynamicFlush();
        }
        continue;
      }
      if (m.type === 'characterData') {
        if (targetEl && !skippedContext) this.onTextChanged(targetEl);
        continue;
      }
      for (const node of Array.from(m.addedNodes)) {
        // A bare text node landing under an existing element (skeleton fill,
        // React swapping the text child) never shows up as an added ELEMENT.
        // (targetEl is null only for text dropped DIRECTLY on a shadow root —
        // not a real content shape; skip it.)
        if (node.nodeType === 3) {
          if (targetEl && !skippedContext) this.onTextChanged(targetEl);
          continue;
        }
        if (node.nodeType !== 1) continue;
        const el = node as Element;
        if (el.hasAttribute?.(DATA_OMNI.translated)) continue;
        // Re-attached from a node pool (virtual list): stale markers from a
        // PREVIOUS attachment would make isSkippedElement drop it forever.
        this.clearStaleMarks(el);
        if (isSkippedElement(el) || skippedContext) continue;
        const holder = targetEl?.closest(`[${DATA_OMNI.walked}]`);
        const holderId = holder?.getAttribute(DATA_OMNI.walkId);
        if (holder && holderId && this.unitsById.has(holderId)) this.scheduleRetranslate(holder);
        // Streamed prose arrives as inline pieces: collect them, then read their block once.
        else if (isInlineElement(el)) this.scheduleRescan(el);
        else this.scan(el);
      }
      for (const node of Array.from(m.removedNodes)) {
        if (
          targetEl &&
          !skippedContext &&
          (node.nodeType === 3 || (node.nodeType === 1 && !(node as Element).hasAttribute(DATA_OMNI.translated)))
        ) {
          this.onTextChanged(targetEl);
        }
        if (node.nodeType !== 1) continue;
        sawRemovals = true;
        this.collectGlossEvictions(node as Element, evictedIds);
        this.collectOrphans(node as Element, orphanIds);
      }
    }
    // Order matters: reconcile prunes units whose SOURCE left, so the eviction
    // pass below only re-injects for sources that are still alive.
    if (orphanIds.size) this.reconcileRemovals(orphanIds);
    if (evictedIds.size) this.reinjectEvicted(evictedIds);
    // Removals are the only way a tracked unit goes detached — schedule the
    // debounced full sweep for whatever this batch's own orphan pass could not
    // see (a record that never arrived, a shadow root whose host left).
    if (sawRemovals) this.schedulePruneDetached();
  }

  /**
   * Gather unit ids whose translation the HOST deleted (a React keyed commit rewriting
   * children) — the gloss left the document while we did not remove it. Skips
   * moves (re-attached in the same batch → still connected) and our own
   * deliberate removals (the unchanged-drop marks itself in selfRemovedGloss).
   */
  private collectGlossEvictions(removed: Element, ids: Set<string>): void {
    const glosses: Element[] = [];
    if (removed.hasAttribute(DATA_OMNI.translated)) glosses.push(removed);
    removed.querySelectorAll(`[${DATA_OMNI.translated}]`).forEach((g) => glosses.push(g));
    for (const g of glosses) {
      if (g.isConnected || this.selfRemovedGloss.has(g)) continue;
      const id = g.getAttribute(DATA_OMNI.walkId);
      if (id && this.layouts.get(id)?.ownsGloss(g)) ids.add(id);
    }
  }

  /**
   * SPA re-injection protection. A host re-render deleted our translation while its
   * SOURCE stayed alive: without this, the source's surviving walked marker
   * makes every future walk skip it and the paragraph silently loses its
   * translation forever. Re-fill from the cached final HTML (zero network); a
   * unit evicted while still pending re-enters the pipeline instead. Capped
   * per source ELEMENT with decay (see bumpReinject) — capped at MAX_REINJECT rounds
   * to prevent infinite loops against hostile frameworks while tolerating normal re-renders.
   */
  private reinjectEvicted(ids: Set<string>): void {
    const win = this.root.ownerDocument.defaultView;
    withViewportAnchor(() => {
      for (const id of ids) {
        const unit = this.unitsById.get(id);
        if (!unit || !unit.element.isConnected) continue; // source left too — the orphan path owns it
        // The same commit that deleted the gloss may ALSO have changed the
        // source text (React swapping copy in place). Re-filling would flash a
        // translation of text that no longer exists for the retranslate
        // debounce window — let the scheduled retranslate own it instead.
        if (visibleText(unit.element).replace(/\s+/g, ' ').trim() !== unit.text) continue;
        if (this.lastHtmlById.has(id)) {
          this.refillFromCache(id, unit);
        } else if (this.bumpReinject(unit)) {
          // No cached HTML to fall back on — evicted while still
          // streaming/pending, or dropped by the re-injection cache's LRU cap:
          // retire the unit and let the normal pipeline redo it (the request
          // cache absorbs the cost — the resend is byte-identical, so the
          // background Dexie cache serves it with zero network). The
          // element-keyed cap holds across the re-walk's fresh unit id, so a
          // host that keeps eating pending glosses still runs out of rounds.
          this.rewalk(unit.element, id);
        }
      }
    }, win);
  }

  /** One teardown for retranslation, removal, pruning and stop. The id
   * check prevents an old owner from unmarking a newly claimed source. */
  private releaseLayout(unit: TranslationUnit): void {
    this.layouts.get(unit.id)?.remove();
    this.layouts.delete(unit.id);
    if (unit.element.getAttribute(DATA_OMNI.walkId) === unit.id) unmarkSource(unit.element);
  }

  /** Drop every per-unit record (tracking, stream, fill, re-inject bookkeeping). */
  private retireUnit(id: string): void {
    // Release the IntersectionObserver target FIRST — it is the one record the
    // browser holds, not us. A unit retired before it ever intersected (a
    // virtual-list row recycled below the fold) would otherwise stay
    // registered for the session, pinning its detached subtree and paying an
    // intersection recomputation for content that no longer exists.
    const unit = this.unitsById.get(id);
    if (unit) {
      this.unwatch(unit);
      this.releaseLayout(unit);
    }
    this.unitsById.delete(id);
    this.pending.delete(id);
    this.nearby.delete(id);
    this.streamAcc.delete(id);
    this.streamBuf.delete(id);
    this.fillQueue.delete(id);
    this.dropCachedHtml(id);
  }

  private sourceHidden(el: Element): boolean {
    // display:none does not inherit as a computed value. Check the source's
    // ancestors too, including shadow hosts, before rescanning a retired unit.
    for (let cur: Element | null = el; cur; ) {
      if (isHidden(cur) || isVisuallyHidden(cur)) return true;
      if (cur === this.root) break;
      const tree = cur.getRootNode();
      cur = cur.parentElement ?? (tree instanceof ShadowRoot ? tree.host : null);
    }
    return false;
  }

  private shouldRetireUnit(el: Element, unit: TranslationUnit): boolean {
    if (inSkippedAncestry(el, this.root)) {
      // Overflow menus (e.g. GitHub's repository tabs) hide wrapped items with
      // aria-hidden and visibility:hidden, then keep measuring their width.
      // Removing an in-flow gloss makes the tab fit again and restarts translation.
      const win = el.ownerDocument.defaultView;
      if (win?.getComputedStyle(el).visibility !== 'hidden') return true;
      const gloss = el.querySelector(`[${DATA_OMNI.translated}][${DATA_OMNI.walkId}="${unit.id}"]`);
      if (!gloss || win.getComputedStyle(gloss).visibility !== 'hidden') return true;
      // A reveal rechecks the source text. Explicit exclusions (editors,
      // translate=no, etc.) still retire it, even while the tab is hidden.
      return inSkippedAncestry(el, this.root, { ignoreAriaHidden: true });
    }
    return this.sourceHidden(el) || visibleText(el).replace(/\s+/g, ' ').trim() !== unit.text;
  }

  /**
   * Retire a unit, strip its walk marks, and re-enter the element into the
   * pipeline as fresh content — the ONE implementation of "rewalk from
   * scratch" (retranslateUnit and the pending-eviction path both use it, so
   * the mark set can't drift between them).
   */
  private rewalk(el: Element, id: string): void {
    this.retireUnit(id);
    // A stale marker can also arrive on a host clone with no tracked unit.
    if (el.getAttribute(DATA_OMNI.walkId) === id) unmarkSource(el);
    if (!inSkippedAncestry(el, this.root) && !this.sourceHidden(el)) this.scan(el);
  }

  /**
   * A text-level change under `el`. Inside an already-walked unit the existing
   * translation is now STALE — retranslate the unit. Anywhere else (an element that had
   * no text when walked) it's brand-new content — rescan.
   */
  private onTextChanged(el: Element): void {
    const holder = el.closest?.(`[${DATA_OMNI.walked}]`);
    if (holder) this.scheduleRetranslate(holder);
    else this.scheduleRescan(el);
  }

  /**
   * Host clones can carry stale markers. Keep tracked moves.
   * For the rest, drop the marks and any orphaned translation so the subtree walks
   * fresh; the cache absorbs the re-translation.
   */
  private clearStaleMarks(el: Element): void {
    const marked: Element[] = [];
    if (el.hasAttribute?.(DATA_OMNI.walked)) marked.push(el);
    el.querySelectorAll?.(`[${DATA_OMNI.walked}]`).forEach((n) => marked.push(n));
    for (const node of marked) {
      const id = node.getAttribute(DATA_OMNI.walkId);
      // cloneNode copies the id as well as the entire translated subtree.
      if (id && this.unitsById.get(id)?.element === node) continue;
      unmarkSource(node);
    }
    if (marked.length) {
      el.querySelectorAll?.(`[${DATA_OMNI.translated}]`).forEach((gloss) => {
        const id = gloss.getAttribute(DATA_OMNI.walkId);
        if (!id || !this.layouts.get(id)?.ownsGloss(gloss)) gloss.remove();
      });
    }
  }

  /** Debounce store for reveal/text-driven work (attribute storms coalesce). */
  private readonly rescanQueue = new Set<Element>();
  private readonly retranslateQueue = new Set<Element>();
  private readonly visibilityQueue = new Set<Element>();
  private dynamicTimer: ReturnType<typeof setTimeout> | null = null;
  /** Pending detached-unit sweep (schedulePruneDetached) — at most one per window. */
  private pruneTimer: ReturnType<typeof setTimeout> | null = null;

  /** The block whose text `el` is part of: inline content is never a unit apart from its neighbours. */
  private nearestBlock(el: Element): Element {
    let cur = el;
    while (cur !== this.root && cur.parentElement && isInlineElement(cur)) cur = cur.parentElement;
    return cur;
  }

  private scheduleRescan(el: Element): void {
    this.rescanQueue.add(el);
    this.scheduleDynamicFlush();
  }

  private scheduleRetranslate(el: Element): void {
    this.retranslateQueue.add(el);
    this.scheduleDynamicFlush();
  }

  private scheduleDynamicFlush(): void {
    if (this.dynamicTimer) return;
    this.dynamicTimer = setTimeout(() => {
      this.dynamicTimer = null;
      if (!this.active) return;
      const rescan = [
        ...new Set([...this.rescanQueue].filter((el) => el.isConnected).map((el) => this.nearestBlock(el))),
      ];
      // Query only changed subtrees, once per debounce window. Shadow CSS is
      // scoped separately, but host styles (including custom properties) inherit
      // across the boundary, so include adopted roots below the changed host.
      const visibility = [...this.visibilityQueue];
      this.visibilityQueue.clear();
      const visibilitySet = new Set(visibility);
      const scopes = new Set<Element | ShadowRoot>();
      for (const el of visibility) {
        if (!el.isConnected) continue;
        let ancestor = el.parentElement;
        while (ancestor && !visibilitySet.has(ancestor)) ancestor = ancestor.parentElement;
        if (ancestor) continue;
        scopes.add(el);
        for (const shadow of this.shadowRoots) {
          let host: Element | null = shadow.host;
          while (host) {
            if (el.contains(host)) {
              scopes.add(shadow);
              break;
            }
            const root = host.getRootNode();
            host = root instanceof ShadowRoot ? root.host : null;
          }
        }
      }
      for (const scope of scopes) {
        scope.querySelectorAll(`[${DATA_OMNI.walked}]`).forEach((el) => {
          const id = el.getAttribute(DATA_OMNI.walkId);
          if (id && this.unitsById.get(id)?.element === el) this.retranslateQueue.add(el);
        });
      }
      const retranslate = [...this.retranslateQueue];
      this.rescanQueue.clear();
      this.retranslateQueue.clear();
      // Compare source text for the entire batch before changing any markers
      // or glosses. Interleaving computed-style reads with retire/rewalk writes
      // forces repeated style recalculation during bulk framework updates.
      const reposition: UnitLayout[] = [];
      const changed = retranslate.filter((el) => {
        if (!el.isConnected) return false;
        const id = el.getAttribute(DATA_OMNI.walkId);
        if (!id) return false;
        const tracked = this.unitsById.get(id);
        if (!tracked || this.shouldRetireUnit(el, tracked)) return true;
        // The observed box may have been replaced, or lost to display: contents.
        if (this.boxes.has(id)) this.watch(tracked, this.boxFor(el));
        // Revealing or replacing a form leaves the surrounding prose unchanged.
        for (const form of independentForms(el)) this.scan(form);
        const layout = this.layouts.get(id);
        if (layout && el.querySelector(UNIT_BOUNDARY_SELECTOR)) reposition.push(layout);
        return false;
      });
      // A host can insert a form between the prose and its existing gloss.
      // Keep the same translation and leave earlier paragraph anchors alone.
      for (const layout of reposition) {
        const last = layout.segments.at(-1) ?? layout.primary;
        if (last && last.parentElement === layout.unit.element) insertAtUnitEnd(layout.unit.element, last);
      }
      const staleIds = new Set<string>();
      for (const el of changed) {
        if (el.isConnected) this.retranslateUnit(el, staleIds);
      }
      // A framework may update hundreds of paragraphs in one commit. Sweep
      // all their old glosses once, rather than scanning every root per unit.
      // Rewalks are queued, so removal finishes before discovery can resume.
      if (staleIds.size) {
        this.forEachGloss((gloss) => {
          const id = gloss.getAttribute(DATA_OMNI.walkId);
          if (id && staleIds.has(id)) gloss.remove();
        });
      }
      // Keep only the OUTERMOST queued roots: a nested rescan is work the
      // ancestor's walk already does. Pairwise `contains` was O(n²), and this
      // queue fills from a whole-document observer watching `class`/`style`,
      // so a hover- or scroll-driven class storm can drop hundreds of
      // containers into one 150ms window. In document order an element can
      // only be covered by the most recently kept root, so one pass suffices.
      rescan.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      let outermost: Element | null = null;
      for (const el of rescan) {
        if (outermost?.contains(el)) continue;
        outermost = el;
        if (!inSkippedAncestry(el, this.root)) this.scan(el);
      }
    }, 150);
  }

  /**
   * The text under a walked unit changed in place: its translation (if any) describes
   * text that no longer exists. Drop gloss + tracking + marks, then re-walk the
   * element so it re-enters the normal pipeline as fresh content.
   */
  private retranslateUnit(el: Element, staleIds: Set<string>): void {
    const id = el.getAttribute(DATA_OMNI.walkId);
    if (!id) return;
    // Retire pending fills immediately; the caller removes this batch's stale
    // glosses together before the queued scans can run.
    staleIds.add(id);
    this.rewalk(el, id);
  }

  /**
   * Gather the unit ids of sources in a removed subtree that have TRULY left the
   * document, into `ids`. A host MOVE (drag-reorder, virtual-list recycle, keyed
   * reconcile) reports the node in `removedNodes` but re-attaches it in the same
   * batch — by the time this observer callback runs the DOM is in its final
   * state, so an `isConnected` source is one that moved, not one that left. We
   * must NOT reconcile those: their inside gloss moved along with them, and
   * pruning their tracking would orphan the gloss and (since the source keeps its
   * `data-omni-walked` marker) leave it never re-translated. The scan crosses
   * shadow boundaries explicitly (see insideRemovedSubtree) — a querySelectorAll
   * alone would leave units inside an adopted root of a removed host tracked.
   */
  private collectOrphans(removed: Element, ids: Set<string>): void {
    // Our own gloss being removed (isUnchanged / teardown) is not a source removal.
    if (removed.hasAttribute(DATA_OMNI.translated)) return;
    const walked: Element[] = [];
    if (removed.hasAttribute(DATA_OMNI.walked)) walked.push(removed);
    removed.querySelectorAll(`[${DATA_OMNI.walked}]`).forEach((el) => walked.push(el));
    // querySelectorAll stops at a shadow boundary: units living inside an
    // ADOPTED shadow root of a host in this removed subtree would otherwise
    // linger in the tracking maps while their IntersectionObserver targets stay
    // browser-held (pinning the whole detached tree). Scan those roots too.
    if (this.shadowRoots.size) {
      for (const shadow of this.shadowRoots) {
        if (!shadow.host || !this.insideRemovedSubtree(shadow.host, removed)) continue;
        shadow.querySelectorAll(`[${DATA_OMNI.walked}]`).forEach((el) => walked.push(el));
      }
    }
    for (const el of walked) {
      if (el.isConnected) continue; // moved, still live — keep tracking it
      const id = el.getAttribute(DATA_OMNI.walkId);
      if (!id) continue;
      // Sweep untracked leftovers too, but a removed duplicate must never
      // retire the live source whose id it copied.
      const owner = this.unitsById.get(id);
      if (!owner || owner.element === el) ids.add(id);
    }
  }

  /** True when `el` sits inside the removed subtree — through shadow boundaries
   *  too (a host chain is followed up to the light DOM). `contains` alone would
   *  miss a host under a nested adopted root. */
  private insideRemovedSubtree(el: Element, removed: Element): boolean {
    for (let cur: Element | null = el; cur; ) {
      if (cur === removed || removed.contains(cur)) return true;
      const tree = cur.getRootNode();
      cur = cur.parentElement ?? (tree instanceof ShadowRoot ? tree.host : null);
    }
    return false;
  }

  /**
   * Retire by reference, then sweep the live trees for residual copies
   * (e.g. a cloned clipped sibling), matched by attribute (no walkId
   * interpolated into a selector), so a large batch is O(glosses) not
   * O(removed × DOM).
   */
  private reconcileRemovals(ids: Set<string>): void {
    for (const id of ids) this.retireUnit(id);
    this.forEachGloss((gloss) => {
      const id = gloss.getAttribute(DATA_OMNI.walkId);
      if (id && ids.has(id)) gloss.remove();
    });
  }

  /** Visit every injected gloss — the light root AND each adopted shadow root
   *  (querySelectorAll never crosses a shadow boundary). */
  private forEachGloss(cb: (gloss: Element) => void): void {
    this.root.querySelectorAll(`[${DATA_OMNI.translated}]`).forEach(cb);
    this.shadowRoots.forEach((shadow) => shadow.querySelectorAll(`[${DATA_OMNI.translated}]`).forEach(cb));
  }

  /**
   * How much longer a unit's text must stay unchanged before it is worth a
   * request. A first edit waits for nothing. In a run of edits the wait follows
   * their pace (twice the last gap), so a clock never settles while a finished
   * stream does so quickly; the cap doubles per edit, so two quick edits are
   * not mistaken for a clock.
   */
  private settleTime({ element, text }: TranslationUnit): number {
    const last = this.textChanges.get(element);
    const at = Date.now();
    if (last?.text === text) return last.at + last.wait - at;
    if (!last) {
      this.textChanges.set(element, { text, at: -Infinity, run: 0, wait: 0 });
      return 0;
    }
    const gap = at - last.at;
    const run = gap < MAX_SETTLE_MS ? last.run + 1 : 0;
    const wait = run ? Math.min(Math.max(gap * 2, last.wait / 2), 500 * 2 ** run, MAX_SETTLE_MS) : 0;
    this.textChanges.set(element, { text, at, run, wait });
    return wait;
  }

  private enqueue(unit: TranslationUnit): void {
    if (this.dispatching.has(unit.id) || this.pending.has(unit.id)) return;
    // Script skips need neither a request nor further intersection updates.
    if (scriptSaysSkip(unit.text, this.policy)) {
      this.unwatch(unit);
      this.nearby.delete(unit.id);
      return;
    }
    const settling = this.settleTime(unit);
    if (settling > 0) {
      // Changed text is retired with its unit, so a unit still tracked by then holds the latest text.
      setTimeout(() => {
        if (this.unitsById.get(unit.id) === unit && this.nearby.has(unit.id)) this.enqueue(unit);
      }, settling);
      return;
    }
    this.pending.set(unit.id, unit);
    // Gather a whole observer delivery before sorting. Do not reset the timer
    // on each arrival: a busy page must not postpone visible text indefinitely.
    if (!this.flushTimer) this.flushTimer = setTimeout(() => this.flush(), this.flushDelayMs);
  }

  private flush(): void {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    if (!this.active) return;
    const epoch = this.epoch;
    while (this.processingBatches < MAX_PAGE_BATCHES && this.pending.size > 0) {
      const candidates = this.orderByViewport([...this.pending.values()]);
      const batch: TranslationUnit[] = [];
      let chars = 0;
      for (const unit of candidates) {
        if (!unit.element.isConnected || this.unitsById.get(unit.id) !== unit || !this.nearby.has(unit.id)) {
          this.pending.delete(unit.id);
          continue;
        }
        const length = this.payload(unit).text.length;
        if (batch.length && (batch.length >= this.maxBatchItems || chars + length > this.maxBatchChars)) break;
        this.pending.delete(unit.id);
        this.dispatching.add(unit.id);
        batch.push(unit);
        chars += length;
      }
      if (!batch.length) break;
      this.processingBatches++;
      void this.processBatch(batch, epoch).finally(() => {
        // A stopped/restarted session owns a fresh counter and fresh units.
        if (epoch !== this.epoch) return;
        this.processingBatches--;
        for (const unit of batch) {
          this.dispatching.delete(unit.id);
          if (this.unitsById.get(unit.id) === unit && this.nearby.has(unit.id)) this.enqueue(unit);
        }
        this.flush();
      });
    }
  }

  /**
   * Order a batch closest-to-viewport first, measured at FLUSH time — during a
   * scroll burst most of `pending` is content the user rushed past, not what
   * they stopped on. The model emits a batch's segments in prompt order, so
   * this ordering directly decides which translation lands first. One rect read per
   * unit, then a stable sort: units already on screen (distance 0) keep
   * reading order.
   */
  private orderByViewport(batch: TranslationUnit[]): TranslationUnit[] {
    if (batch.length < 2) return batch;
    return batch
      .map((unit) => ({ unit, d: this.viewportDistance(this.boxes.get(unit.id) ?? unit.element) }))
      .sort((a, b) => a.d - b.d)
      .map((e) => e.unit);
  }

  /** Vertical gap between the element and the viewport edge (0 = on screen). */
  private viewportDistance(el: Element): number {
    const win = el.ownerDocument.defaultView;
    if (!win) return 0;
    const r = el.getBoundingClientRect();
    if (r.bottom < 0) return -r.bottom;
    if (r.top > win.innerHeight) return r.top - win.innerHeight;
    return 0;
  }

  /**
   * Layer 2 — async on-device DETECTION skip (covers Latin languages the script
   * check can't), then translate the survivors. The pending spinner is created
   * HERE (after detection), not at enqueue, so a skipped unit never flashes one.
   */
  private async processBatch(batch: TranslationUnit[], epoch: number): Promise<void> {
    const win = this.root.ownerDocument.defaultView as (Window & typeof globalThis) | null;
    // Detect in parallel: the detector is shared/cached, and up to 16 serial
    // awaits added ~20-80ms of pure latency to every batch's first token.
    const skips = await Promise.all(batch.map((unit) => detectSaysSkip(unit.text, this.policy, win)));
    if (!this.active || epoch !== this.epoch) return;
    const survivors = batch.filter((unit, i) => {
      if (this.unitsById.get(unit.id) !== unit || !unit.element.isConnected) return false;
      if (skips[i]) {
        this.unwatch(unit);
        this.nearby.delete(unit.id);
        return false;
      }
      // Detection is asynchronous: the source may have scrolled out, been
      // replaced, or disappeared since this batch reserved a page slot.
      if (!this.nearby.has(unit.id)) return false;
      this.unwatch(unit);
      this.nearby.delete(unit.id);
      return true;
    });
    if (survivors.length === 0) return;
    // One display-mode neutralize around the whole batch: each gloss creation
    // measures its inherited metrics, and under an active translation-only collapse the
    // per-node <html> attribute toggle would force a full-document style
    // recalc per unit (see withDisplayModeNeutralized).
    withDisplayModeNeutralized(this.root.ownerDocument, () => {
      for (const unit of survivors) {
        this.glossFor(unit);
      }
    });
    await this.translateBatch(survivors, epoch);
  }

  private async translateBatch(batch: TranslationUnit[], epoch: number): Promise<void> {
    // A restarted viewport can mix texts originally translated before and
    // after the overview arrived. Keep each text's original context and split
    // by that context so every cache key still describes its actual prompt.
    const groups = new Map<string, TranslationUnit[]>();
    const context = this.viewContext();
    for (const unit of batch) {
      const summary = context?.forText(this.payload(unit).text) ?? '';
      const group = groups.get(summary);
      if (group) group.push(unit);
      else groups.set(summary, [unit]);
    }
    for (const [summary, units] of groups) {
      if (!this.active || epoch !== this.epoch) return;
      await this.translateBatchWithContext(units, epoch, summary);
    }
  }

  private async translateBatchWithContext(batch: TranslationUnit[], epoch: number, summary: string): Promise<void> {
    const win = this.root.ownerDocument.defaultView;
    const filled = new Set<string>(); // unit ids that received a final segDone
    const freshSince = this.opts.freshSince?.();
    const handle = streamBatchTranslate(
      {
        source: this.opts.source,
        target: this.opts.target,
        ...(freshSince !== undefined ? { freshSince } : {}),
        // Host feeds per-site PromptStyle/glossary rules; title anchors the
        // model's domain sense ("Star" on a GitHub page vs a review site).
        // Title enters the system prompt, so cache keys become PAGE-scoped —
        // a deliberate trade: reload/SPA-revisit of the same title still
        // hits, and short UI chrome is exactly what benefits most from the
        // title's disambiguation. Capped to bound token cost.
        context: {
          domain: this.opts.domain || win?.location.hostname || undefined,
          title: this.contextTitle || undefined,
          summary: summary || undefined,
        },
      },
      batch.map((u) => this.payload(u).text),
      {
        // Progressive: append the raw stream to the node (RAF-buffered). Inline
        // {{n}} placeholders briefly show literally; segDone renders for real.
        onSeg: (index, delta) => {
          if (!this.active || epoch !== this.epoch) return;
          const unit = batch[index - 1];
          if (!unit || this.unitsById.get(unit.id) !== unit) return;
          const acc = (this.streamAcc.get(unit.id) ?? '') + delta;
          this.streamAcc.set(unit.id, acc);
          this.streamBuf.set(unit.id, acc);
          this.scheduleStreamFlush(win);
        },
        // Final, trimmed text → the real render (restoreInline + unchanged drop).
        onSegDone: (index, text) => {
          if (!this.active || epoch !== this.epoch) return;
          const unit = batch[index - 1];
          if (!unit || this.unitsById.get(unit.id) !== unit) return;
          filled.add(unit.id);
          this.streamBuf.delete(unit.id);
          this.streamAcc.delete(unit.id);
          // Coalesce fills into one anchored DOM pass per frame: each fill
          // changes height (spinner → text), and anchoring per segDone meant a
          // full read→write→read reflow cycle for every one of up to 16
          // segments arriving back-to-back.
          this.fillQueue.set(unit.id, { unit, text });
          this.scheduleFillFlush(win);
        },
      }
    );
    this.inflight.add(handle);
    let failure = '';
    try {
      await handle.done;
    } catch (e) {
      // The reason the batch died is the ONLY actionable thing the user gets —
      // "no API key" and "rate limited" call for completely different moves,
      // and a fixed "translation failed" hides both.
      failure = e instanceof Error ? e.message : String(e);
    } finally {
      this.inflight.delete(handle);
    }
    if (!this.active || epoch !== this.epoch) return;
    // Whether the batch failed outright (no API key, SW recycled) or "finished"
    // with per-item casualties (one MT fetch failed), a unit that never got its
    // segDone must not keep its spinner forever: mark it and drop its partial
    // stream accumulation. (Cancellation resolves `done` too, but stop() clears
    // `active` first, so the guard above keeps teardown out of here.)
    // A per-item casualty carries no batch-level error: name the outcome
    // rather than inventing a cause.
    const raw = failure || 'translation unavailable';
    const message = this.opts.errorText?.(raw) ?? raw;
    batch.forEach((unit) => {
      this.streamBuf.delete(unit.id);
      this.streamAcc.delete(unit.id);
      if (filled.has(unit.id)) return;
      // A unit retired mid-flight (retranslated/removed) must not get an error
      // gloss conjured onto the live element under its dead walkId.
      if (!this.unitsById.has(unit.id)) return;
      setError(this.glossFor(unit), message);
    });
  }

  /** Coalesce streaming chunk writes into one DOM pass per animation frame. */
  private scheduleStreamFlush(win: (Window & typeof globalThis) | null): void {
    if (this.rafQueued) return;
    this.rafQueued = true;
    const run = () => {
      this.rafQueued = false;
      if (!this.active) return;
      this.streamBuf.forEach((raw, unitId) => {
        const unit = this.unitsById.get(unitId);
        if (unit) this.streamWrite(unit, raw);
      });
      this.streamBuf.clear();
    };
    if (win?.requestAnimationFrame) win.requestAnimationFrame(run);
    else run();
  }

  /** One anchored DOM pass per frame for all final fills that arrived in it. */
  private scheduleFillFlush(win: Window | null | undefined): void {
    if (this.fillRafQueued) return;
    this.fillRafQueued = true;
    const run = () => {
      this.fillRafQueued = false;
      if (!this.active) return;
      // Drop fills whose unit was RETIRED while queued (retranslate/removal):
      // filling would resurrect a gloss under the old walkId next to the new
      // unit's own — a duplicate nothing tracks.
      const fills = [...this.fillQueue.values()].filter((f) => this.unitsById.has(f.unit.id));
      this.fillQueue.clear();
      if (fills.length === 0) return;
      // Height changes as spinners become text — one anchor around the whole
      // pass keeps the page from jumping without a reflow per segment.
      withViewportAnchor(() => {
        for (const f of fills) this.fill(f.unit, f.text);
      }, win);
    };
    if (win?.requestAnimationFrame) win.requestAnimationFrame(run);
    else run();
  }

  /** All rendering paths share the same owner, including pending and error states. */
  private glossFor(unit: TranslationUnit): HTMLElement {
    let layout = this.layouts.get(unit.id);
    if (!layout) {
      layout = new UnitLayout(unit, this.chooseMode(unit));
      this.layouts.set(unit.id, layout);
    }
    const node = ensureGlossNode(
      unit,
      layout.mode,
      this.opts.target,
      this.opts.bilingualStyle,
      this.opts.translationFont
    );
    if (layout.primary !== node) {
      layout.primary?.remove();
      layout.primary = node;
    }
    return node;
  }

  /** Replace the spinner with the in-progress raw text (no restore yet). */
  private streamWrite(unit: TranslationUnit, raw: string): void {
    const node = this.glossFor(unit);
    node.setAttribute(DATA_OMNI.state, 'streaming');
    // Mid-stream text still carries the protocol's salted ~n tokens — the
    // background decodes only at segDone — so sweep them at this display seam
    // or a multi-paragraph unit flashes `[[a1b2c3~n]]` literals while streaming.
    node.textContent = sweepNewlineTokensForDisplay(raw);
  }

  private fill(unit: TranslationUnit, translated: string): void {
    // One payload per fill — the unchanged-check's text and the restore's tags
    // must come from the same mode (they can't disagree if they share the object).
    const p = this.payload(unit);
    const node = this.glossFor(unit);
    // The engine returns the input UNCHANGED when the text is already in the
    // target language (auto-detected zh → zh) or is untranslatable (a bare proper
    // noun / code), and EMPTY when it has nothing to offer (the batch fallback's
    // documented give-up is an empty segDone). Neither is an ERROR — showing a
    // marker (or a duplicate) just vandalizes a readable page; drop the gloss.
    if (isUnchanged(translated, p.text, unit.text)) {
      // OUR removal, not a host eviction — mark it so the SPA re-injection
      // pass doesn't resurrect (and endlessly re-translate) an unchanged unit.
      this.selfRemovedGloss.add(node);
      this.dropCachedHtml(unit.id);
      this.layouts.get(unit.id)?.remove();
      // Stamp lifetime == gloss lifetime: a clipped source whose gloss was
      // just dropped must not stay armed for the translation-only collapse (the CSS is
      // also :has-gated on the sibling gloss — this keeps the DOM honest).
      unit.element.removeAttribute(DATA_OMNI.clipped);
      return;
    }
    // restoreInline always returns safe HTML (text escaped, only page tags raw);
    // on placeholder mismatch it returns escaped plain text.
    const { html } = restoreInline(translated, p.tags);
    this.cacheHtml(unit.id, html); // the re-injection source (see reinjectEvicted), LRU-capped
    this.placeTranslatedHtml(unit, node, html);
  }

  /**
   * Final placement of a unit's rendered translation — the one seam paragraph interleaving hooks
   * into, shared by the live fill and the SPA re-injection heal so the two
   * can never disagree on layout. Default: the whole HTML into the single
   * gloss node. With `paragraphInterleave` on, a multi-paragraph unit (source
   * paragraphs separated by <br> groups) gets each translated paragraph
   * placed right AFTER its source paragraph — gloss #i inserted before break
   * group #i, the last one staying at the unit's end. Interleave applies only
   * when it can be exact:
   *   - block mode, gloss INSIDE the source (a clipped source's afterend
   *     sibling has no breaks to interleave with);
   *   - translated paragraph count === source paragraph count (an engine that
   *     ate a <br> placeholder falls back to the whole-block layout).
   * Empty paragraphs keep their slot but render no gloss.
   */
  private placeTranslatedHtml(unit: TranslationUnit, node: HTMLElement, html: string): void {
    const layout = this.layouts.get(unit.id)!;
    for (const seg of layout.segments) this.selfRemovedGloss.add(seg);
    layout.reset();
    this.placeLayout(layout, node, html);
    layout.segments = segGlosses(unit);
    // Fingerprint the finished layout on the primary: 1 primary + N segments
    // actually placed (empty paragraphs render none — the LIVE count is the
    // truth, not the theoretical split). refillFromCache compares this against
    // the live count so a full rescan passing an INTACT interleave never
    // re-places it (F3: those self-driven re-places burned the reinject quota
    // meant for hostile hosts, then rejected REAL evictions for the window).
    node.setAttribute(DATA_OMNI.parts, String(1 + layout.segments.length));
  }

  private placeLayout(layout: UnitLayout, node: HTMLElement, html: string): void {
    const { unit } = layout;
    const structural =
      this.opts.paragraphInterleave &&
      layout.mode === 'block' &&
      !unit.element.hasAttribute(DATA_OMNI.clipped) &&
      node.parentElement !== unit.element.parentElement; // inside the source, not the sibling fallback
    const groups = structural ? sourceBreakGroups(unit.element) : [];
    const runs = structural ? sourceNewlineRuns(unit.element) : [];
    // Mixed br+newline shapes interleave as NEITHER kind: a br-level
    // interleave would leave newline paragraphs buried inside one segment —
    // half-exact layouts are harder to reason about than a clean fallback.
    if (groups.length > 0 && runs.length === 0) return this.placeBr(unit, node, html, groups);
    if (runs.length > 0 && groups.length === 0) return this.placeNl(layout, node, html, runs);
    setTranslatedHtml(node, html);
  }

  /** <br>-paragraph interleave: split the translated HTML string at its own
   *  <br> runs and land part #i before source break group #i. */
  private placeBr(unit: TranslationUnit, node: HTMLElement, html: string, groups: HTMLElement[][]): void {
    const parts = splitHtmlByBreaks(html);
    // First-paragraph guard measured on TEXT (a markup-only part like
    // "<i></i>" is still an empty stray gloss) — same yardstick as the nl
    // branch's Range.toString().
    const probe = unit.element.ownerDocument.createElement('div');
    probe.innerHTML = parts[0] ?? '';
    if (parts.length === groups.length + 1 && (probe.textContent ?? '').trim()) {
      this.interleaveParts(
        node,
        parts,
        groups.map((g) => g[0])
      );
      return;
    }
    setTranslatedHtml(node, html); // count mismatch / empty first — whole block wins
  }

  /** Newline-paragraph interleave (X/Threads: inline spans / bare text with
   *  literal \n in a pre-wrap container). The translation is split at the DOM
   *  level: render the WHOLE html into the primary gloss first, then carve it
   *  at its own newline runs with Range.extractContents — the browser
   *  balances tags cut mid-element, so a paragraph break nested inside
   *  reproduced inline markup can never mis-slice it (the string-split hazard
   *  that once limited this to direct text children). */
  private placeNl(layout: UnitLayout, node: HTMLElement, html: string, runs: NewlineRun[]): void {
    const { unit } = layout;
    setTranslatedHtml(node, html);
    const glossRuns = glossNewlineRuns(node);
    if (glossRuns.length !== runs.length) return; // counts mismatch — whole html already in the primary
    // A LEADING separator would carve everything out and leave the primary
    // as an empty done-stamped shell (a stray margin band) — same guard as
    // the br path's parts[0].trim(), expressed on the DOM.
    const lead = node.ownerDocument.createRange();
    lead.setStart(node, 0);
    lead.setEnd(glossRuns[0].node, glossRuns[0].start);
    if (!lead.toString().trim()) return;
    const anchors = layout.split(runs);
    // Carve the translation right-to-left: each pass extracts the LAST
    // remaining paragraph into a segment gloss and drops its separator
    // (the source keeps its own newlines; the gloss must not re-render them).
    const doc = node.ownerDocument;
    for (let i = glossRuns.length - 1; i >= 0; i--) {
      const run = glossRuns[i];
      const tailRange = doc.createRange();
      tailRange.setStart(run.node, run.end);
      if (node.lastChild) tailRange.setEndAfter(node.lastChild);
      const frag = tailRange.extractContents();
      const sepRange = doc.createRange();
      sepRange.setStart(run.node, run.start);
      sepRange.setEnd(run.node, Math.min(run.end, run.node.length));
      sepRange.deleteContents();
      if ((frag.textContent ?? '').trim()) {
        const seg = node.cloneNode(false) as HTMLElement;
        seg.setAttribute(DATA_OMNI.seg, String(i + 1));
        seg.appendChild(frag);
        // Paragraph i+1's translation sits right after its SOURCE paragraph: before
        // the NEXT separator's tail, or (for the last paragraph) at the
        // unit's end — the primary gloss still parks there but moves to its
        // own slot right after this loop.
        const nextAnchor = anchors[i + 1];
        if (nextAnchor) nextAnchor.parentNode?.insertBefore(seg, nextAnchor);
        else insertAtUnitEnd(unit.element, seg);
      }
    }
    // The primary keeps paragraph 1; move it before the first separator.
    anchors[0].parentNode?.insertBefore(node, anchors[0]);
  }

  /** Shared interleave placement: parts[i] lands before anchors[i]; the last
   *  part stays at the unit end. parts.length === anchors.length + 1. */
  private interleaveParts(node: HTMLElement, parts: string[], anchors: Node[]): void {
    // Paragraph 1 lives in the EXISTING node (keeps findGloss/idempotency
    // anchored); move it before the first separator.
    setTranslatedHtml(node, parts[0]);
    anchors[0].parentNode?.insertBefore(node, anchors[0]);
    for (let i = 1; i < parts.length; i++) {
      if (!parts[i].trim()) continue; // empty paragraph — no gloss, slot kept
      // Clone the primary gloss shell: every attribute (walkId, lang, style
      // preset, dir, the stamped font-size vars for the translation-only restore) rides
      // along for free; only the segment marker is added.
      const seg = node.cloneNode(false) as HTMLElement;
      seg.setAttribute(DATA_OMNI.seg, String(i));
      setTranslatedHtml(seg, parts[i]);
      const anchor = anchors[i];
      if (anchor) anchor.parentNode?.insertBefore(seg, anchor);
      else if (node.parentElement) insertAtUnitEnd(node.parentElement, seg);
    }
  }
}

/** True when there's no useful translation to show: the engine returned nothing, or gave
 *  back the source unchanged (already target language / untranslatable). Compared
 *  whitespace-normalized so trivial reflow doesn't count.
 *
 *  We compare against the serialized form (placeholders intact — engine kept
 *  them). The plain-visible comparison is gated on the unit actually HAVING had
 *  inline tags (serialized ≠ visible): only then can the engine return the source
 *  unchanged-but-placeholder-stripped. For a plain-text unit the two are equal,
 *  and widening to visible would wrongly drop legit verbatim results (a heading
 *  that is just "iPhone 15", "HTTP/2") whose correct translation equals the
 *  source. */
function isUnchanged(translated: string, serialized: string, visible: string): boolean {
  const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
  const t = norm(translated);
  if (t === '') return true;
  const s = norm(serialized);
  if (t === s) return true;
  const v = norm(visible);
  return v !== s && t === v; // visible-branch only when placeholders were present
}

/**
 * The rendered text of `root` for the page overview, without what the user is
 * writing: an editable region (or a designMode document) is a draft, never
 * page content, and must not reach the summary request.
 */
function sampleText(root: HTMLElement, limit: number): string {
  const optOut = '[translate="no" i], .notranslate';
  if (root.ownerDocument.designMode === 'on' || root.isContentEditable || root.closest(optOut)) return '';
  let text = '';
  const excluded = `${EDITOR_SELECTOR}, ${optOut}, textarea, script, style, noscript, template, [${DATA_OMNI.translated}]`;
  const visit = (el: Element) => {
    if (el.matches(excluded) || isHidden(el) || isVisuallyHidden(el)) return;
    if (el.tagName === 'DETAILS' && !el.hasAttribute('open')) {
      const summary = el.querySelector(':scope > summary');
      if (summary) visit(summary);
      return;
    }
    for (const child of el.childNodes) {
      if (text.length >= limit) return;
      if (child.nodeType === Node.ELEMENT_NODE) visit(child as Element);
      else if (child.nodeType === Node.TEXT_NODE) {
        const part = child.textContent?.replace(/\s+/g, ' ').trim();
        if (part) text += (text ? ' ' : '') + part;
      }
    }
  };
  visit(root);
  return text.slice(0, limit);
}
