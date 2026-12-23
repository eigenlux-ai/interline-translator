# Interline website

The website builds 12 complete static pages with Node.js 22+ and no dependency installation. It uses local artwork, the brand icon and screenshots of Interline. It runs without the browser extension, third-party fonts or analytics.

## Build, test and preview

Run these commands from the repository root.

```sh
node website/build.mjs
node --test website/website.test.mjs
node website/preview.mjs
```

The build and preview commands are also available as `pnpm site:build` and `pnpm site:preview`. Open the printed URL, normally `http://127.0.0.1:4173`. Use `SITE_PORT=4174` if that port is occupied. Rebuild and refresh after changes.

## Language routes

The pages use `zh-CN/`, `zh-TW/`, `en/`, `ja/`, `ko/`, `fr/`, `de/`, `es/`, `ru/`, `pt/`, `it/` and `ar/`.

- A supported `?lang=` parameter selects that language and saves it in localStorage under the site's base path. Existing `?lang=zh` and `?lang=en` links still work. A blocked storage API prevents persistence only.
- Dedicated paths such as `fr/` open directly. The root is an entry point, not a page of its own: it carries the English page with `en/` as its canonical URL, so without JavaScript it still reads. There, `language.js` checks the saved choice, then browser preferences in order, falling back to English. Automatic detection leaves saved preferences unchanged.
- Region tags match by language. Chinese uses the script when present, with `Hant` selecting Traditional Chinese. Without a script, `TW`, `HK` and `MO` select Traditional Chinese. Other Chinese tags select Simplified Chinese.
- Redirects and language switches preserve other query parameters and the fragment. The language picker supports Tab, arrow keys, Home, End and Escape. Arrow keys follow the visual direction in Arabic.
- Without JavaScript the language picker still uses native links, all examples are visible and the FAQ opens with native disclosure controls. Automatic language selection requires JavaScript.

## Content and screenshots

- `content.mjs` lists routes, picker order, store locales and screenshot paths. Each `locales/<code>.mjs` exports the page copy, including mobile variants and image descriptions. Use `locales/en.mjs` as the schema.
- `build.mjs` assembles the pages, install links, alternate language links, share images, structured data and sitemap. `hero.mjs` and `hero.css` define the header and opening section. `sections.mjs` and `style.css` cover the examples, remaining sections and shared styles. `site.js` enhances the picker and example tabs.
- The four screenshot sets in `../assets/store/chrome/{zh_CN,global,ja,ko}/` come from the store asset workflow. Each image is 1280 × 800 pixels.
- The other eight sets in `screenshots/<code>/` are lossless WebP captures of Interline 1.3.1 in an isolated Chrome profile. A local adapter supplied sample translations on a fictional page with no personal data. These examples illustrate the interface and do not measure live translation quality. Keep the 1120 × 600 frame when refreshing them.
- `sections.mjs` defines desktop and mobile SVG crops for the first three examples. Check each capture at both widths after replacing screenshots.
- The fourth example (`#panel-3`) demonstrates bilingual subtitles with local artwork and selectable text. A native checkbox labeled by `tabs[3].switchLabel` toggles the translation using CSS, including when JavaScript is disabled. Both lines are shown by default. The choice survives tab changes on the page and is never written to storage. There is no video embed.
- Each locale's `tabs[3]` provides the original, translation, image description, caption requirement and AI-generated scene disclosure. Check the switch with Space and touch, including with long translations, reduced motion and right-to-left text.
- `art/subtitle-scene.webp` is a full-frame copy of `../assets/store/chrome/source/subtitle-scene.png` encoded once with `cwebp -q 88 -m 6`. The build copies the artwork from `art/` and needs neither an image encoder nor Elyx.

## GitHub Pages

The default public URL is `https://eigenlux-ai.github.io/interline-translator/`. Set the repository Actions variable `SITE_URL` for a different domain or base path, or pass it locally as `SITE_URL=https://example.org/project/ node website/build.mjs`. Use an absolute HTTP(S) URL without a query string or fragment. This sets canonical, Open Graph, alternate language and sitemap URLs. Stylesheets, scripts, images and picker links stay relative.

In **Settings → Pages → Build and deployment → Source**, select **GitHub Actions**. Run **Actions → Deploy website to GitHub Pages** on `main` for the first deployment. The workflow builds relevant pull requests and deploys relevant pushes to `main`. Only the generated, Git-ignored `website/dist/` directory is published. Check the deployment URL in the workflow or in Pages settings.

A separate CI step runs `node --experimental-strip-types website/check-locales.mjs` on a full checkout with Node.js 22.6 or newer. It compares the website's languages, order, base locale and text directions with `project.inlang/settings.json` and `src/data/models/lang.ts`. Update the registry, locale files and screenshots together when the extension adds a language.
