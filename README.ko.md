<p align="center" dir="ltr">
  <a href="./README.zh-CN.md">简体中文</a> ·
  <a href="./README.zh-TW.md">繁體中文</a> ·
  <a href="./README.md">English</a> ·
  <a href="./README.ja.md">日本語</a> ·
  <strong>한국어</strong> ·
  <a href="./README.fr.md">Français</a> ·
  <a href="./README.de.md">Deutsch</a> ·
  <a href="./README.es.md">Español</a> ·
  <a href="./README.ru.md">Русский</a> ·
  <a href="./README.pt.md">Português</a> ·
  <a href="./README.it.md">Italiano</a> ·
  <a href="./README.ar.md">العربية</a>
</p>

# Interline · 行间

Interline은 Chrome과 Firefox용 오픈 소스 확장 프로그램으로, 각 원문 문단 바로 아래에 번역을 표시합니다. 구절의 뜻을 찾아보거나, 답글을 보내기 전에 번역하거나, YouTube를 이중 자막으로 시청할 수도 있습니다.

**[Chrome에 추가](https://chromewebstore.google.com/detail/mcefogikngeheopmdmaapfgpnnlgcoid?hl=ko)** · **[Firefox에 추가](https://addons.mozilla.org/ko/firefox/addon/interline-%E8%A1%8C%E9%97%B4/)** · [웹사이트](https://eigenlux-ai.github.io/interline-translator/ko/?lang=ko) · [소스 코드](https://github.com/eigenlux-ai/interline-translator)

Chrome 116+ · Firefox 140+ (데스크톱) · [MIT 라이선스](./LICENSE)

## 시작하기

브라우저 도구 모음의 Interline 아이콘에서 읽기 언어와 번역 엔진을 선택하세요. 글을 연 뒤 **Alt+T**를 누르거나 플로팅 버튼, 마우스 오른쪽 버튼 메뉴를 사용하면 됩니다. 내장된 Google 번역 엔진은 API 키 없이 온라인으로 작동합니다.

![문단마다 원문 아래에 번역이 표시된 Interline 실제 화면](./assets/store/chrome/ko/screenshot-1-read.jpg)

## 네 가지 번역 방법

| 데모 체험하기                                                                           | 확장 프로그램에서                                                                                                                                                             |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [웹페이지](https://eigenlux-ai.github.io/interline-translator/ko/?lang=ko#panel-0)      | 페이지를 다시 번역하지 않고도 원문과 번역, 번역만, 원문만 보기를 전환할 수 있습니다. 10가지 스타일 중에서 고르고 글꼴을 바꾸거나 다크 모드로 전환해 보세요.                   |
| [선택한 텍스트](https://eigenlux-ai.github.io/interline-translator/ko/?lang=ko#panel-1) | 구절을 선택하고 번역 아이콘을 클릭하면 번역문을 읽거나 복사하거나 음성으로 들을 수 있습니다. 일부 AI 엔진은 문맥에 맞춰 단어를 설명해 줍니다.                                 |
| [입력창](https://eigenlux-ai.github.io/interline-translator/ko/?lang=ko#panel-2)        | 꺼져 있다면 먼저 **설정 → 일반 → 입력창 번역** 설정을 켜세요. 초안을 입력하고 **스페이스바를 세 번** 빠르게 누르면 번역문으로 바뀝니다. 몇 초 안에 실행을 취소할 수 있습니다. |
| [YouTube 자막](https://eigenlux-ai.github.io/interline-translator/ko/?lang=ko#panel-3)  | 플레이어에서 Interline의 **CC** 버튼을 클릭하면 현재 재생 중인 영상의 자막을 번역합니다. 옆의 설정 버튼에서 표시 방식, 언어, 엔진을 바꿀 수 있습니다.                         |

쓰기 언어는 읽기 언어와 다르게 설정할 수 있습니다. 단축키는 연속 2–5회 스페이스 입력으로 바꿀 수 있으며, 초안을 `/en` 또는 `en:`으로 시작하면 해당 초안만 영어로 번역됩니다.

`chrome://extensions`, `about:addons` 같은 브라우저 전용 페이지에서는 확장 프로그램이 차단됩니다. 일부 사이트와 편집기에서도 번역이 제한됩니다.

**스크린샷** · [선택 번역 카드](./assets/store/chrome/ko/screenshot-2-select.jpg) · [초안 번역](./assets/store/chrome/ko/screenshot-3-reply.jpg) · [번역 엔진](./assets/store/chrome/ko/screenshot-5-engines.jpg)

## YouTube 자막

Interline은 일반 영상, Shorts, 임베드 플레이어, DVR을 포함한 라이브 스트림의 기존 자막을 사용합니다. 사용 중인 언어로 이미 제공되는 수동 자막을 우선 선택할 수도 있습니다. 음성을 텍스트로 받아쓰지는 않습니다. 자동 자막 번역은 기본적으로 꺼져 있으며 페이지 번역과 독립적으로 작동합니다.

시간 정보가 있는 자막 영상에서 번역이 재생을 따라가지 못하면 **일시 정지하고 준비** 버튼을 선택해 다음 자막을 미리 번역하세요. 준비가 되면 **계속 재생** 버튼을 누르면 됩니다. 재생은 자동으로 재개되지 않습니다. 실시간 자막에는 더 빠른 엔진을 사용해 보세요.

**설정 → 동영상 자막**에서 모양과 요청 제한을 조정하거나 진단 정보를 내보낼 수 있습니다. 자막 번역은 **설정 → 캐시**에서 삭제하세요.

[자막 전환 체험하기](https://eigenlux-ai.github.io/interline-translator/ko/?lang=ko#panel-3) · 데모는 예시 자막과 AI로 생성한 장면을 함께 보여 줍니다.

## 번역 엔진 선택하기

Google 번역을 그대로 쓰거나 **OpenAI, Anthropic, Google Gemini, OpenRouter**, 또는 OpenAI나 Anthropic API와 호환되는 엔드포인트를 연결할 수 있습니다. 호환 엔드포인트를 설정하면 Ollama 같은 로컬 서비스도 작동합니다. 제공업체에 따라 사용 요금이 부과되거나 할당량이 제한될 수 있습니다.

AI 엔진을 쓰면 어조를 정하고 프롬프트를 편집하며 용어집으로 용어를 일관되게 유지할 수 있습니다. 사이트 규칙으로 일치하는 사이트를 자동 번역하거나 건너뛸 수도 있습니다. 인터페이스는 오른쪽에서 왼쪽으로 쓰는 아랍어를 포함해 12개 언어를 지원하며, 읽기 언어와 별도로 바꿀 수 있습니다.

## 데이터 처리 방식

- Interline에는 계정 시스템, 분석, 원격 측정, 번역 중계 서버가 없습니다. 브라우저가 선택한 제공업체로 텍스트를 직접 전송하며, 내장 엔진의 경우 Google로 전송됩니다. 요청에는 초안, 자막, 인증에 필요한 자격 증명이 포함될 수 있습니다.
- AI 요청에는 페이지 제목, 주변 문장, 일치하는 용어집 항목이 포함될 수 있습니다. **페이지 문맥 참조** 옵션을 켜면 아직 스크롤하지 않은 부분을 포함해 페이지 앞부분 최대 8,000자도 제공업체로 전송됩니다.
- 설정, API 키, 캐시된 번역은 로컬에 저장됩니다. 백업에는 API 키, 사용자 지정 헤더, 엔드포인트 쿼리 문자열이 기본적으로 제외됩니다. 별도 확인을 거쳐 내보낼 때만 이 정보들이 평문으로 포함됩니다. 백업 파일은 비공개로 보관하세요.

[개인정보 처리방침](./PRIVACY.md)

## 소스에서 빌드

Git, Node.js 22.12+, pnpm 10.7.1이 필요합니다.

```sh
git clone https://github.com/eigenlux-ai/interline-translator.git
cd interline-translator
pnpm install --frozen-lockfile
```

- **Chrome** — `pnpm build`를 실행하세요. `chrome://extensions`를 열고 개발자 모드를 켠 뒤 `.output/chrome-mv3/`를 압축해제된 확장 프로그램으로 불러오세요.
- **Firefox** — `pnpm build:firefox`를 실행하세요. `about:debugging#/runtime/this-firefox`를 열고 `.output/firefox-mv3/manifest.json`을 임시 부가 기능으로 불러오세요.

## 개발

Interline은 [aie-wxt-mantine-surface-template](https://github.com/AIE-Templates/aie-wxt-mantine-surface-template) 기반으로 WXT, React, Mantine, TypeScript를 사용해 만들어졌습니다.

| WXT           | Chrome       | Firefox              |
| ------------- | ------------ | -------------------- |
| 개발 (HMR)    | `pnpm dev`   | `pnpm dev:firefox`   |
| 소스에서 빌드 | `pnpm build` | `pnpm build:firefox` |
| ZIP           | `pnpm zip`   | `pnpm zip:firefox`   |

```sh
pnpm compile
pnpm lint
pnpm test
```

[기여하기](./CONTRIBUTING.md) · [웹사이트 안내](./website/README.md) · [스토어 자료](./assets/store/README.md)

[버그 신고](https://github.com/eigenlux-ai/interline-translator/issues/new?template=bug_report.yml) · [기능 제안](https://github.com/eigenlux-ai/interline-translator/issues/new?template=feature_request.yml) · [Pull requests](https://github.com/eigenlux-ai/interline-translator/pulls)

브라우저 버전과 문제 재현 단계를 함께 적어 주세요. 공개 이슈에 API 키, 비공개 페이지 내용, 백업 파일을 올리지 마세요.
