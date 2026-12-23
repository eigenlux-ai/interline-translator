<p align="center" dir="ltr">
  <a href="./README.zh-CN.md">简体中文</a> ·
  <a href="./README.zh-TW.md">繁體中文</a> ·
  <a href="./README.md">English</a> ·
  <strong>日本語</strong> ·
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

Interline は Chrome と Firefox 向けのオープンソース拡張機能で、段落ごとに原文の下へ訳文を表示します。語句を調べたり、返信を送る前に下書きを翻訳したり、YouTube を 2 言語の字幕で見たりすることもできます。

**[Chrome に追加](https://chromewebstore.google.com/detail/mcefogikngeheopmdmaapfgpnnlgcoid?hl=ja)** · **[Firefox に追加](https://addons.mozilla.org/ja/firefox/addon/interline-%E8%A1%8C%E9%97%B4/)** · [公式サイト](https://eigenlux-ai.github.io/interline-translator/ja/?lang=ja) · [ソースコード](https://github.com/eigenlux-ai/interline-translator)

Chrome 116+ · Firefox 140+ (デスクトップ) · [MIT ライセンス](./LICENSE)

## 使い始める

ブラウザーのツールバーにある Interline アイコンから、読むときの言語と翻訳エンジンを選びます。記事を開き、**Alt+T** を押すか、フローティングボタンや右クリックメニューから翻訳を開始してください。内蔵の Google 翻訳エンジンは API キー不要でオンライン利用できます。

![原文と訳文が段落ごとに上下に並ぶ Interline の画面](./assets/store/chrome/ja/screenshot-1-read.jpg)

## 4 つの翻訳方法

| デモを試す                                                                                 | 拡張機能での操作                                                                                                                                                                          |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [ウェブページ](https://eigenlux-ai.github.io/interline-translator/ja/?lang=ja#panel-0)     | ページを再翻訳せずに、対訳・訳文のみ・原文のみの表示を切り替えられます。10 種類の表示形式や書体を選べるほか、ダークモードにも切り替えられます。                                           |
| [選択したテキスト](https://eigenlux-ai.github.io/interline-translator/ja/?lang=ja#panel-1) | 語句を選択して翻訳アイコンをクリックすると、訳文の確認、コピー、読み上げができます。一部の AI エンジンでは、文脈に沿った語句の解説も利用できます。                                        |
| [入力欄](https://eigenlux-ai.github.io/interline-translator/ja/?lang=ja#panel-2)           | オフになっている場合は、先に **設定 → 一般 → 入力欄の翻訳** をオンにしてください。下書きを入力して**スペースキーを 3 回**すばやく押すと、訳文に置き換わります。数秒以内なら元に戻せます。 |
| [YouTube の字幕](https://eigenlux-ai.github.io/interline-translator/ja/?lang=ja#panel-3)   | プレーヤー内の Interline の **CC** ボタンをクリックすると、今回の再生の字幕を翻訳します。隣の設定ボタンから、表示形式、言語、翻訳エンジンを変更できます。                                 |

書くときの言語は読むときの言語と別に設定できます。ショートカットは連続 2〜5 回のスペースに変更でき、下書きの先頭に `/en` または `en:` を付けるとその下書きだけを英語に翻訳できます。

`chrome://extensions` や `about:addons` などのブラウザー専用ページでは拡張機能が動作しません。一部のサイトやエディターでも翻訳が制限されます。

**スクリーンショット** · [選択翻訳カード](./assets/store/chrome/ja/screenshot-2-select.jpg) · [下書きの翻訳](./assets/store/chrome/ja/screenshot-3-reply.jpg) · [翻訳エンジン](./assets/store/chrome/ja/screenshot-5-engines.jpg)

## YouTube の字幕

Interline は通常の動画、Shorts、埋め込みプレーヤー、DVR を含むライブ配信にある既存の字幕を利用します。お使いの言語の手動字幕がすでにある場合は、それを優先することもできます。音声の文字起こしは行いません。字幕の自動翻訳は既定でオフになっており、ページ翻訳とは独立して動作します。

タイムコード付きの字幕動画で翻訳が再生に追いつかない場合は、**一時停止して準備** を選ぶと先の字幕を翻訳します。準備ができたら **再生を続ける** を選択してください。再生が自動で再開することはありません。ライブ字幕では、より速いエンジンをお試しください。

外観やリクエスト上限の調整、診断情報の書き出しは **設定 → 動画字幕** で行えます。字幕の翻訳は **設定 → キャッシュ** から削除できます。

[字幕の切り替えを試す](https://eigenlux-ai.github.io/interline-translator/ja/?lang=ja#panel-3) · デモでは、サンプル字幕と AI で生成した風景を組み合わせています。

## 翻訳エンジンを選ぶ

Google 翻訳をそのまま使えるほか、**OpenAI、Anthropic、Google Gemini、OpenRouter** や OpenAI・Anthropic API 互換のエンドポイントに接続できます。互換エンドポイントを設定すれば、Ollama などのローカルサービスも利用できます。提供元によっては利用料金や利用枠が設定されている場合があります。

AI エンジンでは語調の設定やプロンプトの編集ができ、用語集を使って訳語を統一できます。サイトルールを使えば、一致するサイトを自動で翻訳したり対象外にしたりできます。画面表示は右から左に書くアラビア語を含む 12 言語に対応しており、読むときの言語とは別に変更できます。

## データの取り扱い

- Interline にアカウント登録、利用分析、テレメトリー、翻訳の中継サーバーはありません。ブラウザーから選択した提供元へ文章を直接送信します。内蔵エンジンの送信先は Google です。リクエストには下書きや字幕、認証に必要な情報が含まれる場合があります。
- AI へのリクエストには、ページタイトル、前後の文章、一致する用語集の項目が含まれる場合があります。**ページの文脈を参照** を有効にすると、まだスクロールしていない部分を含むページ先頭の最大 8,000 文字も提供元へ送信されます。
- 設定、API キー、翻訳キャッシュはローカルに保存されます。バックアップには API キー、カスタムヘッダー、エンドポイントのクエリ文字列は既定で含まれません。別途確認して書き出す場合のみ、これらが平文で含まれます。バックアップは非公開で保管してください。

[プライバシーポリシー](./PRIVACY.md)

## ソースからビルド

Git、Node.js 22.12+、pnpm 10.7.1 が必要です。

```sh
git clone https://github.com/eigenlux-ai/interline-translator.git
cd interline-translator
pnpm install --frozen-lockfile
```

- **Chrome** — `pnpm build` を実行し、`chrome://extensions` を開いてデベロッパーモードをオンにし、パッケージ化されていない拡張機能として `.output/chrome-mv3/` を読み込んでください。
- **Firefox** — `pnpm build:firefox` を実行し、`about:debugging#/runtime/this-firefox` を開いて一時的なアドオンとして `.output/firefox-mv3/manifest.json` を読み込んでください。

## 開発

Interline は [aie-wxt-mantine-surface-template](https://github.com/AIE-Templates/aie-wxt-mantine-surface-template) を基盤に、WXT、React、Mantine、TypeScript で構築されています。

| WXT              | Chrome       | Firefox              |
| ---------------- | ------------ | -------------------- |
| 開発 (HMR)       | `pnpm dev`   | `pnpm dev:firefox`   |
| ソースからビルド | `pnpm build` | `pnpm build:firefox` |
| ZIP              | `pnpm zip`   | `pnpm zip:firefox`   |

```sh
pnpm compile
pnpm lint
pnpm test
```

[開発への参加](./CONTRIBUTING.md) · [ウェブサイトガイド](./website/README.md) · [ストア素材](./assets/store/README.md)

[不具合を報告](https://github.com/eigenlux-ai/interline-translator/issues/new?template=bug_report.yml) · [機能をリクエスト](https://github.com/eigenlux-ai/interline-translator/issues/new?template=feature_request.yml) · [Pull requests](https://github.com/eigenlux-ai/interline-translator/pulls)

ブラウザーのバージョンと問題の再現手順を添えてください。公開の Issue には API キー、非公開ページの内容、バックアップを載せないでください。
