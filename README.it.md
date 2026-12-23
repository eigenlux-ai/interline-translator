<p align="center" dir="ltr">
  <a href="./README.zh-CN.md">简体中文</a> ·
  <a href="./README.zh-TW.md">繁體中文</a> ·
  <a href="./README.md">English</a> ·
  <a href="./README.ja.md">日本語</a> ·
  <a href="./README.ko.md">한국어</a> ·
  <a href="./README.fr.md">Français</a> ·
  <a href="./README.de.md">Deutsch</a> ·
  <a href="./README.es.md">Español</a> ·
  <a href="./README.ru.md">Русский</a> ·
  <a href="./README.pt.md">Português</a> ·
  <strong>Italiano</strong> ·
  <a href="./README.ar.md">العربية</a>
</p>

# Interline · 行间

Interline è un’estensione open source per Chrome e Firefox che mostra ogni traduzione sotto il paragrafo originale. Puoi anche consultare una frase, tradurre una risposta prima di inviarla o guardare YouTube con sottotitoli bilingui.

**[Per Chrome](https://chromewebstore.google.com/detail/mcefogikngeheopmdmaapfgpnnlgcoid?hl=it)** · **[Per Firefox](https://addons.mozilla.org/it/firefox/addon/interline-%E8%A1%8C%E9%97%B4/)** · [Sito web](https://eigenlux-ai.github.io/interline-translator/it/?lang=it) · [Codice sorgente](https://github.com/eigenlux-ai/interline-translator)

Chrome 116+ · Firefox 140+ (desktop) · [Licenza MIT](./LICENSE)

## Per iniziare

Scegli la lingua di lettura e il motore di traduzione dall’icona di Interline nella barra degli strumenti del browser. Apri un articolo e premi **Alt+T**, oppure usa il pulsante fluttuante o il menu del tasto destro. Il motore integrato di Google Traduttore funziona online senza chiave API.

![Interfaccia reale di Interline con la traduzione sotto ogni paragrafo del testo originale](./assets/store/chrome/it/screenshot-1-read.jpg)

## Quattro modi per tradurre

| Prova la demo                                                                                 | Nell’estensione                                                                                                                                                                                                                       |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Pagine web](https://eigenlux-ai.github.io/interline-translator/it/?lang=it#panel-0)          | Passa tra le viste bilingue, solo traduzione e solo originale senza tradurre di nuovo la pagina. Scegli tra 10 stili, cambia carattere o attiva la modalità scura.                                                                    |
| [Testo selezionato](https://eigenlux-ai.github.io/interline-translator/it/?lang=it#panel-1)   | Seleziona una frase e clicca sull’icona di traduzione per leggere, copiare o ascoltare il risultato. Alcuni motori di IA possono spiegare le parole nel contesto.                                                                     |
| [Campi di testo](https://eigenlux-ai.github.io/interline-translator/it/?lang=it#panel-2)      | Verifica che l’opzione **Impostazioni → Generale → Traduzione nei campi di testo** sia attiva. Scrivi una bozza e premi **Spazio tre volte** in rapida sequenza per sostituirla con la traduzione. Hai qualche secondo per annullare. |
| [Sottotitoli YouTube](https://eigenlux-ai.github.io/interline-translator/it/?lang=it#panel-3) | Clicca sul pulsante **CC** di Interline nel player per tradurre i sottotitoli di questa riproduzione. Il pulsante delle impostazioni accanto consente di cambiare visualizzazione, lingua e motore.                                   |

Puoi scegliere lingue diverse per la scrittura e la lettura. Regola la scorciatoia da 2 a 5 pressioni consecutive della barra spaziatrice. Per tradurre in inglese una sola bozza, inizia il testo con `/en` o `en:`.

Le pagine del browser come `chrome://extensions` e `about:addons` bloccano le estensioni. Anche alcuni siti ed editor limitano la traduzione.

**Schermate** · [Scheda di selezione](./assets/store/chrome/it/screenshot-2-select.jpg) · [Traduzione bozze](./assets/store/chrome/it/screenshot-3-reply.jpg)

## Sottotitoli YouTube

Interline usa i sottotitoli già presenti su video, Shorts, player incorporati e dirette streaming, incluso il DVR. Può dare precedenza ai sottotitoli umani già disponibili nella tua lingua e non trascrive l’audio. La traduzione automatica dei sottotitoli è disattivata per impostazione predefinita ed è indipendente dalla traduzione delle pagine.

Se le traduzioni restano indietro su un video con sottotitoli sincronizzati, scegli **Pausa e prepara** per tradurre le battute successive. Seleziona **Continua la riproduzione** quando sei pronto. La riproduzione non riprende mai da sola. Per i sottotitoli in diretta, prova un motore più veloce.

Regola l’aspetto e i limiti di richiesta o esporta la diagnostica in **Impostazioni → Sottotitoli video**. Cancella le traduzioni dei sottotitoli in **Impostazioni → Cache**.

[Prova il comando dei sottotitoli](https://eigenlux-ai.github.io/interline-translator/it/?lang=it#panel-3) · La demo abbina sottotitoli di esempio a una scena generata con IA.

## Scegli il tuo motore di traduzione

Usa Google Traduttore oppure collega **OpenAI, Anthropic, Google Gemini, OpenRouter** o un endpoint compatibile con l’API di OpenAI o Anthropic. Anche un servizio locale come Ollama funziona se configurato con un endpoint compatibile. I fornitori possono addebitare l’uso o imporre quote.

Con un motore di IA puoi impostare il tono, modificare i prompt e mantenere coerente la terminologia con un glossario. Le regole per sito possono tradurre automaticamente o saltare i siti corrispondenti. L’interfaccia supporta 12 lingue, incluso l’arabo da destra a sinistra, e può essere cambiata indipendentemente dalla lingua di lettura.

## Come vengono trattati i dati

- Interline non ha sistemi di account, statistiche, telemetria né server intermedi di traduzione. Il browser invia il testo direttamente al fornitore scelto, incluso Google per il motore integrato. Le richieste possono includere bozze, sottotitoli e le credenziali necessarie all’autenticazione.
- Le richieste di IA possono includere il titolo della pagina, il testo vicino e le voci corrispondenti del glossario. Se attivi **Usa il contesto della pagina**, il fornitore riceve anche fino ai primi 8.000 caratteri della pagina, compreso il testo che non hai ancora raggiunto scorrendo.
- Impostazioni, chiavi API e traduzioni in cache restano salvate in locale. Per impostazione predefinita i backup escludono chiavi API, intestazioni personalizzate e parametri di query degli endpoint. Un’esportazione confermata a parte li include in chiaro. Conserva i backup in un luogo privato.

[Informativa sulla privacy](./PRIVACY.md)

## Compila dal codice sorgente

Servono Git, Node.js 22.12+ e pnpm 10.7.1.

```sh
git clone https://github.com/eigenlux-ai/interline-translator.git
cd interline-translator
pnpm install --frozen-lockfile
```

- **Chrome** — Esegui `pnpm build`. Apri `chrome://extensions`, attiva la modalità sviluppatore e carica `.output/chrome-mv3/` come estensione non pacchettizzata.
- **Firefox** — Esegui `pnpm build:firefox`. Apri `about:debugging#/runtime/this-firefox` e carica `.output/firefox-mv3/manifest.json` come componente aggiuntivo temporaneo.

## Sviluppo

Interline usa WXT, React, Mantine e TypeScript, basato su [aie-wxt-mantine-surface-template](https://github.com/AIE-Templates/aie-wxt-mantine-surface-template).

| WXT                         | Chrome       | Firefox              |
| --------------------------- | ------------ | -------------------- |
| Sviluppo (HMR)              | `pnpm dev`   | `pnpm dev:firefox`   |
| Compila dal codice sorgente | `pnpm build` | `pnpm build:firefox` |
| ZIP                         | `pnpm zip`   | `pnpm zip:firefox`   |

```sh
pnpm compile
pnpm lint
pnpm test
```

[Contribuire](./CONTRIBUTING.md) · [Guida al sito web](./website/README.md) · [Risorse per gli store](./assets/store/README.md)

[Segnala un bug](https://github.com/eigenlux-ai/interline-translator/issues/new?template=bug_report.yml) · [Richiedi una funzionalità](https://github.com/eigenlux-ai/interline-translator/issues/new?template=feature_request.yml) · [Pull requests](https://github.com/eigenlux-ai/interline-translator/pulls)

Indica la versione del browser e i passaggi per riprodurre il problema. Non inserire chiavi API, contenuti privati di pagine o backup nelle segnalazioni pubbliche.
