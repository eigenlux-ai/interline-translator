import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { locales } from './content.mjs';
import en from './locales/en.mjs';

const read = (file) => readFile(new URL('./dist/' + file, import.meta.url), 'utf8');
const language = await read('language.js');
const root = 'https://example.org/project/';

function visit({ path = '', saved, languages, query = '', blocked = false }) {
  const code = locales.find((entry) => entry.path === path).code;
  const dataset = { locale: code, locales: locales.map(({ code }) => code).join(' ') };
  let href = root + path + '?ref=test' + query + '#panel-1';
  runInNewContext(language, {
    URL,
    navigator: { languages },
    document: { currentScript: { src: root + 'language.js', dataset } },
    window: {
      location: {
        href,
        replace(url) {
          href = url;
        },
      },
      get localStorage() {
        if (blocked) throw new Error('Storage disabled');
        return {
          getItem: () => saved,
          setItem(key, value) {
            assert.equal(key, 'interline:website-language:/project/');
            saved = value;
          },
        };
      },
    },
  });
  return { href, saved };
}

test('regional preferences, unsupported tags and blocked storage', () => {
  for (const [tag, path] of [
    ['zh-TW', 'zh-TW/'],
    ['zh_HK', 'zh-TW/'],
    ['zh-MO', 'zh-TW/'],
    ['zh-Hant-CN', 'zh-TW/'],
    ['zh-Hans-HK', ''],
    ['zh-SG', ''],
    ['pt-BR', 'pt/'],
    ['ja-JP', 'ja/'],
    ['ar-SA', 'ar/'],
    ['fi-FI', 'en/'],
  ]) {
    const result = visit({ languages: ['?', 'nl', tag], blocked: true });
    assert.equal(result.href, root + path + '?ref=test#panel-1', tag);
  }
});

test('explicit choices win, saved preferences affect the root only', () => {
  for (const { code, path } of locales) {
    const saved = visit({ saved: code, languages: ['it'] });
    assert.deepEqual(saved, { href: root + path + '?ref=test#panel-1', saved: code });
    if (path) assert.equal(visit({ path, saved: 'zh', languages: ['zh'] }).href, saved.href);
    const query = '&lang=' + code;
    const result = visit({ path: 'en/', query, saved: 'it' });
    assert.deepEqual(result, { href: root + path + '?ref=test' + query + '#panel-1', saved: code });
    assert.equal(visit({ path: 'en/', query, blocked: true }).href, result.href);
  }
});

function checkCopy(value, template, key) {
  if (typeof template === 'string') {
    assert.equal(typeof value, 'string', key);
    assert(value.trim(), key);
    return;
  }
  assert.deepEqual(Object.keys(value).sort(), Object.keys(template).sort(), key);
  for (const [field, child] of Object.entries(template)) checkCopy(value[field], child, key + '.' + field);
}

test('all static pages have complete copy, localized links and reciprocal alternates', async () => {
  const map = await read('sitemap.xml');
  const home = (await read('index.html')).match(/<link rel="canonical" href="([^"]+)"/)[1];
  for (const locale of locales) {
    const { code, lang, path, dir } = locale;
    const { default: copy } = await import(`./locales/${code}.mjs`);
    checkCopy(copy, en, code);
    assert.equal(copy.lang, lang);
    const html = await read(path + 'index.html');
    assert(html.includes(`<html lang="${lang}" dir="${dir}">`));
    assert(html.includes(`<link rel="canonical" href="${home}${path}">`));
    assert(html.includes(`data-locale="${code}" aria-current="page"`));
    assert.equal(html.match(/aria-current="page"/g).length, 1);
    assert(html.includes(`<link rel="alternate" hreflang="x-default" href="${home}">`));
    assert(map.includes(`<loc>${home}${path}</loc>`));
    assert.equal(html.match(/class="experience-panel"/g).length, 3);
    assert.equal(html.match(/<details>/g).length, 5);
    assert(!html.includes('undefined'));
    assert.equal(locale.screenshots.length, 3);
    for (const image of locale.screenshots) {
      assert(html.includes(`href="${path ? '../' : './'}assets/${image}"`));
      const file = await stat(new URL('./dist/assets/' + image, import.meta.url));
      assert(file.isFile() && file.size > 0, image);
    }
    for (const other of locales) {
      assert(html.includes(`<link rel="alternate" hreflang="${other.lang}" href="${home}${other.path}">`));
      assert(html.includes(`href="${path ? '../' : './'}${other.path}?lang=${other.code}"`));
    }
  }
});
