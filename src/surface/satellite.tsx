/**
 * @module surface/satellite
 *
 * Component-level shadow UI, designed for "many instances, near-zero cost":
 *
 * - No provider stack and no React root per instance — the host surface's
 *   single React tree projects content into each satellite via createPortal,
 *   so theme/managers/modals context is available for free.
 * - No stylesheet copies — the host surface's static CSS (Mantine layer CSS,
 *   prefixed Tailwind) is ONE constructable CSSStyleSheet, adopted by the host
 *   surface and every satellite shadow root alike; only the small in-tree
 *   theme-variables style is parsed separately (and re-parsed on change).
 * - Lifecycle management — host pages can mutate anchors at any time during
 *   SPA re-renders. A single MutationObserver cleans up orphaned satellites
 *   (when the anchor is removed) and re-attaches displaced ones (when the anchor
 *   moves or a node is inserted), ensuring the satellite consistently tracks its anchor.
 *
 * Discipline: satellites are for plugin-owned UI ("chrome"). Page-content
 * rewriting (e.g. inserted translated paragraphs) must NOT use satellites —
 * that is the vanilla page-DOM track (see README recipes).
 *
 * Known constraints (kernel scope):
 * - The registry is a per-JS-context singleton: satellites bind to ONE host
 *   surface per content-script context. Running multiple host surfaces in
 *   the same frame is unsupported for satellites (per-surface registries
 *   are a planned extension if ever needed).
 * - Lifecycle management requires one subtree-wide MutationObserver while any
 *   satellite is active (using a microtask-coalesced sweep per mutation batch).
 *   On mutation-heavy SPA hosts with many satellites, it's better to explicitly
 *   call destroy() when you know the component's lifetime has ended.
 */

import { Component, useEffect, useLayoutEffect, useSyncExternalStore, type ReactNode } from 'react';
import { useDirection, useMantineContext, useMantineTheme } from '@mantine/core';
import { createPortal } from 'react-dom';
import { SATELLITE_TAG, SURFACE_ROOT_CLASS } from '@/constants';
import { useSurface } from './context';
import { bridgeFocus } from './focus-bridge';
import { resolveIsolatedEvents } from './isolate-events';
import { useSurfaceColorScheme } from './use-color-scheme';

export interface SatelliteHandle {
  id: string;
  hostElement: HTMLElement;
  /**
   * Imperative content update. Prefer DECLARATIVE updates — re-render the host
   * React tree so the portal reconciles — for normal React state; reach for
   * `update()` only from imperative (non-React) call sites that hold the handle.
   */
  update: (node: ReactNode) => void;
  destroy: () => void;
}

export interface CreateSatelliteOptions {
  /** insertAdjacentElement position relative to the anchor. Default 'afterend'. */
  position?: InsertPosition;
  /**
   * Stop the listed events from propagating out of the satellite into the host
   * page (mirrors the host surface's WXT `isolateEvents`). `true` (default) →
   * `DEFAULT_ISOLATED_EVENTS` (keyboard); an array → those event types; `false`
   * → no isolation.
   *
   * Listeners attach in the BUBBLE phase, so host-page CAPTURE-phase listeners
   * on ancestors still see the event — same limitation as WXT/@webext-core.
   * Pointer events are NOT isolated by default (satellites are inline, and most
   * host hotkey clashes are keyboard); pass an explicit array to add them.
   */
  isolateEvents?: boolean | readonly string[];
}

interface SatelliteRecord {
  id: string;
  /** The element the satellite was anchored to. Tracked for two reasons:
   *  (1) liveness — when the host removes JUST the anchor (SPA reconciliation
   *  replacing a node), the satellite would otherwise stay connected and orphan;
   *  (2) adjacency — when the host MOVES the anchor (re-parents it elsewhere),
   *  the satellite is re-inserted next to it so it keeps tracking its anchor. */
  anchor: Element;
  /** insertAdjacentElement position used at creation — re-applied on adjacency
   *  repair so non-default positions keep their semantics. */
  position: InsertPosition;
  hostElement: HTMLElement;
  rootElement: HTMLElement;
  node: ReactNode;
}

