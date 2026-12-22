import { expect, it } from 'vitest';
import { m } from '@/paraglide/messages.js';
import { PROVIDER_UNUSABLE_MARKERS } from '@/services/config/video-subtitles';
import { humanizeError } from './error-copy';

it('names an unusable chosen engine, whatever transport wording surrounds it', () => {
  expect(
    humanizeError(`[translation] ${PROVIDER_UNUSABLE_MARKERS.unvalidated}: the engine has not been validated`)
  ).toBe(m.error_provider_unvalidated());
  expect(humanizeError(`Error: ${PROVIDER_UNUSABLE_MARKERS.unavailable}: the engine cannot be used (network)`)).toBe(
    m.error_provider_unavailable()
  );
  expect(humanizeError('Failed to fetch')).toBe(m.error_network());
});

it.each([
  'HTTP 429',
  'Request failed with status code 429',
  'Too Many Requests',
  'Rate limit reached for gpt-4o',
  'rate-limited, retry later',
  'rate_limit_exceeded',
  'RateLimitError',
  'Request rate exceeded',
])('reads "%s" as rate limiting', (raw) => {
  expect(humanizeError(raw)).toBe(m.error_rate_limited());
});

it.each([
  'Failed to generate a response',
  'Use a separate limit for each project',
  'Unknown field: temperature_rate',
  'Request 14290 was rejected',
])('does not read "%s" as rate limiting', (raw) => {
  expect(humanizeError(raw)).toBe(m.error_unavailable());
});
