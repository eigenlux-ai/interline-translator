// This order is also the reading order in the language picker.
// Keep website builds self-contained. CI checks the product's locale declarations separately.
export const locales = [
  { code: 'zh', name: '简体中文', lang: 'zh-CN', assets: 'zh_CN' },
  { code: 'zh-TW', name: '繁體中文', assets: 'zh_TW' },
  { code: 'en', name: 'English', firefox: 'en-US', assets: 'global' },
  { code: 'ja', name: '日本語' },
  { code: 'ko', name: '한국어' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
  { code: 'es', name: 'Español', firefox: 'es-ES' },
  { code: 'ru', name: 'Русский' },
  { code: 'pt', name: 'Português', firefox: 'pt-BR' },
  { code: 'it', name: 'Italiano' },
  { code: 'ar', name: 'العربية', dir: 'rtl' },
].map(({ code, name, lang = code, firefox = lang, dir = 'ltr', assets = code }) => ({
  code,
  name,
  lang,
  dir,
  firefox,
  shareImage: `${assets}/promo-marquee.jpg`,
  screenshots: ['article', 'selection', 'reply'].map((name) => `${assets}/${name}.webp`),
  path: `${lang}/`,
}));
