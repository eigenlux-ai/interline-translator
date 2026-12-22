/**
 * @module data/models/provider
 *
 * Provider configuration shapes. A `ProviderConfig` describes ONE configured
 * engine instance the user added (an LLM provider with keys/model, or the
 * free MT fallback). The provider factory (`CREATE_AI_MAPPER`, background-only)
 * turns these into ai-sdk model instances lazily.
 */

/**
 * Engine families. LLM providers go through ai-sdk; `google-mt` is the
 * free no-key machine-translation fallback (thin fetch, not ai-sdk).
 */
export type ProviderKind =
  | 'openai'
  | 'anthropic'
  | 'google' // Gemini API key (NOT Vertex)
  | 'openrouter'
  | 'openai-compatible' // Ollama / custom baseURL
  | 'anthropic-compatible' // Kimi / GLM / local proxy — Anthropic wire format at a custom baseURL
  | 'google-mt'; // free MT fallback

/** True for kinds that run through ai-sdk (i.e. need an API key + model). */
export type LlmProviderKind = Exclude<ProviderKind, 'google-mt'>;

/**
 * The engine knobs the settings UI exposes.
 *
 * Every field is optional and UNSET BY DEFAULT: an omitted knob is never sent,
 * so the model's own default applies and nothing changes for users who don't
 * touch this. That matters beyond tidiness — the OpenAI reasoning line (o-series
 * / gpt-5) REJECTS a `temperature` other than 1, so sending a "harmless"
 * default would break those models outright.
 *
 * temperature/maxOutputTokens are ai-sdk call settings and pass through as-is.
 * `reasoning` is NOT: every vendor spells it differently, so preflight
 * translates the boolean into that kind's `providerOptions` shape.
 */
export interface ModelParams {
  /** 0 = most literal/deterministic, higher = freer. Provider range is 0–2. */
  temperature?: number;
  /** Hard cap on generated tokens. Too low TRUNCATES a page batch mid-flight. */
  maxOutputTokens?: number;
  /** Force extended thinking on or off. Undefined leaves the model's default. */
  reasoning?: boolean;
}

export interface ProviderConfig {
  /** Stable user-assigned id; referenced by TranslateRequest.providerId & cache key. */
  id: string;
  kind: ProviderKind;
  /** Human label shown in settings; defaults to a kind-derived name. */
  label?: string;
  /** API keys; requests use only the first (see `effectiveApiKey`). Empty for `google-mt`. */
  apiKeys: string[];
  /** Override base URL (openai-compatible / corporate proxy). */
  baseURL?: string;
  /** Model id, e.g. 'gpt-4o-mini', 'claude-haiku-4-5', 'gemini-2.0-flash'. */
  model: string;
  /** Extra HTTP headers merged into every request (corporate proxy / gateway auth). */
  extraHeaders?: Record<string, string>;
  enabled: boolean;
  /**
   * A freshly added engine starts as a draft (not used for translation) until
   * "Validate" confirms its key/model/endpoint actually work. Cleared on success.
   */
  draft?: boolean;
  /**
   * Why the last validation of this draft failed: a `ProviderValidation`
   * error code, or `failed` for any other reason. Cleared when validation
   * passes or the draft is edited. Lets translation tell "not validated yet"
   * from "validated and failed".
   */
  validationError?: string;
  /**
   * The switch state an imported draft returns to once validation passes,
   * taken from the backup. Unset for drafts created in settings, which turn
   * on when validated.
   */
  enableOnValidate?: boolean;
  /**
   * Set when the engine's custom headers are cleared. Versions before 1.3
   * keyed the cache without headers, so a header-less key may hold output
   * produced under a header (another tenant, another backend). A fresh value
   * keeps the cleared engine off those entries.
   */
  cacheGeneration?: string;
  /** Passed through to ai-sdk `providerOptions` (e.g. reasoning toggles). */
  providerOptions?: Record<string, unknown>;
  /** Engine knobs set in settings (temperature / maxOutputTokens / reasoning). */
  params?: ModelParams;
}

/**
 * Does listing this kind's models (`/models`) require an API key?
 * OpenRouter's models endpoint is public; openai-compatible (Ollama/custom)
 * runs locally without auth. OpenAI / Anthropic / Google all require the key.
 */
export function providerModelsNeedKey(kind: ProviderKind): boolean {
  return kind === 'openai' || kind === 'anthropic' || kind === 'google';
}

/**
 * One value per header name, case-insensitively; a later line wins. HTTP
 * treats names case-insensitively, so two spellings would otherwise both be
 * sent (or merged) and could never be told apart by the cache.
 */
export function normalizeHeaders(
  h: Record<string, string> | [string, string][] | undefined
): Record<string, string> | undefined {
  if (!h) return undefined;
  const out: Record<string, string> = {};
  for (const [name, value] of Array.isArray(h) ? h : Object.entries(h)) {
    for (const k of Object.keys(out)) if (k.toLowerCase() === name.toLowerCase()) delete out[k];
    out[name] = value;
  }
  return Object.keys(out).length ? out : undefined;
}

/**
 * The credential a request for this engine actually uses. For Gemini a custom
 * `x-goog-api-key` header wins over the API key field (the SDK lets custom
 * headers override the one it builds), so a key kept only in that header
 * still counts as a key. Every other kind uses the first key.
 */
export function effectiveApiKey(p: Pick<ProviderConfig, 'kind' | 'apiKeys' | 'extraHeaders'>): string {
  if (p.kind === 'google') {
    const header = Object.entries(p.extraHeaders ?? {}).find(([n]) => n.toLowerCase() === 'x-goog-api-key')?.[1];
    if (header?.trim()) return header.trim();
    // An empty header line is no credential; the field's key is used instead.
  }
  return p.apiKeys[0] ?? '';
}

/**
 * Does actually RUNNING this kind (a completion → translate / validate) require
 * an API key? Everything cloud does; the *-compatible kinds may point at a
 * keyless local endpoint (Ollama / claude-code-router), and the free MT is
 * keyless by design.
 */
export function providerRunNeedsKey(kind: ProviderKind): boolean {
  return kind !== 'openai-compatible' && kind !== 'anthropic-compatible' && kind !== 'google-mt';
}
