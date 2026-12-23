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
  const code = locales.find((entry) => entry.path === path)?.code ?? '';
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
    ['zh-Hans-HK', 'zh-CN/'],
    ['zh-SG', 'zh-CN/'],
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
    assert.equal(visit({ path, saved: 'zh', languages: ['zh'] }).href, saved.href);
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

test('all four examples link to localized panels with three screenshots and a native subtitle switch', async () => {
  const scene = await readFile(new URL('./dist/art/subtitle-scene.webp', import.meta.url));
  assert.equal(scene.toString('ascii', 8, 12), 'WEBP');
  for (const { code, path, screenshots } of locales) {
    const { default: copy } = await import(`./locales/${code}.mjs`);
    const html = await read(path + 'index.html');
    const base = '../';
    const panels = html.split('<div class="experience-panel"').slice(1);
    assert.equal(copy.tabs.length, 4);
    assert.equal(html.match(/class="experience-tab"/g).length, copy.tabs.length);
    assert.equal(panels.length, copy.tabs.length);
    for (const [index, panel] of panels.entries()) {
      assert(html.includes(`id="tab-${index}" href="#panel-${index}"`));
      assert(panel.startsWith(` id="panel-${index}" role="group" aria-labelledby="tab-${index}"`));
    }
    assert.equal(screenshots.length, 3);
    for (const [index, image] of screenshots.entries()) {
      assert(panels[index].includes(`href="${base}assets/${image}"`));
      assert(panels[index].includes(`<figcaption>${copy.screenshotNote}</figcaption>`));
      const file = await stat(new URL('./dist/assets/' + image, import.meta.url));
      assert(file.isFile() && file.size > 0, image);
    }
    const subtitles = copy.tabs.at(-1);
    const example = panels.at(-1).split('</section>')[0];
    assert(example.includes(`src="${base}art/subtitle-scene.webp"`));
    assert(example.includes(`<figcaption>${subtitles.caption}</figcaption>`));
    assert(example.includes(`<p lang="${code === 'en' ? 'fr' : 'en'}" dir="auto">${subtitles.source}</p>`));
    assert(example.includes(`<p id="subtitle-translation" dir="auto">${subtitles.translation}</p>`));
    assert.equal(subtitles.key, 'CC');
    const label = example.match(/<label class="subtitle-switch">([\s\S]*?)<\/label>/)[1];
    assert(label.includes(`<span>${subtitles.switchLabel}</span>`));
    assert.match(label, /<input type="checkbox" role="switch" aria-controls="subtitle-translation"[^>]* checked>/);
    assert.equal(example.match(/<input\b/g).length, 1);
    const hint = example.match(/<p class="subtitle-hint">([\s\S]*?)<\/p>/)[1];
    assert.equal(hint.replace(/<\/?bdi\b[^>]*>/g, ''), subtitles.hint);
    if (code === 'ar') assert(example.includes('<bdi dir="ltr">CC</bdi>'));
    assert.doesNotMatch(example, /<kbd|<button|<video|<iframe|role="button"|cc-cue|subtitle-tools/);
  }
});

test('all static pages have complete copy, localized links and reciprocal alternates', async () => {
  const map = await read('sitemap.xml');
  const entry = await read('index.html');
  const home = entry.match(/<link rel="canonical" href="([^"]+)en\/"/)[1];
  assert(entry.includes('data-locale=""'));
  assert(!map.includes(`<loc>${home}</loc>`));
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
    assert(html.includes(`<link rel="alternate" hreflang="x-default" href="${home}en/">`));
    assert(map.includes(`<loc>${home}${path}</loc>`));
    assert.equal(html.match(/<details>/g).length, 6);
    assert(!html.includes('undefined'));
    const image = html.match(/<meta property="og:image" content="([^"]+)"/)[1];
    assert((await stat(new URL('./dist/' + image.slice(home.length), import.meta.url))).size > 0);
    const app = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
    assert.deepEqual([app['@type'], app.url, app.image], ['SoftwareApplication', home + path, image]);
    assert.equal(app.description, copy.description);
    for (const other of locales) {
      assert(html.includes(`<link rel="alternate" hreflang="${other.lang}" href="${home}${other.path}">`));
      assert(html.includes(`href="../${other.path}?lang=${other.code}"`));
    }
  }
});
