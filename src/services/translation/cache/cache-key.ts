/**
 * @module services/translation/cache/cache-key
 *
 * Deterministic cache key for a translation. The key must be STABLE across
 * runs and across machines, and must NOT leak secrets:
 *
 *   - include only a whitelist of provider fields that actually change output
 *     (id/kind/model/baseURL, providerOptions, params, custom headers);
 *   - NEVER include API keys (plaintext secret) or volatile fields (enabled,
 *     label, apiKeys array) — those don't change the translation;
 *   - serialize the parts as a JSON tuple, then SHA-256 → hex.
 *
 * Pure function over its inputs (uses Web Crypto, available in SW/content/window).
 */

import type { Config, LangCode, ProviderConfig, SourceLang, TranslateContext } from '@/data/models';
import { buildBatchPrompt } from '../batch/protocol';
import { resolveGlossary, withGlossary } from '../glossary';
import {
  buildTranslatePrompt,
  isValidBatchSystemTemplate,
  isValidSingleUserTemplate,
  resolvePromptStyle,
  withoutExpert,
  type BuiltPrompt,
} from '../prompts';

export interface CacheKeyInput {
  /** Text after placeholder preparation (the exact string sent to the engine). */
  preparedText: string;
  provider: ProviderConfig;
  source: SourceLang;
  target: LangCode;
  systemPrompt: string;
  userPrompt: string;
  /** Separates entries whose other inputs match but must not be shared. */
  variant?: string;
}

/**
 * Deterministic serialization of a JSON-ish value (objects get sorted keys) —
 * providerOptions are nested PER PROVIDER by ai-sdk convention
 * (`{ openai: { reasoningEffort } }`), so a flat whitelist of top-level keys
 * would miss every real output-changing knob. All of providerOptions is model
 * parameters by contract, so the whole (canonicalized) object belongs in the key.
 *
 * Exported so the in-flight dedup key (`jobKey`) canonicalizes a request's
 * context through this very serializer — two canonicalizers would drift.
 */
