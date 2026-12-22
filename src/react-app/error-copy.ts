/**
 * @module react-app/error-copy
 *
 * One voice for failure. Raw engine/transport errors (English, jargon, status
 * codes) never face the user alone: every surface shows a plain-language first
 * line — in the interface language — and keeps the raw message as small print.
 * Import-safe everywhere (pure string logic + compiled messages).
 */

import { m } from '@/paraglide/messages.js';
import { PROVIDER_UNUSABLE_MARKERS } from '@/services/config/video-subtitles';
import type { ProviderValidation } from '@/services/translation/contract';

/** Resolve local validation failures in the UI locale; preserve provider diagnostics. */
export function providerValidationError(result: ProviderValidation): string {
  switch (result.errorCode) {
    case 'missing-api-key':
      return m.error_no_key();
    case 'missing-model':
      return m.provider_validate_hint_model();
    case 'timeout':
      return m.error_timeout();
    case 'output-limit':
      return m.provider_validate_output_limit();
    case 'content-filter':
      return m.provider_validate_content_filter();
    case 'empty-reply':
      return m.provider_validate_empty_reply();
    case 'busy':
      return m.provider_validate_busy();
    default:
      return result.error || m.provider_unknown_error();
  }
}

/** HTTP 429 and the ways providers word it ("rate_limit_exceeded", "RateLimitError"); not "generate" or "separate". */
const RATE_LIMITED =
  /(?<!\d)429(?!\d)|too many requests|(?<![a-z])rate(?:[\s_-]*limit| (?:is |was |has been )?exceeded)/;

/** A plain-language first line for a raw error message. */
export function humanizeError(raw: string): string {
  const s = raw.toLowerCase();
  // Checked first: the chosen engine is a draft or switched off, which only
  // settings can fix — no transport wording applies.
  if (s.includes(PROVIDER_UNUSABLE_MARKERS.unvalidated)) return m.error_provider_unvalidated();
  if (s.includes(PROVIDER_UNUSABLE_MARKERS.unavailable)) return m.error_provider_unavailable();
  if (s.includes('api key') || s.includes('unauthorized') || s.includes('401')) {
    return m.error_no_key();
  }
  if (s.includes('timed out') || s.includes('timeout')) {
    return m.error_timeout();
  }
  if (s.includes('disconnected')) {
    return m.error_interrupted();
  }
  if (s.includes('failed to fetch') || s.includes('network') || s.includes('econn')) {
    return m.error_network();
  }
  if (RATE_LIMITED.test(s)) {
    return m.error_rate_limited();
  }
  return m.error_unavailable();
}
