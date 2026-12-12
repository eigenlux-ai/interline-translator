// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { MantineProvider } from '@mantine/core';
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { interlineTheme } from '@/react-app/managers/VisualManager/theme';
import { m } from '@/paraglide/messages.js';
import StylePreview from './StylePreview';
import cls from './StylePreview.module.css';

const css = readFileSync('src/react-app/components/settings/StylePreview.module.css', 'utf8');

afterEach(cleanup);

function preview(compact: boolean) {
  return render(
    <MantineProvider theme={interlineTheme}>
      <StylePreview compact={compact} font="inherit" value="blur" onChange={() => {}} />
    </MantineProvider>
  );
}

it.each([true, false])('lets reduced motion disable the blur transition (compact: %s)', (compact) => {
  const view = preview(compact);
  const swatch = view.getByRole('button', { name: m.style_aria({ label: m.style_blur() }) });
  const sample = swatch.querySelector<HTMLElement>(`.${cls.gloss}`)!;
  expect(sample.style.filter).toBe('blur(4px)');
  expect(sample.style.transition).toBe('');
  expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.choice,\s*\.gloss\s*\{\s*transition: none/);
});

it('anchors the compact tick to the swatch corner and leaves the full line for the label', () => {
  const view = preview(true);
  const swatch = view.getByRole('button', { pressed: true });
  expect(swatch.hasAttribute('data-compact')).toBe(true);
  const icon = swatch.querySelector(`.${cls.tick} svg`)!;
  expect(icon.getAttribute('width')).toBe('8');
  expect(icon.getAttribute('height')).toBe('8');
  expect(css).toMatch(/\.choice\[data-compact\]\s*\{[^}]*position: relative/);
  const tick = css.match(/\.choice\[data-compact\] \.tick\s*\{([^}]*)\}/)?.[1];
  expect(tick).toContain('position: absolute');
  expect(tick).toContain('inset-block-start: 2px');
  expect(tick).toContain('inset-inline-end: 2px');
});
