// The store images include marketing copy. Crop only the 1280 × 800 product views.
function storeViews(id, index, assetLocale) {
  const crop = (x, y, width, height, imageWidth, left, top) =>
    `<svg x="${x}" y="${y}" width="${width}" height="${height}" overflow="hidden">
      <use href="#${id}" transform="translate(${left} ${top}) scale(${imageWidth / 1280})"/>
    </svg>`;

  const [height, width, left, top] = [
    [373, 834.027, -59.294, -112.072],
    [356, 1077.895, -76.632, -140.632],
    [449, 1207.864, -90.59, -214.207],
  ][index];

  const en = assetLocale === 'global';
  let mobile;
  if (index === 0 && (assetLocale === 'ja' || assetLocale === 'ko')) {
    // Keep the first complete sentence and translation, ending before the next sentence.
    mobile = `<svg class="shot-mobile" viewBox="0 0 356 96">
      <rect width="356" height="96" fill="#fffdf8"/>
      ${crop(18, 18, 278, 24, 998.4, -101.4, -343.98)}
      ${crop(18, 54, assetLocale === 'ja' ? 320 : 272, 24, 998.4, -101.4, -393.12)}
    </svg>`;
  } else if (index === 0) {
    const widths = en ? [316.23, 308.76, 278.05, 307.1] : [294.65, 234.06, 265.6, 205.84];
    const rows = [-366.03, -418.32, -479.74, -532.03];
    mobile = `<svg class="shot-mobile" viewBox="0 0 356 156">
      <rect width="356" height="156" fill="#fffdf8"/>
      ${rows.map((offset, i) => crop(18, [18, 46, 86, 114][i], widths[i], 24, 1062.4, -107.9, offset)).join('')}
    </svg>`;
  } else if (index === 1) {
    const y = en ? 51 : 52;
    const cardHeight = en || assetLocale === 'ja' ? 108 : 83;
    const card = `x="18" y="${y}" width="320" height="${cardHeight}" rx="6"`;
    mobile = `<svg class="shot-mobile" viewBox="0 0 356 ${y + cardHeight + 18}">
      ${en ? crop(18, 18, 320, 21, 867.797, -88.814, -204.068) : crop(18, 18, 320, 22, 908.204, -92.949, -213.57)}
      <clipPath id="${id}-clip"><rect ${card}/></clipPath>
      <g clip-path="url(#${id}-clip)">
        ${crop(18, y, 320, cardHeight, 1222.687, en ? -578.866 : -556.896, -320.955)}
      </g>
      <rect ${card} fill="none" stroke="var(--line)"/>
    </svg>`;
  } else {
    // The Japanese example needs extra room before the field's right border.
    const field = assetLocale === 'ja' ? 350 : 330;
    mobile = `<svg class="shot-mobile" viewBox="0 0 ${field + 26} 236">
      ${crop(0, 0, field, 236, 800, -66.25, -205)}
      ${crop(field, 0, 26, 236, 800, -503.75, -205)}
    </svg>`;
  }

  return `<svg class="shot-desktop" viewBox="0 0 720 ${height}">
      ${crop(0, 0, 720, height, width, left, top)}
    </svg>
    ${mobile}`;
}

// The eight website captures are unframed 1120 × 600 views of the extension.
function websiteViews(id, index) {
  const [desktop, mobile] = [['0 0 648 402', '32 115 495 184'], ['0 54 452 300', '32 118 390 228'], ['0 0 942 436']][
    index
  ];
  // On narrow screens stack the original draft above the translated field and Undo.
  const narrow = mobile
    ? `<svg class="shot-mobile" viewBox="${mobile}"><use href="#${id}"/></svg>`
    : `<svg class="shot-mobile" viewBox="0 0 356 258">
      <rect width="356" height="258" fill="#fffdf8"/>
      <svg x="18" y="18" width="256" height="114" viewBox="646 192 256 114"><use href="#${id}"/></svg>
      <svg y="130" width="356" height="128" viewBox="24 164 584 210"><use href="#${id}"/></svg>
    </svg>`;
  return `<svg class="shot-desktop" viewBox="${desktop}"><use href="#${id}"/></svg>
    ${narrow}`;
}

function screenshot(tab, index, { store, screenshots, base, escape }) {
  const id = `example-image-${index}`;
  const source = `${base}assets/${screenshots[index]}`;
  const [width, height] = store ? [1280, 800] : [1120, 600];
  return `<div class="screenshot" dir="ltr" role="img" aria-label="${escape(tab.alt)}">
    <svg class="shot-source" aria-hidden="true" width="0" height="0">
      <defs><image id="${id}" href="${escape(source)}" width="${width}" height="${height}"/></defs>
    </svg>
    ${store ? storeViews(id, index, store) : websiteViews(id, index)}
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