function adjacentElement(anchor: Element, position: InsertPosition): Element | null {
  switch (position) {
    case 'beforebegin':
      return anchor.previousElementSibling;
    case 'afterbegin':
      return anchor.firstElementChild;
    case 'beforeend':
      return anchor.lastElementChild;
    case 'afterend':
      return anchor.nextElementSibling;
  }
}

let nextSatelliteId = 0;

/** Re-attachments allowed per satellite and window; see `ensureObserver`. */
const MAX_REPAIRS = 10;
const REPAIR_WINDOW_MS = 1000;

interface SatelliteAppearance {
  colorScheme: 'light' | 'dark';
  dir: 'ltr' | 'rtl';
  respectReducedMotion: boolean;
}

class SatelliteRegistry {
  private records = new Map<string, SatelliteRecord>();
  private snapshot: SatelliteRecord[] = [];
  private listeners = new Set<() => void>();
  // null selects style clones until the last satellite is destroyed.
  private sheets: CSSStyleSheet[] | null = [];
  private adoptedSheets: CSSStyleSheet[] = [];
  private cssTexts: string[] = [];
  /**
   * Sheets parsed from the style source's <style> elements, by text, for reuse
   * across refreshes. A list per text: identical <style>s each keep their own
   * sheet so repeats stay in the cascade at their own position.
   */
  private parsed = new Map<string, CSSStyleSheet[]>();
  private styleSource: ShadowRoot | null = null;
  private observer: MutationObserver | null = null;
  private checkScheduled = false;
  private repairs = new Map<string, number>();
  private repairTimer: ReturnType<typeof setTimeout> | undefined;
  private appearance: SatelliteAppearance | null = null;

  setAppearance(appearance: SatelliteAppearance) {
    this.appearance = appearance;
    this.records.forEach(({ rootElement }) => this.applyAppearance(rootElement));
  }

  private applyAppearance(rootElement: HTMLElement) {
    if (!this.appearance) return;
    const { colorScheme, dir, respectReducedMotion } = this.appearance;
    rootElement.setAttribute('data-mantine-color-scheme', colorScheme);
    rootElement.setAttribute('dir', dir);
    if (respectReducedMotion) rootElement.setAttribute('data-respect-reduced-motion', 'true');
    else rootElement.removeAttribute('data-respect-reduced-motion');
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): SatelliteRecord[] => this.snapshot;

  private commit() {
    this.snapshot = [...this.records.values()];
    [...this.listeners].forEach((listener) => listener());
  }

  /**
   * Rebuild the satellites' sheets in the host surface's cascade order: every
   * <style> in the host shadow root (WXT's `:host` reset, the Mantine
   * theme-variables <style> rendered in-tree, plus the static CSS itself where
   * the host fell back to a <style>), then the sheets the host adopted (its
   * static CSS, shared as the same CSSStyleSheet objects). Re-run on theme changes (the variables
   * style content is rewritten in place); <style> sheets are cached by text,
   * so a refresh only parses styles whose content changed.
   *
   * Note on side effects: the static CSS includes the global.css
   * `--text-*`/`--radius-*` Tailwind rem-compensation (`* var(--mantine-scale)`).
   * This allows satellites to inherit the host surface's rem scale automatically,
   * matching the shared-variable dependency that the host surface uses.
   */
  refreshSheets(source: ShadowRoot) {
    if (source !== this.styleSource) {
      this.styleSource = source;
      this.parsed.clear();
    }

    if (this.records.size === 0) return;

    this.cssTexts = [...source.querySelectorAll('style')].flatMap((styleEl) => styleEl.textContent || []);
    // Read once per refresh. Fallback must not repeat a failing CSSOM access.
    try {
      this.adoptedSheets = [...source.adoptedStyleSheets];
    } catch (error) {
      this.adoptedSheets = [];
      if (this.sheets) this.disableConstructableSheets(error);
    }
    if (this.sheets) {
      try {
        const previous = this.parsed;
        this.parsed = new Map();
        // Built in the host's <style> order (the cache only supplies objects).
        const inTree = this.cssTexts.map((text) => {
          const parsedSoFar = this.parsed.get(text) ?? [];
          let sheet = previous.get(text)?.[parsedSoFar.length];
          if (!sheet) {
            sheet = new CSSStyleSheet();
            sheet.replaceSync(text);
          }
          this.parsed.set(text, [...parsedSoFar, sheet]);
          return sheet;
        });
        this.sheets = [...inTree, ...this.adoptedSheets];
      } catch (error) {
        this.disableConstructableSheets(error);
      }
    }
    this.applySheets();
  }

