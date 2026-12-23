/**
 * @module core/messaging
 *
 * Typed runtime messaging (@webext-core/messaging). Add one entry to
 * ProtocolMap per message; both ends get full type safety — no string
 * actions, no hand-rolled listeners.
 *
 * For main-world ⇆ content-script bridging, see the README recipe
 * (@webext-core/messaging/page — same protocol style, different transport).
 */

import { defineExtensionMessaging } from '@webext-core/messaging';
import type { ListModelsInput } from '@/core/rpc/provider-models';
import type { SubtitleDiagnostic } from '@/core/subtitles/diagnostics';
import type {
  CacheClearScope,
  CacheConfig,
  CacheStats,
  Config,
  LangCode,
  ProviderConfig,
  TranslateRequest,
  TranslateResult,
} from '@/data/models';
import type { ProviderUnusableReason } from '@/services/config/video-subtitles';
import type { ProviderValidation } from '@/services/translation/contract';

/** The top document's page translation, as sub-frames follow it. */
export interface PageTranslationState {
  enabled: boolean;
  /** The page's re-translate cutoff (epoch ms), once one was set. */
  freshSince?: number;
}

interface ProtocolMap {
  /** Sender-scoped input translation; the background supplies the admission owner. */
  translate(request: TranslateRequest): TranslateResult;
  /** One compact overview of the sender's page; '' when unavailable or its site is off. */
  summarizePage(request: { text: string; target: LangCode; freshSince?: number }): string;
  /** Trusted extension settings only: one tiny completion against the given engine. */
  validateProvider(provider: ProviderConfig): ProviderValidation;
  /** Trusted extension settings only: model ids the given endpoint offers. */
  listProviderModels(input: ListModelsInput): string[];
  /** Trusted extension settings only; serialized with content-side field patches. */
  editConfig(edit: { next: Config; base: Config }): { ok: boolean };
  /** Trusted extension settings only; diagnostic events never contain transcript text. */
  exportSubtitleDiagnostics(): { version: 1; events: (SubtitleDiagnostic & { time: number })[] };
  /** Trusted extension settings only: translation cache entry counts. */
  getCacheStats(): CacheStats;
  /** Trusted extension settings only: clear one namespace (or all); returns the new counts. */
  clearTranslationCache(scope: CacheClearScope): CacheStats;
  /** Trusted extension settings only: entries saving this policy would delete. */
  previewCachePolicy(policy: CacheConfig): number;
  /** Trusted extension settings only: bring stored entries in line with the saved policy; returns the new counts. */
  applyCachePolicy(): CacheStats;
  /** Popup → active-tab content: turn whole-page translation on/off; returns the resulting state (e.g. false on a `never` site). */
  togglePageTranslation(enabled: boolean): boolean;
  /** Context menu / command → active-tab content: flip page translation; returns the new state. */
  flipPageTranslation(): boolean;
  /** Popup → active-tab content: is page translation currently active? */
  getPageTranslationState(): PageTranslationState;
  /**
   * Content → background: remember whether whole-page translation is ON for
   * THIS tab, so a full navigation (a new content script) can restore it. The
   * background keys this by `sender.tab.id` in session storage; `origin` scopes
   * it so the state doesn't bleed across a cross-origin navigation in the tab.
   */
  setTabPageTranslation(state: {
    enabled: boolean;
    origin: string;
    /** Record only, without telling the frames (they did not change: BFCache resync). */
    quiet?: boolean;
  }): void;
  /** Content → background: on load, the remembered state for this tab (null if none). */
  getTabPageTranslation(): { enabled: boolean; origin: string } | null;
  /**
   * Sub-frame content → background: is the tab's top document translating
   * right now? The background asks the top frame itself; a cross-origin frame
   * can't. False when the top has no listener yet.
   */
  getFramePageTranslation(): PageTranslationState;
  /** Background → every frame of a tab: the top document's page translation changed; ask again. */
  pageTranslationChanged(): void;
  /** Content → background: open the options / settings page in a tab. */
  openOptionsPage(): void;
  /** Content → background: open the independent subtitle preferences. */
  openVideoSubtitleSettings(): void;
  /** Browser-validated frame and embedding-site policy scope. */
  getSubtitleContext(): { hosts: string[] } | null;
  /** Browser-validated site rules for an embedded editor. */
  getInputContext(): { hosts: string[] } | null;
  /**
   * Background → top frame: the site this document belongs to (an about:blank
   * popup inherits its opener's), or null when it cannot tell.
   */
  getTopSite(): string | null;
  /** Background → top frame: the chosen engine cannot run; show why. */
  showProviderNotice(notice: { reason: ProviderUnusableReason; providerId: string }): void;
}

// The existing transport uses sendResponse + return true, including for Promise
// handlers. Native Promise replies still depend on Chromium rollout state.
export const { sendMessage, onMessage, removeAllListeners } = defineExtensionMessaging<ProtocolMap>();
