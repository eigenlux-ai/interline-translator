import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { randomizeModalEvents } from './isolate-modal-events';

it('gives the installed @mantine/modals a different event name in every context', () => {
  const source = readFileSync(join(process.cwd(), 'node_modules/@mantine/modals/esm/events.mjs'), 'utf8');
  const expression = /createUseExternalEvents\((.+)\);/.exec(randomizeModalEvents(source))?.[1];
  expect(expression).toBeDefined();
  const evaluate = () => new Function(`return ${expression}`)() as string;
  const name = evaluate();
  expect(name).toMatch(/^mantine-modals-\w+$/);
  expect(evaluate()).not.toBe(name);
});
