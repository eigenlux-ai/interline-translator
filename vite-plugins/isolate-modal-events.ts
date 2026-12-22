/**
 * @module vite-plugins/isolate-modal-events
 *
 * `@mantine/modals` connects `modals.*` to ModalsProvider through CustomEvents
 * on `window`, all named `mantine-modals:*`. DOM events cross the boundary
 * between the content script and the host page, so with that fixed name a host
 * page using Mantine modals and the surface would open and close each other's
 * dialogs. Appending a random suffix, generated once per JS context, keeps the
 * whole `modals.*` API working while neither side can address the other.
 *
 * Fails the build if a bundle still carries the fixed name (Mantine changed
 * how it declares the event prefix).
 */
import type { Plugin } from 'vite';

const FIXED_NAME = /(["'`])mantine-modals\1/g;
const HAS_FIXED_NAME = /(["'`])mantine-modals\1/;

export function randomizeModalEvents(code: string): string {
  return code.replace(FIXED_NAME, '("mantine-modals-" + Math.random().toString(36).slice(2))');
}

export default function isolateModalEvents(): Plugin {
  return {
    name: 'isolate-modal-events',
    transform(code, id) {
      if (!/[\\/]@mantine[\\/]modals[\\/]/.test(id) || !HAS_FIXED_NAME.test(code)) return;
      // One-line replacement: only columns after it on that line move.
      return { code: randomizeModalEvents(code), map: null };
    },
    generateBundle(_options, bundle) {
      for (const item of Object.values(bundle)) {
        if (item.type === 'chunk' && HAS_FIXED_NAME.test(item.code)) {
          this.error(`${item.fileName} still uses the fixed "mantine-modals" event name shared with host pages.`);
        }
      }
    },
  };
}