export function stableStringify(v: unknown): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? '';
  if (Array.isArray(v)) return `[${v.map(stableStringify).join(',')}]`;
  const o = v as Record<string, unknown>;
  return `{${Object.keys(o)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${stableStringify(o[k])}`)
    .join(',')}}`;
}

/** Project the provider down to only the fields that influence the output. */
export function stableProviderFingerprint(p: ProviderConfig): string {
  // NB: apiKeys deliberately excluded (secret + output-irrelevant).
  // params (temperature/maxOutputTokens/reasoning) change the generated text, so
  // they belong in the key exactly like providerOptions — without them, lowering
  // the temperature and re-translating would just replay the old cached text.
  const parts = [
    p.id,
    p.kind,
    p.model,
    p.baseURL ?? '',
    stableStringify(p.providerOptions ?? {}),
    stableStringify(p.params ?? {}),
  ];
  // A gateway may pick the backend, tenant or glossary from ANY header,
  // credentials included, so every custom header separates cached output.
  // Names are case-insensitive. The fingerprint only feeds hashes and the
  // in-memory job key; it is never stored as is. No headers → the exact
  // fingerprint earlier versions produced, so existing cache stays valid.
  const headers = canonicalHeaders(p.extraHeaders);
  if (headers) parts.push(headers);
  if (p.cacheGeneration) parts.push(`generation:${p.cacheGeneration}`);
  return JSON.stringify(parts);
}

function canonicalHeaders(h: Record<string, string> | undefined): string {
  // Values exactly as sent: a gateway sees every byte, so two values that only
  // differ in whitespace may route differently. Names are case-insensitive.
  const entries = Object.entries(h ?? {}).map(([k, v]) => [k.toLowerCase(), v] as const);
  if (!entries.length) return '';
  return stableStringify(Object.fromEntries(entries));
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function computeCacheKey(input: CacheKeyInput): Promise<string> {
  // Context (title/glossary/neighbors) enters the key THROUGH the prompts —
  // buildReference folds it into systemPrompt — never as separate parts: a
  // separate title part made identical MT requests miss across pages whose
  // prompts (empty for MT) could not depend on the title at all.
  const parts = [
    input.preparedText,
    stableProviderFingerprint(input.provider),
    input.source,
    input.target,
    input.systemPrompt,
    input.userPrompt,
    ...(input.variant ? [input.variant] : []),
  ];
  return sha256Hex(JSON.stringify(parts));
}

/**
 * Key + prompt for ONE text under the SINGLE-translation prompt shape — the
 * shared-cache invariant lives here: `executeTranslate` and the streaming single
 * path use it directly, and the page batch through `pageSegmentKey`, or a prompt
 * change silently forks the cache between paths.
 *
 * The PromptStyle AND the on-demand glossary are resolved INTERNALLY (site
 * rules / term-in-text filtering via `context.domain`) so the key and the
 * prompt can never disagree: switching styles or editing a matching glossary
 * rule re-keys automatically, and every caller inherits the same resolution.
 */
export async function singleTranslationKey(
  text: string,
  provider: ProviderConfig,
  source: SourceLang,
  target: LangCode,
  config: Pick<Config, 'prompt' | 'glossary'>,
  context?: TranslateContext
): Promise<{ key: string; built: BuiltPrompt }> {
  const style = resolvePromptStyle(config.prompt, context?.domain);
  const ctx = withGlossary(context, resolveGlossary(config.glossary, context?.domain, text));
  const built = buildTranslatePrompt(text, source, target, config.prompt, ctx, style);
  // Up to 1.3.1, page batches stored their own output under the key of a user
  // template that had no system template beside it. Those entries cannot be told
  // from genuine ones, so exactly that combination moves to a new key.
  const { system: expertSystem, user: expertUser } = config.prompt.expert?.single ?? {};
  const mixed = !expertSystem && isValidSingleUserTemplate(expertUser);
  const key = await computeCacheKey({
    preparedText: text,
    provider,
    source,
    target,
    systemPrompt: built.system,
    userPrompt: built.prompt,
    ...(mixed ? { variant: 'user-template-2' } : {}),
  });
  return { key, built };
}

/**
 * Key + prompt for ONE segment of a whole page, for the batch cache and for
 * translating a segment the batch dropped. Both describe what the page pipeline
 * uses, so the single-translation templates never enter them:
 *
 *   - by default a segment is keyed as if translated alone, and shares its entry
 *     with selections that use no single template. If a page overview took part,
 *     the key says so but leaves its wording out: an engine words it differently
 *     each time, and which texts go out before it arrives is chance. `lookup`
 *     therefore covers both keys;
 *   - a usable batch template takes the system prompt over (no style or
 *     overview), so the key is that filled template plus the glossary entries
 *     matching this segment. The salt changes per request and stays a literal
 *     placeholder. The prompt is a batch of one, read back with `readBatchReply`.
 */
export async function pageSegmentKey(
  text: string,
  provider: ProviderConfig,
  source: SourceLang,
  target: LangCode,
  config: Pick<Config, 'prompt' | 'glossary'>,
  context?: TranslateContext
): Promise<{ key: string; lookup: readonly string[]; built: BuiltPrompt & { salt?: string } }> {
  if (!isValidBatchSystemTemplate(config.prompt.expert?.batch?.system)) {
    const plain = { ...config, prompt: withoutExpert(config.prompt) };
    const { summary, ...rest } = context ?? {};
    const bare = await singleTranslationKey(text, provider, source, target, plain, rest);
    const overviewKey = await computeCacheKey({
      preparedText: text,
      provider,
      source,
      target,
      systemPrompt: bare.built.system,
      userPrompt: bare.built.prompt,
      variant: 'overview',
    });
    const lookup = [bare.key, overviewKey];
    if (!summary) return { ...bare, lookup };
    const { built } = await singleTranslationKey(text, provider, source, target, plain, context);
    return { key: overviewKey, lookup, built };
  }
  const ctx = withGlossary(context, resolveGlossary(config.glossary, context?.domain, text));
  const stable = buildBatchPrompt([text], source, target, config.prompt, ctx, '{salt}');
  const key = await computeCacheKey({
    preparedText: text,
    provider,
    source,
    target,
    systemPrompt: stable.system,
    userPrompt: stable.prompt,
  });
  return { key, lookup: [key], built: buildBatchPrompt([text], source, target, config.prompt, ctx) };
}
