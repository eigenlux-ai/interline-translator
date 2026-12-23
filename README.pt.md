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
  <strong>Português</strong> ·
  <a href="./README.it.md">Italiano</a> ·
  <a href="./README.ar.md">العربية</a>
</p>

# Interline · 行间

O Interline é uma extensão de código aberto para Chrome e Firefox que exibe cada tradução abaixo do parágrafo original. Você também pode consultar uma frase, traduzir uma resposta antes de enviar ou assistir ao YouTube com legendas bilíngues.

**[Para Chrome](https://chromewebstore.google.com/detail/mcefogikngeheopmdmaapfgpnnlgcoid?hl=pt)** · **[Para Firefox](https://addons.mozilla.org/pt-BR/firefox/addon/interline-%E8%A1%8C%E9%97%B4/)** · [Site](https://eigenlux-ai.github.io/interline-translator/pt/?lang=pt) · [Código-fonte](https://github.com/eigenlux-ai/interline-translator)

Chrome 116+ · Firefox 140+ (computador) · [Licença MIT](./LICENSE)

## Primeiros passos

Escolha seu idioma de leitura e o motor de tradução pelo ícone do Interline na barra de ferramentas do navegador. Abra um artigo e pressione **Alt+T**, ou use o botão flutuante ou o menu do botão direito. O motor integrado do Google Tradutor funciona online sem chave de API.

![Interface real do Interline com a tradução abaixo de cada parágrafo do texto original](./assets/store/chrome/pt/screenshot-1-read.jpg)

## Quatro maneiras de traduzir

| Testar a demonstração                                                                         | Na extensão                                                                                                                                                                                                                          |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Páginas web](https://eigenlux-ai.github.io/interline-translator/pt/?lang=pt#panel-0)         | Alterne entre os modos bilíngue, apenas tradução e apenas original sem traduzir a página de novo. Escolha entre 10 estilos, mude a fonte ou ative o modo escuro.                                                                     |
| [Texto selecionado](https://eigenlux-ai.github.io/interline-translator/pt/?lang=pt#panel-1)   | Selecione uma frase e clique no ícone de tradução para ler, copiar ou ouvir o resultado. Alguns motores de IA também explicam palavras em contexto.                                                                                  |
| [Campos de texto](https://eigenlux-ai.github.io/interline-translator/pt/?lang=pt#panel-2)     | Verifique se a opção **Configurações → Geral → Tradução em campos de texto** está ativada. Digite um rascunho e pressione **Espaço três vezes** rapidamente para substituí-lo pela tradução. Você tem alguns segundos para desfazer. |
| [Legendas do YouTube](https://eigenlux-ai.github.io/interline-translator/pt/?lang=pt#panel-3) | Clique no botão **CC** do Interline no player para traduzir as legendas desta reprodução. O botão de configurações ao lado permite mudar a exibição, o idioma e o motor.                                                             |

O idioma de escrita pode ser diferente do idioma de leitura. Altere o atalho para 2–5 espaços seguidos ou comece o rascunho com `/en` ou `en:` para traduzir só aquele texto para o inglês.

Páginas do navegador como `chrome://extensions` e `about:addons` bloqueiam extensões. Alguns sites e editores também restringem a tradução.

**Capturas de tela** · [Cartão de seleção](./assets/store/chrome/pt/screenshot-2-select.jpg) · [Tradução de rascunho](./assets/store/chrome/pt/screenshot-3-reply.jpg)

## Legendas do YouTube

O Interline usa legendas existentes em vídeos, Shorts, players incorporados e transmissões ao vivo, incluindo DVR. Ele pode priorizar legendas humanas já disponíveis no seu idioma e não transcreve áudio. A tradução automática de legendas vem desativada por padrão e é independente da tradução de páginas.

Se a tradução atrasar em um vídeo com legendas sincronizadas, escolha **Pausar e preparar** para traduzir as próximas falas. Selecione **Continuar a reprodução** quando estiver pronto. A reprodução nunca volta sozinha. Para legendas ao vivo, teste um motor mais rápido.

Ajuste a aparência e os limites de solicitações ou exporte diagnósticos em **Configurações → Legendas de vídeo**. Limpe as traduções de legendas em **Configurações → Cache**.

[Testar o botão de legendas](https://eigenlux-ai.github.io/interline-translator/pt/?lang=pt#panel-3) · A demonstração combina legendas de exemplo com uma cena gerada por IA.

## Escolha seu motor de tradução

Use o Google Tradutor ou conecte **OpenAI, Anthropic, Google Gemini, OpenRouter** ou um endpoint compatível com a API da OpenAI ou da Anthropic. Um serviço local como o Ollama também funciona quando configurado com um endpoint compatível. Os provedores podem cobrar pelo uso ou impor cotas.

Com um motor de IA, você pode definir o tom, editar prompts e manter a terminologia consistente com um glossário. As regras por site traduzem sites correspondentes automaticamente ou os ignoram. A interface oferece 12 idiomas, incluindo árabe da direita para a esquerda, e pode ser alterada independentemente do idioma de leitura.

## Como os dados são tratados

- O Interline não tem sistema de contas, análises, telemetria nem servidor intermediário de tradução. O navegador envia o texto diretamente ao provedor escolhido, incluindo o Google no motor integrado. As solicitações podem incluir rascunhos, legendas e as credenciais necessárias para autenticação.
- Solicitações de IA podem incluir o título da página, trechos próximos e entradas correspondentes do glossário. Se você ativar **Usar o contexto da página**, o provedor também recebe até os primeiros 8.000 caracteres da página, incluindo texto que você ainda não rolou para ver.
- Configurações, chaves de API e traduções em cache ficam armazenadas localmente. Por padrão, os backups excluem chaves de API, cabeçalhos personalizados e parâmetros de consulta dos endpoints. Uma exportação confirmada à parte inclui esses dados em texto simples. Mantenha seus backups em privado.

[Política de privacidade](./PRIVACY.md)

## Compilar a partir do código-fonte

Você vai precisar de Git, Node.js 22.12+ e pnpm 10.7.1.

```sh
git clone https://github.com/eigenlux-ai/interline-translator.git
cd interline-translator
pnpm install --frozen-lockfile
```

- **Chrome** — Execute `pnpm build`. Abra `chrome://extensions`, ative o modo do desenvolvedor e carregue `.output/chrome-mv3/` como extensão sem compactação.
- **Firefox** — Execute `pnpm build:firefox`. Abra `about:debugging#/runtime/this-firefox` e carregue `.output/firefox-mv3/manifest.json` como extensão temporária.

## Desenvolvimento

O Interline usa WXT, React, Mantine e TypeScript, com base em [aie-wxt-mantine-surface-template](https://github.com/AIE-Templates/aie-wxt-mantine-surface-template).

| WXT                               | Chrome       | Firefox              |
| --------------------------------- | ------------ | -------------------- |
| Desenvolvimento (HMR)             | `pnpm dev`   | `pnpm dev:firefox`   |
| Compilar a partir do código-fonte | `pnpm build` | `pnpm build:firefox` |
| ZIP                               | `pnpm zip`   | `pnpm zip:firefox`   |

```sh
pnpm compile
pnpm lint
pnpm test
```

[Contribuir](./CONTRIBUTING.md) · [Guia do site](./website/README.md) · [Recursos para lojas](./assets/store/README.md)

[Relatar um bug](https://github.com/eigenlux-ai/interline-translator/issues/new?template=bug_report.yml) · [Sugerir um recurso](https://github.com/eigenlux-ai/interline-translator/issues/new?template=feature_request.yml) · [Pull requests](https://github.com/eigenlux-ai/interline-translator/pulls)

Informe a versão do navegador e os passos para reproduzir o problema. Não coloque chaves de API, conteúdo privado de páginas nem backups em issues públicas.
