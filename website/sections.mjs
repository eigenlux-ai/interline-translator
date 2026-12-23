// The captures are 760 × 380 views of the extension, saved at twice that size.
// Narrow screens show the part of each view that carries the example.
const mobileViews = ['24 56 490 322', '186 62 566 272', '84 6 624 352'];

function screenshot(tab, index, { screenshots, base, escape }) {
  const id = `example-image-${index}`;
  const source = `${base}assets/${screenshots[index]}`;
  return `<div class="screenshot" dir="ltr" role="img" aria-label="${escape(tab.alt)}">
    <svg class="shot-source" aria-hidden="true" width="0" height="0">
      <defs><image id="${id}" href="${escape(source)}" width="760" height="380"/></defs>
    </svg>
    <svg class="shot-desktop" viewBox="0 0 760 380"><use href="#${id}"/></svg>
    <svg class="shot-mobile" viewBox="${mobileViews[index]}"><use href="#${id}"/></svg>
  </div>`;
}

function subtitleScene(tab, { base, locale, captions, escape }) {
  const sourceLang = locale === 'en' ? 'fr' : 'en';
  return `<div class="screenshot subtitle-scene">
    <img src="${base}art/subtitle-scene.webp" width="1672" height="941" loading="lazy" alt="${escape(tab.alt)}">
    <label class="subtitle-switch">
      ${captions}<span>${escape(tab.switchLabel)}</span>
      <input type="checkbox" role="switch" aria-controls="subtitle-translation" autocomplete="off" checked>
    </label>
    <div class="subtitle-lines">
      <p lang="${sourceLang}" dir="auto">${escape(tab.source)}</p>
      <p id="subtitle-translation" dir="auto">${escape(tab.translation)}</p>
    </div>
  </div>`;
}

function exampleHint(tab, index, ui) {
  const { escape } = ui;
  if (tab.source) return `<p class="subtitle-hint">${ui.text(tab.hint)}</p>`;
  const cue =
    index === 1
      ? `<span class="selection-cue">${escape(tab.key)}</span><span aria-hidden="true">${ui.dir === 'rtl' ? '←' : '→'}</span>`
      : `<kbd dir="auto">${escape(tab.key)}</kbd>`;
  return `<div class="shortcut">${cue}<span>${escape(tab.hint)}</span></div>`;
}

function example(tab, index, screenshotNote, ui) {
  const { escape } = ui;
  const visual = tab.source ? subtitleScene(tab, ui) : screenshot(tab, index, ui);
  return `<div class="experience-panel" id="panel-${index}" role="group" aria-labelledby="tab-${index}">
    <figure>${visual}<figcaption>${escape(tab.caption ?? screenshotNote)}</figcaption></figure>
    <div class="panel-copy">
      <h3>${escape(tab.title)}</h3>
      <p>${ui.text(tab.text)}</p>
      ${exampleHint(tab, index, ui)}
    </div>
  </div>`;
}

export function sections(c, ui) {
  const { repo, install, external, escape } = ui;
  const chapter = (id, label, title) =>
    `<div class="chapter"><p class="eyebrow">${escape(label)}</p><h2 id="${id}-title">${ui.text(title)}</h2></div>`;
  const tabs = c.tabs.map(
    (tab, i) =>
      `<a class="experience-tab" id="tab-${i}" href="#panel-${i}"><span class="tab-number" aria-hidden="true">0${i + 1}</span>${escape(tab.label)}</a>`
  );
  const options = [
    ['A', c.engineBasicLabel, c.engineBasic, c.engineBasicText],
    ['B', c.engineAILabel, c.engineAI, c.engineAIText],
  ];
  const services = `<ul class="providers" lang="en"><li>OpenAI</li><li>Anthropic</li><li>Gemini</li><li>OpenRouter</li></ul>
    <p class="compatibility">${ui.text(c.compatible)}</p>`;
  return `<section class="experience container" id="experience" aria-labelledby="experience-title">
  <div class="section-heading">
    ${chapter('experience', c.experienceLabel, c.experienceTitle)}
    <p>${ui.text(c.experienceIntro)}</p>
  </div>
  <div class="experience-tabs" role="group" aria-label="${escape(c.nav.how)}">${tabs.join('')}</div>
  <div class="panels">${c.tabs.map((tab, i) => example(tab, i, c.screenshotNote, ui)).join('')}</div>
</section>
<section class="engine-section" id="engines" aria-labelledby="engine-title">
  <div class="container engine-layout">
    <div class="engine-heading">
      ${chapter('engine', c.engineLabel, c.engineTitle)}
      <p>${ui.text(c.engineText)}</p>
      <a class="text-link" href="${repo}#choose-your-translation-engine">${escape(c.source)}${external}</a>
    </div>
    <div class="engine-options">
      ${options
        .map(
          ([letter, category, title, text]) => `<article>
        <p class="option-top"><span aria-hidden="true">${letter}</span><bdi>${escape(category)}</bdi></p>
        <h3>${ui.text(title)}</h3>
        <p>${ui.text(text)}</p>
        ${letter === 'B' ? services : ''}
      </article>`
        )
        .join('')}
      <p class="engine-note">${ui.text(c.cost)}</p>
    </div>
  </div>
</section>
<section class="trust-section container" aria-labelledby="trust-title">
  ${chapter('trust', c.trustLabel, c.trustTitle)}
  <div class="trust-grid">
    ${c.trust.map(([title, text]) => `<article><h3>${ui.text(title)}</h3><p>${ui.text(text)}</p></article>`).join('')}
  </div>
  <a class="text-link" href="${repo}/blob/main/PRIVACY.md">${escape(c.privacy)}${external}</a>
</section>
<section class="faq-section container" id="faq" aria-labelledby="faq-title">
  ${chapter('faq', c.faqLabel, c.faqTitle)}
  <div class="faq-list">
    ${c.faqs.map(([question, answer]) => `<details><summary><span>${ui.text(question)}</span><span class="faq-plus" aria-hidden="true"></span></summary><div class="faq-answer"><p>${ui.text(answer)}</p></div></details>`).join('')}
  </div>
</section>
<section class="closing" aria-labelledby="install-title">
  <div class="container">
    ${chapter('install', 'INTERLINE · 行间', c.closing)}
    <p class="closing-intro">${ui.text(c.closingText)}</p>
    ${install}
  </div>
</section>`;
}

export function footer(c, { brand, repo, external, escape }) {
  const links = ['', '/issues', '/blob/main/PRIVACY.md'];
  return `<footer class="footer">
  <div class="container">
    <div>${brand}<p>${escape(c.footerTag)}</p></div>
    <div class="footer-links">
      ${c.footer.map((label, i) => `<a href="${repo}${links[i]}">${escape(label)}${external}</a>`).join('')}
      <span>${escape(c.license)}</span>
    </div>
  </div>
</footer>`;
}