  private disableConstructableSheets(error: unknown) {
    console.warn('[surface/satellite] constructable sheets unavailable, falling back', error);
    this.sheets = null;
    this.parsed.clear();
  }

  private applySheets(added?: SatelliteRecord) {
    if (this.sheets) {
      try {
        for (const record of added ? [added] : this.records.values()) {
          record.hostElement.shadowRoot!.adoptedStyleSheets = this.sheets;
        }
        return;
      } catch (error) {
        this.disableConstructableSheets(error);
      }
    } else if (added) {
      this.cloneStyles(added.rootElement);
      return;
    }

    // The host may have adopted its static sheet even if a satellite failed.
    // Serialize only on fallback, after in-tree styles in the host's cascade.
    for (const sheet of this.adoptedSheets) {
      try {
        this.cssTexts.push(Array.from(sheet.cssRules, (rule) => rule.cssText).join('\n'));
      } catch (error) {
        console.warn('[surface/satellite] skipping unreadable stylesheet', error);
      }
    }
    // A failure halfway through adoption also invalidates earlier roots.
    for (const record of this.records.values()) this.cloneStyles(record.rootElement);
  }

  private cloneStyles(rootElement: HTMLElement) {
    const shadowRoot = rootElement.getRootNode() as ShadowRoot;
    // A rejected setter can still leave a mutable list. Older lists can be frozen.
    try {
      shadowRoot.adoptedStyleSheets?.splice(0);
    } catch {
      try {
        shadowRoot.adoptedStyleSheets = [];
      } catch (error) {
        console.warn('[surface/satellite] could not clear adopted stylesheets', error);
      }
    }
    shadowRoot.querySelectorAll('style[data-satellite-style]').forEach((el) => el.remove());
    for (const css of this.cssTexts) {
      const style = document.createElement('style');
      style.dataset.satelliteStyle = '';
      style.textContent = css;
      rootElement.before(style);
    }
  }

  private stopTracking() {
    this.observer?.disconnect();
    this.observer = null;
    clearTimeout(this.repairTimer);
    this.repairTimer = undefined;
    this.repairs.clear();
    this.sheets = [];
    this.adoptedSheets = [];
    this.parsed.clear();
    this.cssTexts = [];
  }

  create(anchor: Element, node: ReactNode, options?: CreateSatelliteOptions): SatelliteHandle {
    const id = `sat-${nextSatelliteId++}`;
    const position = options?.position ?? 'afterend';
    const hostElement = document.createElement(SATELLITE_TAG);
    const shadowRoot = hostElement.attachShadow({ mode: 'open' });
    // Event isolation, matching the host surface (which gets it from WXT's
    // createShadowRootUi isolateEvents). Satellites use raw attachShadow, so
    // without this, keystrokes inside a satellite (inline-edit inputs, etc.)
    // bubble out and trigger HOST-page keyboard shortcuts (YouTube/Gmail/…).
    // Attaching on the shadowRoot catches everything in the subtree before it
    // crosses the boundary; listeners are GC'd with the host element on destroy.
    const isolated = resolveIsolatedEvents(options?.isolateEvents);
    for (const type of isolated) {
      shadowRoot.addEventListener(type, (event) => event.stopPropagation());
    }
    // Mantine handles focus on `document`; see surface/focus-bridge.
    bridgeFocus(shadowRoot, { relayTab: isolated.includes('keydown') });
    const rootElement = document.createElement('div');
    rootElement.classList.add(SURFACE_ROOT_CLASS);
    this.applyAppearance(rootElement);
    shadowRoot.append(rootElement);
    if (!anchor.insertAdjacentElement(position, hostElement)) {
      throw new Error(`[surface/satellite] could not insert satellite at ${position}`);
    }
    const record = { id, anchor, position, hostElement, rootElement, node };
    this.records.set(id, record);
    try {
      if (this.styleSource) {
        if (this.records.size === 1) this.refreshSheets(this.styleSource);
        else this.applySheets(record);
      }
      this.ensureObserver();
    } catch (error) {
      this.removeRecord(record);
      throw error;
    }
    this.commit();

    return {
      id,
      hostElement,
      update: (nextNode) => this.update(id, nextNode),
      destroy: () => this.destroy(id),
    };
  }

