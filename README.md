<p align="center" dir="ltr">
  <a href="./README.zh-CN.md">简体中文</a> ·
  <a href="./README.zh-TW.md">繁體中文</a> ·
  <strong>English</strong> ·
  <a href="./README.ja.md">日本語</a> ·
  <a href="./README.ko.md">한국어</a> ·
  <a href="./README.fr.md">Français</a> ·
  <a href="./README.de.md">Deutsch</a> ·
  <a href="./README.es.md">Español</a> ·
  <a href="./README.ru.md">Русский</a> ·
  <a href="./README.pt.md">Português</a> ·
  <a href="./README.it.md">Italiano</a> ·
  <a href="./README.ar.md">العربية</a>
</p>

# Interline · 行间

Interline is an open-source extension for Chrome and Firefox that places each translation directly below the original paragraph. You can also look up a phrase, translate a draft before sending it, or watch YouTube with bilingual subtitles.

**[Add to Chrome](https://chromewebstore.google.com/detail/mcefogikngeheopmdmaapfgpnnlgcoid?hl=en)** · **[Add to Firefox](https://addons.mozilla.org/en-US/firefox/addon/interline-%E8%A1%8C%E9%97%B4/)** · [Website](https://eigenlux-ai.github.io/interline-translator/en/?lang=en) · [Source code](https://github.com/eigenlux-ai/interline-translator)

Chrome 116+ · Firefox 140+ (desktop) · [MIT License](./LICENSE)

## Get started

Click the Interline icon in your browser toolbar to choose a target language and translation engine. Open an article and press **Alt+T**. You can also use the floating button or the right-click menu. The built-in Google Translate engine works online without an API key.

![Actual Interline interface with French paragraphs and their English translations](./assets/store/chrome/global/screenshot-1-read.jpg)

## Four ways to translate

| See an example                                                                              | How to use it                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Web pages](https://eigenlux-ai.github.io/interline-translator/en/?lang=en#panel-0)         | Switch between bilingual, translation-only, and original-only views without translating the page again. Choose from 10 styles, change the font, or switch to dark mode.                    |
| [Selected text](https://eigenlux-ai.github.io/interline-translator/en/?lang=en#panel-1)     | Select a phrase and click the translation icon to read, copy, or listen to the translation. Some AI engines also explain words in context.                                                 |
| [Text fields](https://eigenlux-ai.github.io/interline-translator/en/?lang=en#panel-2)       | Make sure **Settings → General → Input-box translation** is on. Type a draft, then quickly press **Space three times** to replace it with the translation. You have a few seconds to undo. |
| [YouTube subtitles](https://eigenlux-ai.github.io/interline-translator/en/?lang=en#panel-3) | Click Interline’s **CC** button in the player to translate captions for the current playback. Use the adjacent settings button to change the display, language, or engine.                 |

Your writing language can differ from your reading language. You can change the trigger to 2–5 consecutive spaces, or prefix a draft with `/en` or `en:` to translate just that draft into English.

Browser pages such as `chrome://extensions` and `about:addons` block extensions. Some websites and editors also restrict translation.

**Screenshots** · [Selection card](./assets/store/chrome/global/screenshot-2-select.jpg) · [Draft translation](./assets/store/chrome/global/screenshot-3-reply.jpg) · [Translation engines](./assets/store/chrome/global/screenshot-5-engines.jpg)

## YouTube subtitles

Interline translates existing captions on YouTube videos, Shorts, embedded players, and live streams including DVR playback. When human-written captions are available in your language, you can give them priority. Interline doesn’t transcribe audio. Automatic subtitle translation is off by default and works independently of page translation.

If translation falls behind on a video with timed captions, select **Pause and buffer** to translate upcoming lines. Playback stays paused until you select **Continue playing**. For live captions, try a faster engine.

Adjust appearance and request limits or export diagnostics in **Settings → Video subtitles**. Clear subtitle translations in **Settings → Cache**.

[Try the subtitle switch](https://eigenlux-ai.github.io/interline-translator/en/?lang=en#panel-3) · The demo pairs sample captions with an AI-generated scene.

## Choose your translation engine

Use Google Translate or connect **OpenAI, Anthropic, Google Gemini, or OpenRouter**. You can also use a service with an OpenAI- or Anthropic-compatible API, including a local server such as Ollama. Providers may charge for usage or set quotas.

With an AI engine, you can adjust the tone, edit prompts, and keep terminology consistent with a glossary. Site rules let you translate matching sites automatically or skip them. The interface supports 12 languages, including right-to-left Arabic, and can be set independently of your reading language.

## How your data is handled

- Interline requires no account and has no analytics, telemetry, or translation relay. Your browser sends text directly to the provider you choose. With the built-in engine, that’s Google. Requests can include drafts, captions, and any credentials needed for authentication.
- AI requests can include the page title, nearby text, and matching glossary entries. If you enable **Use page context**, the provider also receives up to the first 8,000 characters of the page, including text you haven’t scrolled to.
- Interline stores settings, API keys, and cached translations locally in your browser. By default, backups omit API keys, custom headers, and endpoint query strings. If you choose to include them, you’ll need to confirm a separate export that saves them in plain text. Keep backups private.

[Privacy policy](./PRIVACY.md)

## Build from source

You’ll need Git, Node.js 22.12+, and pnpm 10.7.1.

```sh
git clone https://github.com/eigenlux-ai/interline-translator.git
cd interline-translator
pnpm install --frozen-lockfile
```

- **Chrome** — Run `pnpm build`. Open `chrome://extensions`, turn on Developer mode, and load `.output/chrome-mv3/` as an unpacked extension.
- **Firefox** — Run `pnpm build:firefox`. Open `about:debugging#/runtime/this-firefox` and load `.output/firefox-mv3/manifest.json` as a temporary add-on.

## Development

Interline uses WXT, React, Mantine, and TypeScript. The project started from [aie-wxt-mantine-surface-template](https://github.com/AIE-Templates/aie-wxt-mantine-surface-template).

| WXT               | Chrome       | Firefox              |
| ----------------- | ------------ | -------------------- |
| Development (HMR) | `pnpm dev`   | `pnpm dev:firefox`   |
| Build from source | `pnpm build` | `pnpm build:firefox` |
| ZIP               | `pnpm zip`   | `pnpm zip:firefox`   |

```sh
pnpm compile
pnpm lint
pnpm test
```

[Contributing](./CONTRIBUTING.md) · [Website guide](./website/README.md) · [Store assets](./assets/store/README.md)

[Report a bug](https://github.com/eigenlux-ai/interline-translator/issues/new?template=bug_report.yml) · [Request a feature](https://github.com/eigenlux-ai/interline-translator/issues/new?template=feature_request.yml) · [Pull requests](https://github.com/eigenlux-ai/interline-translator/pulls)

Include your browser version and steps to reproduce the issue. Keep API keys, private page content, and backups out of public issues.
