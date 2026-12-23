<p align="center" dir="ltr">
  <a href="./README.zh-CN.md">简体中文</a> ·
  <strong>繁體中文</strong> ·
  <a href="./README.md">English</a> ·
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

# 行間 · Interline

行間是適用於 Chrome 與 Firefox 的開源翻譯擴充功能，會將譯文排在每段原文下方。你也可以選取片語查詢、在送出前翻譯草稿，或觀看雙語字幕的 YouTube 影片。

**[加到 Chrome](https://chromewebstore.google.com/detail/mcefogikngeheopmdmaapfgpnnlgcoid?hl=zh-TW)** · **[加到 Firefox](https://addons.mozilla.org/zh-TW/firefox/addon/interline-%E8%A1%8C%E9%97%B4/)** · [官網](https://eigenlux-ai.github.io/interline-translator/zh-TW/?lang=zh-TW) · [原始碼](https://github.com/eigenlux-ai/interline-translator)

Chrome 116+ · Firefox 140+ (電腦版) · [MIT 授權條款](./LICENSE)

## 開始使用

點選瀏覽器工具列上的行間圖示，選好目標語言和翻譯引擎。開啟一篇外文文章，按 **Alt+T** 即可翻譯，也可以使用浮動按鈕或右鍵選單。內建的 Google 翻譯需要連線，不需 API 金鑰。

![行間實際介面：原文段落下方逐段顯示譯文](./assets/store/chrome/zh_TW/screenshot-1-read.jpg)

## 四種翻譯方式

| 查看範例                                                                                         | 操作方式                                                                                                       |
| ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| [網頁翻譯](https://eigenlux-ai.github.io/interline-translator/zh-TW/?lang=zh-TW#panel-0)         | 在雙語對照、僅譯文與僅原文模式之間切換，不需重新翻譯頁面。提供 10 種譯文樣式，也可更換字型或切換為深色模式。   |
| [選取翻譯](https://eigenlux-ai.github.io/interline-translator/zh-TW/?lang=zh-TW#panel-1)         | 選取片語後點選翻譯圖示，即可檢視、複製或朗讀譯文。部分 AI 引擎還能依上下文解釋詞彙。                           |
| [輸入框翻譯](https://eigenlux-ai.github.io/interline-translator/zh-TW/?lang=zh-TW#panel-2)       | 確認已開啟**設定 → 一般 → 輸入框翻譯**。寫好草稿後，快速**連按三次空白鍵**，譯文就會取代原文。幾秒內可以復原。 |
| [YouTube 雙語字幕](https://eigenlux-ai.github.io/interline-translator/zh-TW/?lang=zh-TW#panel-3) | 點選播放器中行間的 **CC** 按鈕，即可為本次播放開啟字幕翻譯。旁邊的設定按鈕可調整顯示方式、目標語言與翻譯引擎。 |

寫作和閱讀可以分別設定目標語言。你可以把快速鍵改成連按 2–5 次空白鍵。若只想將這則回覆譯成英文，在開頭加上 `/en` 或 `en:` 即可。

`chrome://extensions` 與 `about:addons` 等瀏覽器內部頁面會封鎖擴充功能。部分網站與編輯器也會限制翻譯。

**截圖** · [選取翻譯卡片](./assets/store/chrome/zh_TW/screenshot-2-select.jpg) · [輸入框翻譯](./assets/store/chrome/zh_TW/screenshot-3-reply.jpg)

## YouTube 字幕

行間會使用現有的字幕，適用於影片、Shorts、嵌入播放器與直播（含 DVR）。它可以優先採用目標語言已有的人工字幕，不會將音訊轉成文字。自動翻譯字幕預設關閉，且與網頁翻譯各自獨立。

如果影片字幕有時間碼，翻譯卻跟不上播放進度，請點選**暫停並緩衝**，讓行間先翻譯接下來的幾句。等你點選**繼續播放**，影片才會繼續播放。觀看直播時，可以試試回應較快的引擎。

你可以在**設定 → 影片字幕**中調整外觀、設定請求上限或匯出診斷資料，並在**設定 → 快取**中清除字幕譯文。

[試試字幕開關](https://eigenlux-ai.github.io/interline-translator/zh-TW/?lang=zh-TW#panel-3) · 示範畫面由 AI 生成，字幕採用範例文字。

## 選擇翻譯引擎

除了內建的 Google 翻譯，也可以串接 **OpenAI、Anthropic、Google Gemini、OpenRouter**，以及其他與 OpenAI 或 Anthropic API 相容的服務。設定好相容的端點後，還可以使用 Ollama 等本機服務。服務商可能會依用量收費或限制使用額度。

使用 AI 引擎時，可以調整語氣、編輯提示詞，並用術語表統一譯法。你可以設定網站規則，自動翻譯或略過指定網站。介面支援 12 種語言，包括由右至左排版的阿拉伯文。介面語言和閱讀語言可以分開設定。

## 行間如何處理資料

- 行間沒有帳號系統、使用分析、遙測或翻譯中繼服務。瀏覽器會將文字直接傳送給你選擇的服務商，使用內建引擎時接收方為 Google。請求中可能包含草稿、字幕以及驗證身分所需的憑證。
- AI 請求可能包含頁面標題、相鄰文字和符合的術語。開啟**參考頁面上下文**後，行間還會傳送頁面開頭最多 8,000 個字元，其中可能包含你尚未捲動到的內容。
- 設定、API 金鑰與翻譯快取都儲存在本機。預設匯出的備份不包含 API 金鑰、自訂請求標頭與端點查詢字串。若另外確認匯出這些項目，它們會以明文保存。請妥善保管備份檔案。

[隱私權政策](./PRIVACY.md)

## 從原始碼建置

需要 Git、Node.js 22.12+ 與 pnpm 10.7.1。

```sh
git clone https://github.com/eigenlux-ai/interline-translator.git
cd interline-translator
pnpm install --frozen-lockfile
```

- **Chrome** — 執行 `pnpm build`。前往 `chrome://extensions`，啟用開發人員模式，再將 `.output/chrome-mv3/` 載入為未封裝擴充功能。
- **Firefox** — 執行 `pnpm build:firefox`。開啟 `about:debugging#/runtime/this-firefox`，將 `.output/firefox-mv3/manifest.json` 載入為暫時附加元件。

## 開發

行間使用 WXT、React、Mantine 與 TypeScript 開發，以 [aie-wxt-mantine-surface-template](https://github.com/AIE-Templates/aie-wxt-mantine-surface-template) 為基礎建置。

| WXT          | Chrome       | Firefox              |
| ------------ | ------------ | -------------------- |
| 開發 (HMR)   | `pnpm dev`   | `pnpm dev:firefox`   |
| 從原始碼建置 | `pnpm build` | `pnpm build:firefox` |
| ZIP          | `pnpm zip`   | `pnpm zip:firefox`   |

```sh
pnpm compile
pnpm lint
pnpm test
```

[參與貢獻](./CONTRIBUTING.md) · [網站指南](./website/README.md) · [商店素材](./assets/store/README.md)

[回報錯誤](https://github.com/eigenlux-ai/interline-translator/issues/new?template=bug_report.yml) · [提出功能建議](https://github.com/eigenlux-ai/interline-translator/issues/new?template=feature_request.yml) · [Pull requests](https://github.com/eigenlux-ai/interline-translator/pulls)

回報時請附上瀏覽器版本與重現步驟。請勿在公開 Issue 中包含 API 金鑰、私密頁面內容或備份檔案。
