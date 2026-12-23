/** Store locale folders. `context` selects the language in Elyx (Simplified Chinese is its default). */
export const locales = {
  global: { context: 'en', manifest: 'en' },
  zh_CN: { manifest: 'zh_CN' },
  zh_TW: { context: 'zh-TW', manifest: 'zh_TW' },
  ja: { context: 'ja', manifest: 'ja' },
  ko: { context: 'ko', manifest: 'ko' },
  fr: { context: 'fr', manifest: 'fr' },
  de: { context: 'de', manifest: 'de' },
  es: { context: 'es', manifest: 'es' },
  ru: { context: 'ru', manifest: 'ru' },
  pt: { context: 'pt', manifest: 'pt_BR' },
  it: { context: 'it', manifest: 'it' },
  ar: { context: 'ar', manifest: 'ar' },
};

/** Upload order. */
export const images = [
  { layer: 'StoreRead', file: 'screenshot-1-read.jpg', size: [1280, 800] },
  { layer: 'StoreSelection', file: 'screenshot-2-select.jpg', size: [1280, 800] },
  { layer: 'StoreReply', file: 'screenshot-3-reply.jpg', size: [1280, 800] },
  { layer: 'StoreVideo', file: 'screenshot-4-youtube.jpg', size: [1280, 800] },
  { layer: 'StoreEngines', file: 'screenshot-5-engines.jpg', size: [1280, 800] },
  { layer: 'StoreTile', file: 'promo-small.jpg', size: [440, 280] },
  { layer: 'StoreBanner', file: 'promo-marquee.jpg', size: [1400, 560] },
];

/** GitHub social preview, in English only. Upload it under Settings > General > Social preview. */
export const socialPreview = { layer: 'StoreSocial', file: 'social-preview.jpg', size: [1280, 640] };
