<p align="center" dir="ltr">
  <a href="./README.zh-CN.md">简体中文</a> ·
  <a href="./README.zh-TW.md">繁體中文</a> ·
  <a href="./README.md">English</a> ·
  <a href="./README.ja.md">日本語</a> ·
  <a href="./README.ko.md">한국어</a> ·
  <a href="./README.fr.md">Français</a> ·
  <strong>Deutsch</strong> ·
  <a href="./README.es.md">Español</a> ·
  <a href="./README.ru.md">Русский</a> ·
  <a href="./README.pt.md">Português</a> ·
  <a href="./README.it.md">Italiano</a> ·
  <a href="./README.ar.md">العربية</a>
</p>

# Interline · 行间

Interline ist eine quelloffene Erweiterung für Chrome und Firefox. Sie zeigt jede Übersetzung direkt unter dem ursprünglichen Absatz an. Außerdem können Sie Textstellen nachschlagen, Antworten vor dem Absenden übersetzen und YouTube mit zweisprachigen Untertiteln ansehen.

**[Für Chrome](https://chromewebstore.google.com/detail/mcefogikngeheopmdmaapfgpnnlgcoid?hl=de)** · **[Für Firefox](https://addons.mozilla.org/de/firefox/addon/interline-%E8%A1%8C%E9%97%B4/)** · [Website](https://eigenlux-ai.github.io/interline-translator/de/?lang=de) · [Quellcode](https://github.com/eigenlux-ai/interline-translator)

Chrome 116+ · Firefox 140+ (Desktop) · [MIT-Lizenz](./LICENSE)

## Erste Schritte

Wählen Sie über das Interline-Symbol in der Browser-Symbolleiste Ihre Lesesprache und Übersetzungs-Engine. Öffnen Sie einen Artikel und drücken Sie **Alt+T** oder nutzen Sie die schwebende Schaltfläche oder das Kontextmenü. Die integrierte Engine für Google Übersetzer funktioniert online ohne API-Schlüssel.

![Interline-Ansicht mit englischen Absätzen und der deutschen Übersetzung direkt darunter.](./assets/store/chrome/de/screenshot-1-read.jpg)

## Vier Wege zur Übersetzung

| Demo ausprobieren                                                                            | In der Erweiterung                                                                                                                                                                                                                                                                |
| -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Webseiten](https://eigenlux-ai.github.io/interline-translator/de/?lang=de#panel-0)          | Wechseln Sie zwischen zweisprachiger Ansicht, nur Übersetzung und nur Original, ohne die Seite erneut zu übersetzen. Wählen Sie aus 10 Darstellungsstilen, ändern Sie die Schriftart oder schalten Sie den Dunkelmodus ein.                                                       |
| [Markierter Text](https://eigenlux-ai.github.io/interline-translator/de/?lang=de#panel-1)    | Markieren Sie eine Textstelle und klicken Sie auf das Übersetzungssymbol, um die Übersetzung zu lesen, zu kopieren oder vorlesen zu lassen. Manche KI-Engines erklären Wörter auch im Kontext.                                                                                    |
| [Textfelder](https://eigenlux-ai.github.io/interline-translator/de/?lang=de#panel-2)         | Prüfen Sie, ob **Einstellungen → Allgemein → Übersetzung im Eingabefeld** aktiviert ist. Schreiben Sie einen Entwurf und drücken Sie schnell **dreimal die Leertaste**, um ihn durch die Übersetzung zu ersetzen. Einige Sekunden lang können Sie die Änderung rückgängig machen. |
| [YouTube-Untertitel](https://eigenlux-ai.github.io/interline-translator/de/?lang=de#panel-3) | Klicken Sie im Player auf die **CC**-Schaltfläche von Interline, um die Untertitel für diese Wiedergabe zu übersetzen. Über die Schaltfläche daneben ändern Sie Anzeige, Sprache und Engine.                                                                                      |

Die Schreibsprache kann von der Lesesprache abweichen. Sie können das Tastenkürzel auf 2–5 aufeinanderfolgende Leertastendrücke umstellen oder einen Entwurf mit `/en` oder `en:` beginnen, um nur diesen Entwurf ins Englische zu übersetzen.

Browser-Seiten wie `chrome://extensions` und `about:addons` blockieren Erweiterungen. Manche Websites und Texteditoren schränken die Übersetzung ebenfalls ein.

**Screenshots** · [Auswahlkarte](./assets/store/chrome/de/screenshot-2-select.jpg) · [Entwurfsübersetzung](./assets/store/chrome/de/screenshot-3-reply.jpg)

## YouTube-Untertitel

Interline nutzt vorhandene Untertitel in Videos, Shorts, eingebetteten Playern und Livestreams einschließlich DVR. Bereits vorhandene manuelle Untertitel in Ihrer Sprache lassen sich bevorzugen. Audio wird nicht transkribiert. Die automatische Untertitelübersetzung ist standardmäßig aus und unabhängig von der Seitenübersetzung.

Falls die Übersetzung bei einem Video mit zeitgesteuerten Untertiteln zurückfällt, wählen Sie **Pausieren und vorbereiten**, um die nächsten Zeilen vorab zu übersetzen. Wählen Sie **Wiedergabe fortsetzen**, sobald Sie bereit sind. Die Wiedergabe läuft nie von selbst weiter. Für Live-Untertitel empfiehlt sich eine schnellere Engine.

Darstellung und Anfragelimits sowie den Export von Diagnosedaten finden Sie unter **Einstellungen → Videountertitel**. Untertitelübersetzungen löschen Sie unter **Einstellungen → Cache**.

[Untertitelschalter ausprobieren](https://eigenlux-ai.github.io/interline-translator/de/?lang=de#panel-3) · Die Demo kombiniert Beispieluntertitel mit einer KI-generierten Szene.

## Übersetzungs-Engine wählen

Nutzen Sie Google Übersetzer oder verbinden Sie **OpenAI, Anthropic, Google Gemini, OpenRouter** sowie Endpunkte, die mit der OpenAI- oder Anthropic-API kompatibel sind. Mit passender Konfiguration funktioniert auch ein lokaler Dienst wie Ollama. Anbieter können Nutzungsgebühren erheben oder Kontingente festlegen.

Mit einer KI-Engine legen Sie den Ton fest, bearbeiten Prompts und halten Fachbegriffe über ein Glossar einheitlich. Website-Regeln übersetzen passende Websites automatisch oder überspringen sie. Die Oberfläche unterstützt 12 Sprachen, einschließlich Arabisch mit Rechts-nach-links-Layout, und lässt sich unabhängig von der Lesesprache einstellen.

## Umgang mit Ihren Daten

- Interline kommt ohne Benutzerkonto, Nutzungsanalyse, Telemetrie und Übersetzungs-Relay aus. Ihr Browser sendet den Text direkt an den gewählten Anbieter, bei der integrierten Engine an Google. Anfragen können Entwürfe, Untertitel und die zur Authentifizierung nötigen Zugangsdaten enthalten.
- KI-Anfragen können den Seitentitel, angrenzenden Text und passende Glossareinträge enthalten. Wenn Sie **Seitenkontext berücksichtigen** aktivieren, erhält der Anbieter zusätzlich bis zu 8.000 Zeichen vom Anfang der Seite, einschließlich Text, zu dem Sie noch nicht gescrollt haben.
- Einstellungen, API-Schlüssel und zwischengespeicherte Übersetzungen werden lokal gespeichert. Sicherungen schließen API-Schlüssel, benutzerdefinierte Header und Abfrageparameter von Endpunkten standardmäßig aus. Ein gesondert bestätigter Export speichert sie im Klartext. Bewahren Sie Sicherungen vertraulich auf.

[Datenschutzhinweise](./PRIVACY.md)

## Aus dem Quellcode bauen

Sie benötigen Git, Node.js 22.12+ und pnpm 10.7.1.

```sh
git clone https://github.com/eigenlux-ai/interline-translator.git
cd interline-translator
pnpm install --frozen-lockfile
```

- **Chrome** — Führen Sie `pnpm build` aus. Öffnen Sie `chrome://extensions`, aktivieren Sie den Entwicklermodus und laden Sie `.output/chrome-mv3/` als entpackte Erweiterung.
- **Firefox** — Führen Sie `pnpm build:firefox` aus. Öffnen Sie `about:debugging#/runtime/this-firefox` und laden Sie `.output/firefox-mv3/manifest.json` als temporäres Add-on.

## Entwicklung

Interline nutzt WXT, React, Mantine und TypeScript auf Basis von [aie-wxt-mantine-surface-template](https://github.com/AIE-Templates/aie-wxt-mantine-surface-template).

| WXT                     | Chrome       | Firefox              |
| ----------------------- | ------------ | -------------------- |
| Entwicklung (HMR)       | `pnpm dev`   | `pnpm dev:firefox`   |
| Aus dem Quellcode bauen | `pnpm build` | `pnpm build:firefox` |
| ZIP                     | `pnpm zip`   | `pnpm zip:firefox`   |

```sh
pnpm compile
pnpm lint
pnpm test
```

[Mitwirken](./CONTRIBUTING.md) · [Website-Leitfaden](./website/README.md) · [Store-Materialien](./assets/store/README.md)

[Fehler melden](https://github.com/eigenlux-ai/interline-translator/issues/new?template=bug_report.yml) · [Funktion vorschlagen](https://github.com/eigenlux-ai/interline-translator/issues/new?template=feature_request.yml) · [Pull requests](https://github.com/eigenlux-ai/interline-translator/pulls)

Geben Sie Ihre Browserversion und Schritte zum Nachvollziehen des Problems an. Teilen Sie keine API-Schlüssel, privaten Seiteninhalte oder Sicherungen in öffentlichen Issues.
