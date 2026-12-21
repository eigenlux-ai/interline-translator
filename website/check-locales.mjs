// CI only. The website build never needs to load the extension or its dependencies.
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { RTL_UI_LANGS, UI_LANGS } from '../src/data/models/lang.ts';
import { locales } from './content.mjs';

const project = JSON.parse(await readFile(new URL('../project.inlang/settings.json', import.meta.url), 'utf8'));
const codes = locales.map(({ code }) => code);
assert.deepEqual(codes, project.locales, 'Update the website when the Inlang locales change');
assert.equal(project.baseLocale, locales.find(({ path }) => !path).code);
assert.deepEqual(codes, UI_LANGS, 'Website and extension language pickers must agree');
assert.deepEqual(
  locales
    .filter(({ dir }) => dir === 'rtl')
    .map(({ code }) => code)
    .sort(),
  Object.keys(RTL_UI_LANGS).sort(),
  'Website and extension text directions must agree'
);
const files = await readdir(new URL('./locales/', import.meta.url));
assert.deepEqual(files.filter((file) => file.endsWith('.mjs')).sort(), codes.map((code) => code + '.mjs').sort());
console.log(`Verified ${codes.length} website locales against Inlang and the extension`);