  private update(id: string, node: ReactNode) {
    const record = this.records.get(id);
    if (!record) return;
    this.records.set(id, { ...record, node });
    this.commit();
  }

  /**
   * Host surface teardown: remove every satellite and forget the style source,
   * so nothing outlives `ui.remove()` / context invalidation and a later
   * surface re-captures its own styles. Ignored for a surface the registry is
   * not bound to.
   */
  release(surfaceShadowRoot: ShadowRoot) {
    if (this.styleSource !== null && this.styleSource !== surfaceShadowRoot) return;
    const hadRecords = this.records.size > 0;
    for (const record of this.records.values()) record.hostElement.remove();
    this.records.clear();
    this.stopTracking();
    this.styleSource = null;
    this.appearance = null;
    if (hadRecords) this.commit();
  }

  private removeRecord({ id, hostElement }: SatelliteRecord) {
    this.records.delete(id);
    hostElement.remove();
    if (this.records.size === 0) this.stopTracking();
  }

  destroy(id: string) {
    const record = this.records.get(id);
    if (!record) return;
    this.removeRecord(record);
    this.commit();
  }

  /**
   * Lifecycle management: a single subtree observer schedules one sweep per
   * mutation batch to handle two things for each satellite:
   *
   * - DESTROY when its host element OR its anchor leaves the document — the
   *   anchor check catches SPA reconciliation that removes just the anchored
   *   node, which would otherwise leave the satellite connected and orphaned.
   * - RE-ATTACH when the anchor is still connected but the satellite is no
   *   longer adjacent to it — the host moved the anchor (re-parented it) or
   *   inserted a node between them. Re-inserting at the original `position`
   *   keeps the satellite tracking its anchor (DOM-adjacency follow; satellites
   *   are in-flow, so this is also visual follow). Moving an already-connected
   *   host element does not tear down its shadow root or React portal.
   *
   * Re-attaching mutates the DOM, which re-triggers the observer; the next
   * sweep finds adjacency restored and is a no-op. Other code may insist on the
   * same spot, though (e.g. another extension built like this one). Observer
   * callbacks are microtasks, so answering each other without a limit would
   * hang the page: every satellite gets MAX_REPAIRS per REPAIR_WINDOW_MS, and a
   * sweep at the end of the window catches up on what was skipped.
   */
  private ensureObserver() {
    if (this.observer) return;
    this.observer = new MutationObserver(() => {
      if (this.checkScheduled) return;
      this.checkScheduled = true;
      queueMicrotask(() => {
        this.checkScheduled = false;
        this.sweep();
      });
    });
    // Replacing <html> mutates its parent, outside the old element’s subtree.
    this.observer.observe(document, { childList: true, subtree: true });
  }

  /** Counts a repair against the satellite's budget; false when it is used up. */
  private spendRepair(id: string): boolean {
    const count = this.repairs.get(id) ?? 0;
    if (count >= MAX_REPAIRS) return false;
    this.repairs.set(id, count + 1);
    this.repairTimer ??= setTimeout(() => {
      this.repairTimer = undefined;
      this.repairs.clear();
      this.sweep();
    }, REPAIR_WINDOW_MS);
    return true;
  }

