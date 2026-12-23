import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { locales } from './content.mjs';
import { header, hero } from './hero.mjs';
import { footer, sections } from './sections.mjs';

const root = new URL('../', import.meta.url);
const output = new URL('./dist/', import.meta.url);
const repo = 'https://github.com/eigenlux-ai/interline-translator';
const chromeStore = 'https://chromewebstore.google.com/detail/mcefogikngeheopmdmaapfgpnnlgcoid';
const firefoxStore = ({ firefox }) =>
  `https://addons.mozilla.org/${firefox}/firefox/addon/interline-%E8%A1%8C%E9%97%B4/`;
const escape = (text) =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const icon = (shapes, stroke = 1.75) =>
  `<svg class="icon" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${shapes}</svg>`;

const external = icon('<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/>');
const globe = icon('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>');
const check = icon('<path d="M20 6 9 17l-5-5"/>', 2.5);
const down = icon('<path d="m6 9 6 6 6-6"/>');
const captions = icon(
  '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M10 10a2.5 2.5 0 1 0 0 4m8-4a2.5 2.5 0 1 0 0 4"/>'
);

// Keep Latin shortcuts, product names and version ranges intact in right-to-left copy.
function rtlText(text) {
  return text
    .split(/([A-Za-z0-9]+(?:[ +./,-]+[A-Za-z0-9]+)*\+?)/)
    .map((part, index) => (index % 2 ? `<bdi dir="ltr">${escape(part)}</bdi>` : escape(part)))
    .join('');
}

const site = new URL(process.env.SITE_URL || 'https://eigenlux-ai.github.io/interline-translator/');
if (!['http:', 'https:'].includes(site.protocol) || site.search || site.hash) {
  throw new Error('SITE_URL must be an absolute HTTP(S) URL without a query or fragment');
}
if (!site.pathname.endsWith('/')) site.pathname += '/';
const english = locales.find((locale) => locale.code === 'en');
const canonical = (locale) => escape(new URL(locale.path, site).href);
const alternates = [...locales, { lang: 'x-default', path: english.path }].map(
  (locale) => `rel="alternate" hreflang="${locale.lang}" href="${canonical(locale)}"`
);

function sitemap() {
  const links = alternates.map((attributes) => `    <xhtml:link ${attributes}/>`).join('\n');
  const pages = locales.map((locale) => `  <url>\n    <loc>${canonical(locale)}</loc>\n${links}\n  </url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.join('\n')}
</urlset>
`;
}

// Facts only: search engines and assistants read this, visitors do not see it.
function structuredData(c, locale) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Interline',
    alternateName: '行间',
    description: c.description,
    url: new URL(locale.path, site).href,
    image: new URL(`assets/${locale.shareImage}`, site).href,
    applicationCategory: 'BrowserApplication',
    operatingSystem: 'Windows, macOS, Linux',
    softwareRequirements: 'Chrome 116+ or Firefox 140+ (desktop)',
    inLanguage: locales.map(({ lang }) => lang),
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
    license: `${repo}/blob/main/LICENSE`,
    installUrl: chromeStore,
    sameAs: [repo, chromeStore, firefoxStore(english)],
  };
  return JSON.stringify(data).replaceAll('<', '\\u003c');
}

function installButtons(c, locale, text) {
  return `<div class="button-row">
  <a class="button button-primary" href="${chromeStore}?hl=${locale.lang}"><span>${text(c.installChrome)}</span>${external}</a>
  <a class="button button-secondary" href="${firefoxStore(locale)}"><span>${text(c.installFirefox)}</span>${external}</a>
</div>
<p class="install-note">
  <span class="desktop-note">${text(c.note)}</span>
  <span class="mobile-note">${text(c.mobileNote).replaceAll('\n', '<br>')}</span>
</p>`;
}

function languagePicker(c, current, base) {
  const options = locales.map(({ code, lang, dir, name, path }) => {
    const selected = code === current.code;
    return `<a href="${base}${path}?lang=${code}" hreflang="${lang}" data-locale="${code}"${selected ? ' aria-current="page"' : ''}>
      <bdi lang="${lang}" dir="${dir}">${escape(name)}</bdi>${selected ? check : ''}
    </a>`;
  });
  return `<details class="language-switcher">
  <summary class="language" aria-label="${escape(c.nav.language)} · ${escape(current.name)}">${globe}${escape(current.name)}${down}</summary>
  <nav class="language-list" aria-label="${escape(c.nav.language)}">${options.join('\n    ')}</nav>
</details>`;
}

