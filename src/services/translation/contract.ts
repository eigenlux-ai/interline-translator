/**
 * @module services/translation/contract
 *
 * The PUBLIC face of the translation engine. This file is import-safe from
 * ANY surface (content/UI/background): it pulls only `import type` + the tiny
 * proxy-service runtime, never ai-sdk/dexie/providers. dom/** and react-app/**
 * must import THIS, never `impl.ts` (enforced by the eslint import boundary +
 * the content-bundle size assertion).
 *
 * Streaming is intentionally absent here — proxy-service is promise-only.
 * Token streaming runs over the named Port in `services/stream`.
 */

import { createProxyService, type ProxyServiceKey } from '@webext-core/proxy-service';
import { sendMessage } from '@/core/messaging';
import type { LangCode, ProviderConfig, TranslateRequest, TranslateResult } from '@/data/models';
import { withKeepAlive } from '@/services/keep-alive';

/** Outcome of a provider "Validate" check (real key/model/endpoint round-trip). */
export interface ProviderValidation {
  ok: boolean;
  /** Stable local failure code; the settings surface owns its translated copy. */
  errorCode?:
    | 'missing-api-key'
    | 'missing-model'
    | 'timeout'
    | 'output-limit'
    | 'content-filter'
    | 'empty-reply'
    /** The check never reached the engine (translation queue busy): not a verdict. */
    | 'busy';
  /** Failure reason (network / auth / unknown model), surfaced in the UI. */
  error?: string;
  /** A short snippet of the model's reply on success (proof of life). */
  sample?: string;
}

/**
 * Methods served by the proxy transport, which hides the sender from the
 * implementation: anything that needs a sender check is a typed message
 * (core/messaging) instead.
 */
export interface TranslationService {
  // NOTE: whole-page batch translation is NOT here — it streams progressively
  // over the Port (services/stream/batch-{server,client}), which proxy-service
  // (promise-only) can't express. Both LLM and MT page batches flow through that.
  /** Best-effort source language detection. */
  detectLang(text: string): Promise<LangCode>;
}

/** Binds the service type to its key so both ends stay in sync. */
export const TRANSLATION_SERVICE_KEY = 'TranslationService' as ProxyServiceKey<TranslationService>;

/**
 * Call from any surface; methods proxy to the background implementation.
 * Importing this does NOT pull `impl.ts` — only the type + the key string.
 */
export function getTranslationService() {
  const proxy = createProxyService(TRANSLATION_SERVICE_KEY);
  // Firefox stops its background after 30 s even while a message waits for its
  // answer, so the calls that may take longer hold a keep-alive port.
  return {
    /** Translate one string. LLM primary, MT fallback (unless `mode` forces one). */
    translate(req: TranslateRequest): Promise<TranslateResult> {
      return sendMessage('translate', req);
    },
    detectLang: (text: string) => proxy.detectLang(text),
    /**
     * Whole-page context: one compact page overview for translation context. Returns ''
     * when the default engine can't reason (MT), the site is off or the call
     * fails; the same text gets its cached overview unless that is older than
     * `freshSince` — callers treat '' as "no overview", never as an error.
     */
    summarizePage: (text: string, target: LangCode, freshSince?: number): Promise<string> =>
      withKeepAlive(() => sendMessage('summarizePage', { text, target, freshSince })),
    /** Smoke-test a provider's key/model/endpoint with one tiny completion. Settings page only. */
    validateProvider: (provider: ProviderConfig): Promise<ProviderValidation> =>
      withKeepAlive(() => sendMessage('validateProvider', provider)),
  };
}
