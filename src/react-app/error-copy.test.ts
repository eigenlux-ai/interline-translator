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
