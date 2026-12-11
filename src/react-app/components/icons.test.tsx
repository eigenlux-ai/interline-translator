import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { CheckIcon } from './icons';

it('uses a heavier default stroke at small sizes and honors explicit stroke widths', () => {
  const view = render(<CheckIcon />);
  const icon = view.container.querySelector('svg')!;
  expect(icon.getAttribute('stroke-width')).toBe('1.75');
  view.rerender(<CheckIcon width="14px" />);
  expect(icon.getAttribute('stroke-width')).toBe('2');
  view.rerender(<CheckIcon height={12} strokeWidth={2.5} />);
  expect(icon.getAttribute('stroke-width')).toBe('2.5');
  view.unmount();
});
