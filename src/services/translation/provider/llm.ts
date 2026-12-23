/**
 * @module services/translation/provider/llm
 *
 * Lazy LLM model factory. Each provider family's ai-sdk package is loaded with
 * a DYNAMIC import, so only the providers a user actually configures get pulled
 * into the running background bundle (and tree-shaking keeps the rest out of
 * the eager graph). BACKGROUND-ONLY — imports ai-sdk.
 *
 * Returns an ai-sdk `LanguageModel` ready to hand to generateText/streamText.
 * The caller passes the key to use (`effectiveApiKey`); there is no key rotation.
 */

import type { LanguageModel } from 'ai';
import type { LlmProviderKind, ProviderConfig } from '@/data/models';
import { appendQuery, resolveProviderBaseURL, splitBaseURL } from '@/services/config/provider-endpoint';

/**
 * The SDKs join endpoint paths onto `baseURL` as strings, so a query string
 * in the configured address would end up inside the path. Hand them the bare
 * path, and a fetch that puts the parameters back on every request. Gemini's
 * `key` is reserved: its credential travels in the header the SDK sets.
 */
export function endpointOf(raw: string | undefined, reserved: string[]): { baseURL?: string; fetch?: typeof fetch } {
  const resolved = resolveProviderBaseURL(raw);
  if (!resolved) return {};
  const { base, query } = splitBaseURL(resolved, reserved);
  if (![...query.keys()].length) return { baseURL: base };
  const withQuery: typeof fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    return fetch(appendQuery(url, query), init);
  };
  return { baseURL: base, fetch: withQuery };
}

/** `send`, reporting each successful response as soon as its headers arrive. The body is left alone. */
function reportAnswer(send: typeof fetch, onAnswer: () => void): typeof fetch {
  return async (input, init) => {
    const response = await send(input, init);
    if (response.ok) onAnswer();
    return response;
  };
}

/**
 * Build a LanguageModel for a configured LLM provider + a chosen API key.
 * `onAnswer` hears of every successful HTTP response to this model. Some SDKs
 * report nothing until the first token, so the stream cannot tell. The callback
 * belongs to one call: build a model per call.
 */
export async function createLlmModel(
  provider: ProviderConfig,
  apiKey: string,
  onAnswer: () => void
): Promise<LanguageModel> {
  const kind = provider.kind as LlmProviderKind;
  const endpoint = endpointOf(provider.baseURL, kind === 'google' ? ['key'] : []);
  const { baseURL } = endpoint;
  const fetch = reportAnswer(endpoint.fetch ?? ((input, init) => globalThis.fetch(input, init)), onAnswer);
  // Extra headers (corporate proxy / gateway auth) merged into every request.
  const headers = provider.extraHeaders;
  switch (kind) {
    case 'openai': {
      const { createOpenAI } = await import('@ai-sdk/openai');
      return createOpenAI({ apiKey, baseURL, headers, fetch })(provider.model);
    }
    // anthropic-compatible shares the case: same wire format, just a custom
    // baseURL (Kimi / GLM / local proxy) — there is no separate ai-sdk package.
    case 'anthropic':
    case 'anthropic-compatible': {
      const { createAnthropic } = await import('@ai-sdk/anthropic');
      // The extension runs in a browser context, so the Anthropic API's CORS
      // guard rejects direct calls unless we opt into browser access. The user's
      // own key lives in extension storage (not exposed to third-party pages),
      // so this is the accepted posture — same header the models.ts probe sets.
      // Compatible vendors ignore the header; a gateway fronting the real API
      // still needs it. extraHeaders spreads last so a gateway can override it.
      const anthropicHeaders = { 'anthropic-dangerous-direct-browser-access': 'true', ...headers };
      return createAnthropic({ apiKey, baseURL, headers: anthropicHeaders, fetch })(provider.model);
    }
    case 'google': {
      const { createGoogleGenerativeAI } = await import('@ai-sdk/google');
      // `apiKey` is already the effective credential (a custom x-goog-api-key
      // header wins over the field). Drop that header so the SDK sends exactly
      // this value, never an empty or second spelling overriding it.
      const googleHeaders = Object.fromEntries(
        Object.entries(headers ?? {}).filter(([n]) => n.toLowerCase() !== 'x-goog-api-key')
      );
      return createGoogleGenerativeAI({ apiKey, baseURL, headers: googleHeaders, fetch })(provider.model);
    }
    case 'openrouter': {
      const { createOpenRouter } = await import('@openrouter/ai-sdk-provider');
      return createOpenRouter({ apiKey, baseURL, headers, fetch })(provider.model);
    }
    case 'openai-compatible': {
      const { createOpenAICompatible } = await import('@ai-sdk/openai-compatible');
      // baseURL is required for compatible endpoints (Ollama/custom).
      return createOpenAICompatible({
        name: provider.label ?? provider.id,
        apiKey,
        baseURL: baseURL ?? 'http://localhost:11434/v1',
        headers,
        fetch,
      })(provider.model);
    }
    default: {
      // Exhaustiveness guard: a new LlmProviderKind must be handled here.
      const _exhaustive: never = kind;
      throw new Error(`[provider] unsupported LLM kind: ${String(_exhaustive)}`);
    }
  }
}
