// Run before paint. A dedicated locale URL is an explicit destination, while
// the root also serves as the entry point for browser language negotiation.
(() => {
  const script = document.currentScript;
  const root = new URL('./', script.src);
  const storageKey = `interline:website-language:${root.pathname}`;
  const current = script.dataset.locale;
  const supported = new Set(script.dataset.locales.split(' '));

  function resolveLocale(value) {
    if (!value) return;
    try {
      const { language, region, script } = new Intl.Locale(value.replaceAll('_', '-'));
      if (language === 'zh') {
        const traditional = script ? script === 'Hant' : ['TW', 'HK', 'MO'].includes(region);
        return traditional ? 'zh-TW' : 'zh';
      }
      if (supported.has(language)) return language;
    } catch {
      // Ignore invalid language tags and continue with the next preference.
    }
  }

  const url = new URL(window.location.href);
  const explicit = resolveLocale(url.searchParams.get('lang'));
  let preferred = explicit;
  if (explicit) {
    try {
      window.localStorage.setItem(storageKey, explicit);
    } catch {
      // The query parameter still selects the language when storage is blocked.
    }
  } else if (current === 'zh') {
    try {
      preferred = resolveLocale(window.localStorage.getItem(storageKey));
    } catch {
      // Browser preferences work even when storage is disabled.
    }
    if (!preferred) {
      const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
      preferred = languages.map(resolveLocale).find(Boolean) || 'en';
    }
  }

  if (preferred && preferred !== current) {
    const target = new URL(preferred === 'zh' ? './' : `${preferred}/`, root);
    target.search = url.search;
    target.hash = url.hash;
    window.location.replace(target.href);
  }
})();
