<p align="center" dir="ltr">
  <strong>简体中文</strong> ·
  <a href="./README.zh-TW.md">繁體中文</a> ·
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

# 行间 · Interline

行间是一款开源的 Chrome 和 Firefox 翻译扩展。阅读网页时，译文排在每段原文下方。你也可以划词查句，在输入框里翻译写好的回复，或看带双语字幕的 YouTube 视频。

**[安装到 Chrome](https://chromewebstore.google.com/detail/mcefogikngeheopmdmaapfgpnnlgcoid?hl=zh-CN)** · **[安装到 Firefox](https://addons.mozilla.org/zh-CN/firefox/addon/interline-%E8%A1%8C%E9%97%B4/)** · [官网](https://eigenlux-ai.github.io/interline-translator/zh-CN/?lang=zh) · [源代码](https://github.com/eigenlux-ai/interline-translator)

Chrome 116+ · Firefox 140+ (桌面版) · [MIT License](./LICENSE)

## 开始使用

点击浏览器工具栏里的行间图标，选好目标语言和翻译引擎。打开一篇外文文章，按 **Alt+T** 即可翻译，也可以用悬浮按钮或右键菜单。内置的 Google 翻译需要联网，无需 API 密钥。

![行间实际界面：英文文章与中文译文逐段相邻显示](./assets/store/chrome/zh_CN/screenshot-1-bilingual.png)

## 四种翻译方式

| 查看演示                                                                                      | 操作方法                                                                                                       |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| [网页翻译](https://eigenlux-ai.github.io/interline-translator/zh-CN/?lang=zh#panel-0)         | 翻译后可以随时切换双语对照、仅译文和仅原文，无需再次请求翻译。可选 10 种译文样式，也能更换字体、开启深色模式。 |
| [划词翻译](https://eigenlux-ai.github.io/interline-translator/zh-CN/?lang=zh#panel-1)         | 选中词句后点击翻译图标，即可查看、复制或朗读译文。部分 AI 引擎还能结合上下文解释词义。                         |
| [输入框翻译](https://eigenlux-ai.github.io/interline-translator/zh-CN/?lang=zh#panel-2)       | 确认已开启**设置 → 通用 → 输入框翻译**。写好草稿，快速**连按三次空格**，译文就会替换原文。几秒内可以撤销。     |
| [YouTube 双语字幕](https://eigenlux-ai.github.io/interline-translator/zh-CN/?lang=zh#panel-3) | 点击播放器中行间的 **CC** 按钮，即可为本次播放开启字幕翻译。旁边的设置按钮可调整显示方式、目标语言和翻译引擎。 |

写作和阅读可以分别设置目标语言。你可以把快捷键改为连按 2–5 次空格。如果只想把这条回复译成英语，在开头加上 `/en` 或 `en:` 即可。

`chrome://extensions` 和 `about:addons` 等浏览器内部页面会限制扩展运行。部分网站和编辑器也会限制翻译。

**截图** · [划词卡片](./assets/store/chrome/zh_CN/screenshot-2-selection.png) · [输入框翻译](./assets/store/chrome/zh_CN/screenshot-4-input-translation.png) · [阅读设置](./assets/store/chrome/zh_CN/screenshot-3-settings.png)

## YouTube 字幕

行间翻译 YouTube 已有的字幕，支持普通视频、Shorts、嵌入式播放器和直播（含 DVR），也可优先使用目标语言的人工字幕。行间不会把音频转写成字幕。字幕自动翻译默认关闭，与网页翻译分开设置。

视频字幕带时间轴时，如果翻译跟不上播放，点击**暂停并缓冲**就能提前翻译后面的几句。准备好后，点击**继续播放**，视频才会恢复播放。看直播时，可以试试响应更快的引擎。

在**设置 → 视频字幕**里可以调整字幕外观、设置请求上限或导出诊断信息。要清除已缓存的字幕译文，请打开**设置 → 缓存**。

[试试字幕开关](https://eigenlux-ai.github.io/interline-translator/zh-CN/?lang=zh#panel-3) · 演示中的画面由 AI 生成，字幕为示例文本。

## 选择翻译引擎

除了内置的 Google 翻译，你还可以接入 **OpenAI、Anthropic、Google Gemini、OpenRouter**，以及其他兼容 OpenAI 或 Anthropic API 的服务。配置好兼容接口后，也可以使用 Ollama 等本地服务。服务商可能按用量收费或限制调用次数。

使用 AI 引擎时，可以调整语气、编辑提示词，用术语表统一译法。网站规则可以让行间自动翻译或跳过指定网站。界面支持 12 种语言，包括从右向左排版的阿拉伯语，界面语言可以和阅读语言分开设置。

## 行间如何处理数据

- 行间无需注册，不收集行为分析或遥测数据，也没有翻译中转服务器。浏览器会把待翻译的文本直接发给你选择的服务商。使用内置引擎时，接收方是 Google。请求中可能包含草稿、字幕和身份验证所需的凭据。
- AI 请求可能包含页面标题、相邻文本和匹配的术语。开启**参考页面上下文**后，行间还会发送页面开头最多 8,000 个字符，其中可能包含你尚未滚动到的内容。
- 设置、API 密钥和翻译缓存均保存在本地。默认导出的备份不包含 API 密钥、自定义请求头和端点查询参数。如需包含这些内容，须单独确认导出，且会以明文保存。请妥善保管备份文件。

[隐私政策](./PRIVACY.md)

## 从源码构建

需要 Git、Node.js 22.12+ 和 pnpm 10.7.1。

```sh
git clone https://github.com/eigenlux-ai/interline-translator.git
cd interline-translator
pnpm install --frozen-lockfile
```

- **Chrome** — 运行 `pnpm build`。打开 `chrome://extensions`，开启开发者模式，并将 `.output/chrome-mv3/` 作为已解压的扩展程序加载。
- **Firefox** — 运行 `pnpm build:firefox`。打开 `about:debugging#/runtime/this-firefox`，将 `.output/firefox-mv3/manifest.json` 加载为临时附加组件。

## 开发

行间采用 WXT、React、Mantine 和 TypeScript 开发，基于 [aie-wxt-mantine-surface-template](https://github.com/AIE-Templates/aie-wxt-mantine-surface-template) 构建。

| WXT        | Chrome       | Firefox              |
| ---------- | ------------ | -------------------- |
| 开发 (HMR) | `pnpm dev`   | `pnpm dev:firefox`   |
| 从源码构建 | `pnpm build` | `pnpm build:firefox` |
| ZIP        | `pnpm zip`   | `pnpm zip:firefox`   |

```sh
pnpm compile
pnpm lint
pnpm test
```

[参与贡献](./CONTRIBUTING.md) · [官网开发指南](./website/README.md) · [商店素材](./assets/store/README.md)

[反馈问题](https://github.com/eigenlux-ai/interline-translator/issues/new?template=bug_report.yml) · [提出功能建议](https://github.com/eigenlux-ai/interline-translator/issues/new?template=feature_request.yml) · [Pull requests](https://github.com/eigenlux-ai/interline-translator/pulls)

反馈问题时，请附上浏览器版本和复现步骤。请勿在公开的 Issue 中粘贴 API 密钥、私密网页内容或备份文件。
