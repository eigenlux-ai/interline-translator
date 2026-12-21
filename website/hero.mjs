function copy(escape, wide, narrow) {
  if (!narrow || wide === narrow) return escape(wide);
  return `<span class="hero-wide">${escape(wide)}</span><span class="hero-narrow">${escape(narrow)}</span>`;
}

export function header(c, ui) {
  const { escape } = ui;
  const { nav } = c;
  return `<header class="header">
  <div class="container header-inner">
    ${ui.brand}
    <nav class="site-nav" aria-label="${escape(nav.label)}">
      <a href="#experience">${escape(nav.how)}</a>
      <a href="#engines">${escape(nav.engines)}</a>
      <a href="#faq">${escape(nav.faq)}</a>
    </nav>
    <div class="header-actions">
      ${ui.languagePicker}
      <a class="header-github" dir="ltr" href="${ui.repo}">${escape(nav.repo)}${ui.external}</a>
    </div>
  </div>
</header>`;
}

const languages = `<div class="hero-languages" aria-hidden="true" dir="ltr">
  <span lang="fr">Entre les lignes</span>
  <span lang="en">Interline</span>
  <span lang="ar" dir="rtl">بين السطور</span>
  <span lang="ko">행간에</span>
  <span lang="zh-CN">行间</span>
  <span lang="es">Entre líneas</span>
</div>`;

function sample(s, ui) {
  const { escape } = ui;
  const source = escape(s.sourceLang);
  return `<figure class="hero-sample">
    <figcaption class="sample-heading">
      <span>${escape(s.name)}</span>
      <span class="sample-mode"><img src="${ui.base}assets/icon.png" width="24" height="24" alt="">${escape(s.mode)}</span>
      <span>${escape(s.series)}</span>
    </figcaption>
    <p class="sample-title" dir="ltr" lang="${source}">${escape(s.title)}</p>
    <p class="sample-original" dir="ltr" lang="${source}">${copy(escape, s.original, s.mobileOriginal)}</p>
    <p class="sample-translation">${copy(ui.text, s.translation, s.mobileTranslation)}</p>
  </figure>`;
}

export function hero(c, ui) {
  const { escape } = ui;
  const h = c.hero;
  const benefits = h.benefits
    .map((text, i) => `<div class="hero-benefit">${ui.check}${copy(ui.text, text, h.mobileBenefits[i])}</div>`)
    .join('\n    ');
  return `<section class="hero" aria-labelledby="hero-title">
  <div class="hero-content">
    <p class="eyebrow">${escape(h.eyebrow)}</p>
    <h1 id="hero-title">${escape(h.title)}${['zh', 'zh-TW', 'ja'].includes(ui.locale) ? '' : ' '}<em>${escape(h.emphasis)}</em></h1>
    <p class="hero-intro">${copy(ui.text, h.intro, h.mobileIntro)}</p>
    <div class="hero-install">${ui.install}</div>
    ${sample(h.sample, ui)}
  </div>
  ${languages}
  <div class="container benefit-strip">
    ${benefits}
    <div class="hero-links">
      <a href="${ui.repo}">${escape(c.source)}${ui.external}</a>
      <a href="#experience">${escape(h.explore)}${ui.down}</a>
    </div>
  </div>
</section>`;
}
