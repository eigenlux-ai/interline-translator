// This order is also the reading order in the language picker.
// Keep website builds self-contained. CI checks the product's locale declarations separately.
export const locales = [
  { code: 'zh', name: '简体中文', lang: 'zh-CN', assets: 'zh_CN' },
  { code: 'zh-TW', name: '繁體中文' },
  { code: 'en', name: 'English', firefox: 'en-US', assets: 'global' },
  { code: 'ja', name: '日本語', assets: 'ja' },
  { code: 'ko', name: '한국어', assets: 'ko' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
  { code: 'es', name: 'Español', firefox: 'es-ES' },
  { code: 'ru', name: 'Русский' },
  { code: 'pt', name: 'Português', firefox: 'pt-BR' },
  { code: 'it', name: 'Italiano' },
  { code: 'ar', name: 'العربية', dir: 'rtl' },
].map(({ code, name, lang = code, firefox = lang, dir = 'ltr', assets }) => ({
  code,
  name,
  lang,
  dir,
  firefox,
  store: assets,
  shareImage: `${assets ?? 'global'}/promo-marquee.png`,
  screenshots: ['screenshot-1-bilingual', 'screenshot-2-selection', 'screenshot-4-input-translation'].map((name) =>
    assets ? `${assets}/${name}.png` : `${code}/${name}.webp`
  ),
  path: `${lang}/`,
}));
