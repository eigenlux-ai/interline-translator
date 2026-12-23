// Validate the store images and descriptions of every language.
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { images, locales, socialPreview } from './locales.mjs';

const source = 'https://github.com/eigenlux-ai/interline-translator';

/** Width, height and channel count from a JPEG's frame header. */
function jpegSize(bytes) {
  assert.equal(bytes.readUInt16BE(0), 0xffd8, 'JPEG signature');
  for (let at = 2; at < bytes.length; at += 2 + bytes.readUInt16BE(at + 2)) {
    const marker = bytes[at + 1];
    if (marker >= 0xc0 && marker <= 0xc2)
      return [bytes.readUInt16BE(at + 7), bytes.readUInt16BE(at + 5), bytes[at + 9]];
  }
  throw new Error('No JPEG frame header');
}

for (const [locale, { manifest }] of Object.entries(locales)) {
  const folder = `assets/store/chrome/${locale}`;
  const expected = [...images.map((image) => image.file), 'listing.txt', 'summary.txt'].sort();
  assert.deepEqual((await readdir(folder)).sort(), expected, `${locale}: files`);
  for (const { file, size } of images) {
    assert.deepEqual(jpegSize(await readFile(`${folder}/${file}`)), [...size, 3], `${locale}/${file}`);
  }
  const summary = (await readFile(`${folder}/summary.txt`, 'utf8')).trim();
  const messages = JSON.parse(await readFile(`public/_locales/${manifest}/messages.json`, 'utf8'));
  assert.ok(summary.length > 0 && summary.length <= 132, `${locale}: summary length`);
  assert.equal(summary, messages.extDescription.message, `${locale}: summary must match the manifest`);
  const listing = await readFile(`${folder}/listing.txt`, 'utf8');
  for (const term of [source, `${source}/issues`, `${source}/pulls`, `${source}/blob/main/PRIVACY.md`, 'MIT'])
    assert.ok(listing.includes(term), `${locale}: missing ${term}`);
  assert.ok(listing.length < 16000, `${locale}: description length`);
}
const preview = await readFile(`assets/store/github/${socialPreview.file}`);
assert.deepEqual(jpegSize(preview), [...socialPreview.size, 3], socialPreview.file);
assert.ok(preview.length < 1_000_000, 'GitHub accepts social previews under 1 MB');
console.log(
  `${Object.keys(locales).length} languages: ${images.length} images each, summaries and descriptions match.`
);