/** `atRoot` builds the entry page: the same content, served one folder up. */
function page(locale, c, atRoot = false) {
  const base = atRoot ? './' : '../';
  const text = locale.dir === 'rtl' ? rtlText : escape;
  const brand = `<a class="brand" href="#top" aria-label="Interline · 行间" dir="ltr">
  <img src="${base}assets/icon.png" width="36" height="36" alt="">
  <span>Interline <span class="brand-cn" lang="zh-CN">行间</span></span>
</a>`;
  const ui = {
    escape,
    text,
    base,
    locale: locale.code,
    dir: locale.dir,
    repo,
    screenshots: locale.screenshots,
    brand,
    install: installButtons(c, locale, text),
    languagePicker: languagePicker(c, locale, base),
    external,
    captions,
    check,
    down,
  };
  return `<!doctype html>
<html lang="${locale.lang}" dir="${locale.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script src="${base}language.js" data-locale="${atRoot ? '' : locale.code}" data-locales="${locales.map((entry) => entry.code).join(' ')}"></script>
<title>${escape(c.title)}</title>
<meta name="description" content="${escape(c.description)}">
<meta name="theme-color" content="#fcfaf7">
<meta property="og:type" content="website">
<meta property="og:title" content="${escape(c.title)}">
<meta property="og:description" content="${escape(c.description)}">
<meta property="og:site_name" content="Interline">
<meta property="og:image" content="${escape(new URL(`assets/${locale.shareImage}`, site).href)}">
<meta property="og:image:width" content="1400">
<meta property="og:image:height" content="560">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="${base}assets/icon.png">
<meta property="og:url" content="${canonical(locale)}">
<link rel="canonical" href="${canonical(locale)}">
${alternates.map((attributes) => `<link ${attributes}>`).join('\n')}
<link rel="sitemap" type="application/xml" href="${base}sitemap.xml">
<link rel="preload" as="image" type="image/webp" href="${base}art/interline-daybreak.webp">
<link rel="stylesheet" href="${base}style.css">
<link rel="stylesheet" href="${base}hero.css">
<script src="${base}site.js" defer></script>
<script type="application/ld+json">${structuredData(c, locale)}</script>
</head>
<body id="top">
<a class="skip-link" href="#main">${escape(c.skip)}</a>
${header(c, ui)}
<main id="main">
${hero(c, ui)}
${sections(c, ui)}
</main>
${footer(c, ui)}
</body>
</html>
`;
}

await rm(output, { recursive: true, force: true });
await mkdir(new URL('assets/', output), { recursive: true });
for (const file of ['style.css', 'hero.css', 'site.js', 'language.js']) {
  await cp(new URL(file, import.meta.url), new URL(file, output));
}
await cp(new URL('art/', import.meta.url), new URL('art/', output), { recursive: true });
await cp(new URL('public/icon/128.png', root), new URL('assets/icon.png', output));
const captures = new URL('elyx/interline/resources/assets/store/', root);
for (const locale of locales) {
  const { default: copy } = await import(`./locales/${locale.code}.mjs`);
  for (const file of locale.screenshots) {
    await cp(new URL(file, captures), new URL(`assets/${file}`, output));
  }
  await cp(new URL(`assets/store/chrome/${locale.shareImage}`, root), new URL(`assets/${locale.shareImage}`, output));
  const folder = new URL(locale.path, output);
  await mkdir(folder, { recursive: true });
  await writeFile(new URL('index.html', folder), page(locale, copy));
  if (locale === english) await writeFile(new URL('index.html', output), page(locale, copy, true));
}
await writeFile(new URL('sitemap.xml', output), sitemap());
// Proves ownership to Google Search Console; removing it revokes access to the site's search reports.
const verification = 'google2d516344e10ae7d2.html';
await writeFile(new URL(verification, output), `google-site-verification: ${verification}`);
await writeFile(new URL('.nojekyll', output), '');
console.log(`Website built: ${fileURLToPath(output)}`);