  private sweep() {
    // Snapshot first: destroy() mutates `records` (and may disconnect the
    // observer + commit) — collecting the dead ids up front keeps this loop
    // independent of iteration-during-mutation and commit side effects.
    const dead: string[] = [];
    // insertAdjacentElement puts the newest satellite closest to its anchor
    // at all four positions. Walk outward in that same order on every repair.
    const nearest = new Map<Element, Map<InsertPosition, Element>>();
    for (const record of [...this.records.values()].reverse()) {
      const { anchor, position, hostElement, id } = record;
      if (!hostElement.isConnected || !anchor.isConnected) {
        dead.push(id);
        continue;
      }
      let byPosition = nearest.get(anchor);
      if (!byPosition) {
        byPosition = new Map();
        nearest.set(anchor, byPosition);
      }
      const previous = byPosition.get(position);
      const target = previous ?? anchor;
      const side = previous
        ? position === 'afterbegin' || position === 'afterend'
          ? 'afterend'
          : 'beforebegin'
        : position;
      if (adjacentElement(target, side) !== hostElement) {
        if (!this.spendRepair(id)) continue;
        try {
          if (!target.insertAdjacentElement(side, hostElement)) {
            dead.push(id);
            continue;
          }
        } catch {
          dead.push(id);
          continue;
        }
      }
      byPosition.set(position, hostElement);
    }
    for (const id of dead) this.destroy(id);
  }
}

// Per-JS-context singleton. Internal — the public API is createSatellite() +
// SatelliteOutlet(); the raw registry is not exported to keep its mutating
// methods (destroy/refreshSheets/…) out of reach of consumers.
const satellites = new SatelliteRegistry();

/** Imperative API usable from anywhere in the content script. */
export function createSatellite(anchor: Element, node: ReactNode, options?: CreateSatelliteOptions): SatelliteHandle {
  return satellites.create(anchor, node, options);
}

/**
 * Called by the host surface's teardown (surface/shadow). Not driven by React
 * unmount: StrictMode's simulated unmount would destroy live satellites in dev.
 * @internal
 */
export function releaseSatellites(surfaceShadowRoot: ShadowRoot): void {
  satellites.release(surfaceShadowRoot);
}

/**
 * Satellites share the host surface's React tree, where an uncaught render
 * error unmounts everything. Contain it to the satellite that threw (React
 * still logs it); new content from `update()` gets a fresh attempt.
 */
class SatelliteBoundary extends Component<{ record: SatelliteRecord }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidUpdate(previous: { record: SatelliteRecord }, { failed }: { failed: boolean }) {
    if (failed && previous.record.node !== this.props.record.node) this.setState({ failed: false });
  }

  override render() {
    const { node, rootElement } = this.props.record;
    return this.state.failed ? null : createPortal(node, rootElement);
  }
}

/**
 * Renders every satellite as a portal of the host surface's React tree and
 * keeps satellite roots in sync with the theme (color-scheme attribute +
 * shared variable sheets). Mounted once by the app shell (bootstrap).
 */
export function SatelliteOutlet() {
  const env = useSurface();
  const records = useSyncExternalStore(satellites.subscribe, satellites.getSnapshot);
  const computedColorScheme = useSurfaceColorScheme(useMantineContext().colorScheme);
  const theme = useMantineTheme();
  const { dir } = useDirection();

  // Theme object identity changes on primary-color/theme updates, and the
  // in-tree Mantine variables <style> may also be rewritten on color-scheme
  // flips — re-capture the shared sheets on either signal.
  useLayoutEffect(() => {
    if (env.kind === 'shadow' && env.shadowRoot) satellites.refreshSheets(env.shadowRoot);
  }, [env.kind, env.shadowRoot, theme, computedColorScheme]);

  useLayoutEffect(() => {
    // Mantine 9 adds this attribute when enabled but leaves it on the surface
    // when disabled. Clear it in the same commit as the satellite attributes.
    if (!theme.respectReducedMotion) env.rootElement.removeAttribute('data-respect-reduced-motion');
    satellites.setAppearance({
      colorScheme: computedColorScheme,
      dir,
      respectReducedMotion: theme.respectReducedMotion,
    });
  }, [env.rootElement, computedColorScheme, dir, theme.respectReducedMotion]);

  const hasRecords = records.length > 0;
  useEffect(() => {
    if (env.kind !== 'shadow' && hasRecords) {
      console.warn('[surface/satellite] satellites require a shadow host surface for shared styles');
    }
  }, [env.kind, hasRecords]);

  return (
    <>
      {records.map((record) => (
        <SatelliteBoundary key={record.id} record={record} />
      ))}
    </>
  );
}
