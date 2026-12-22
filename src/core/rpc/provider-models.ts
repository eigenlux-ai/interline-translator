/**
 * @module core/rpc/provider-models
 *
 * Background service that lists a provider's available models by calling
 * its `/models` endpoint with the user's API key. Runs in the service worker so
 * the cross-origin fetch uses the extension's `<all_urls>` host permission (a
 * settings-page fetch would be blocked by CORS). Read-only; never persists keys.
 *
 * Thin fetch only (no ai-sdk) — the rule for core/rpc: services here register
 * directly from the background entrypoint and never pull engine dependencies.
 */

import { onMessage, sendMessage } from '@/core/messaging';
import { effectiveApiKey, type LlmProviderKind } from '@/data/models';
import { resolveProviderBaseURL, splitBaseURL } from '@/services/config/provider-endpoint';
import { assertExtensionPage } from '@/services/extension-page';
import { fetchJson } from '@/services/request';

export interface ListModelsInput {
  kind: LlmProviderKind;
  /** Override base URL (corporate proxy / Ollama). Falls back to the kind default. */
  baseURL?: string;
  /** First configured API key. Optional for keyless local endpoints (Ollama). */
  apiKey?: string;
  /** Extra headers (corporate proxy / gateway auth) — merged into the request. */
  extraHeaders?: Record<string, string>;
}

/** OpenAI-shaped `{ data: [{ id }] }` response. */
interface OpenAiModelsResponse {
  data?: Array<{ id?: string }>;
}
/** Google `{ models: [{ name, supportedGenerationMethods }] }` response. */
interface GoogleModelsResponse {
  models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
}

const sortUnique = (ids: string[]) => Array.from(new Set(ids.filter(Boolean))).sort((a, b) => a.localeCompare(b));

/**
 * Defaults first, then the user's custom headers replace any default of the
 * same name (case-insensitive) — the order the SDKs use for real requests, so
 * listing models authenticates exactly like validation and translation.
 */
export function mergeHeaders(defaults: Record<string, string>, extra?: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = { ...defaults };
  for (const [name, value] of Object.entries(extra ?? {})) {
    for (const k of Object.keys(out)) if (k.toLowerCase() === name.toLowerCase()) delete out[k];
    out[name] = value;
  }
  return out;
}

/** `base` + endpoint path, keeping the configured query string after the path. */
function endpointURL(base: string, query: URLSearchParams, path: string): URL {
  const url = new URL(base);
  url.pathname = `${url.pathname.replace(/\/+$/, '')}${path}`;
  for (const [name, value] of query) url.searchParams.append(name, value);
  return url;
}

export class ModelsService {
  async list(input: ListModelsInput): Promise<string[]> {
    const { kind, apiKey, extraHeaders } = input;
    const configured = resolveProviderBaseURL(input.baseURL);
    const key = apiKey?.trim() ?? '';

    if (kind === 'google') {
      // Gemini: the credential goes in `key`. Use the one translation uses: a
      // custom x-goog-api-key header wins over the API key field (the SDK sends
      // that header and lets custom headers override it). A `key` in the
      // configured address is reserved, never a second credential.
      const { base, query } = splitBaseURL(configured || 'https://generativelanguage.googleapis.com/v1beta', ['key']);
      const url = endpointURL(base, query, '/models');
      url.searchParams.set('key', effectiveApiKey({ kind, apiKeys: key ? [key] : [], extraHeaders }));
      url.searchParams.set('pageSize', '1000');
      // The credential travels once, in `key`; the header form is not sent too.
      const headers = Object.fromEntries(
        Object.entries(extraHeaders ?? {}).filter(([n]) => n.toLowerCase() !== 'x-goog-api-key')
      );
      const res = await fetchJson<GoogleModelsResponse>(url.toString(), { method: 'GET', headers });
      const ids = (res.models ?? [])
        .filter((m) => !m.supportedGenerationMethods || m.supportedGenerationMethods.includes('generateContent'))
        .map((m) => (m.name ?? '').replace(/^models\//, ''));
      return sortUnique(ids);
    }

    // OpenAI / OpenRouter / Anthropic / openai-compatible all expose `/models`
    // returning `{ data: [{ id }] }`. Only the base URL and auth headers differ.
    // `kind` is non-google here (google returned above); cast narrows the index.
    const { base, query } = splitBaseURL(configured || DEFAULT_BASE[kind as Exclude<LlmProviderKind, 'google'>]);
    const anthropic = kind === 'anthropic' || kind === 'anthropic-compatible';
    // The Anthropic SDK serves the bare official host from `/v1`; list there too.
    const root = new URL(base);
    if (anthropic && root.origin === 'https://api.anthropic.com' && /^\/?$/.test(root.pathname)) root.pathname = '/v1';
    const defaults: Record<string, string> = {};
    if (anthropic) {
      if (key) defaults['x-api-key'] = key;
      defaults['anthropic-version'] = '2023-06-01';
      defaults['anthropic-dangerous-direct-browser-access'] = 'true';
    } else if (key) {
      defaults.Authorization = `Bearer ${key}`;
    }
    const url = endpointURL(root.toString(), query, '/models');
    const res = await fetchJson<OpenAiModelsResponse>(url.toString(), {
      method: 'GET',
      headers: mergeHeaders(defaults, extraHeaders),
    });
    return sortUnique((res.data ?? []).map((m) => m.id ?? ''));
  }
}

/**
 * Default `/models` base per kind (excluding google, handled above) — the
 * endpoint a BLANK Base URL resolves to. Every entry is the vendor's OWN
 * endpoint: a missing override must never send the user's API key to a third
 * party. `anthropic-compatible` therefore stays on the official Anthropic API
 * (same as the ai-sdk default in services/translation/provider/llm), while the
 * UI's third-party example endpoint lives only as a placeholder hint
 * (`BASE_URL_HINT` in react-app/components/settings/ProviderSettings, labeled
 * "Third-party service"). Exported for the endpoint-invariant test.
 */
export const DEFAULT_BASE: Record<Exclude<LlmProviderKind, 'google'>, string> = {
  openai: 'https://api.openai.com/v1',
  anthropic: 'https://api.anthropic.com/v1',
  openrouter: 'https://openrouter.ai/api/v1',
  'openai-compatible': 'http://localhost:11434/v1',
  'anthropic-compatible': 'https://api.anthropic.com/v1',
};

/** Call once from the background entrypoint. */
export function registerModelsService() {
  const service = new ModelsService();
  onMessage('listProviderModels', ({ data, sender }) => {
    assertExtensionPage(sender);
    return service.list(data);
  });
}

/** Call from an extension page; the background refuses any other sender. */
export function getModelsService() {
  return { list: (input: ListModelsInput) => sendMessage('listProviderModels', input) };
}
