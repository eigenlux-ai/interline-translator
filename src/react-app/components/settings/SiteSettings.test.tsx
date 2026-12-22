// @vitest-environment happy-dom
import { MantineProvider } from '@mantine/core';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { m } from '@/paraglide/messages.js';
import { defaultConfig } from '@/services/config/schema';
import SiteSettings from './SiteSettings';

afterEach(cleanup);

it('adds a rule on Enter, but not on the Enter that commits an IME composition', () => {
  const save = vi.fn();
  const view = render(
    <MantineProvider env="test">
      <SiteSettings config={defaultConfig()} onSave={save} />
    </MantineProvider>
  );
  const field = view.getByRole('textbox', { name: m.pattern_rule_label() });
  fireEvent.change(field, { target: { value: 'example.com' } });
  fireEvent.keyDown(field, { key: 'Enter', isComposing: true });
  fireEvent.keyDown(field, { key: 'Enter', keyCode: 229 });
  expect(save).not.toHaveBeenCalled();
  fireEvent.keyDown(field, { key: 'Enter' });
  expect(save.mock.calls[0][0].siteControl.rules).toEqual([{ pattern: 'example.com', mode: 'always' }]);
});
