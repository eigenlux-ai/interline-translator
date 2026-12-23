<p align="center" dir="ltr">
  <a href="./README.zh-CN.md">简体中文</a> ·
  <a href="./README.zh-TW.md">繁體中文</a> ·
  <a href="./README.md">English</a> ·
  <a href="./README.ja.md">日本語</a> ·
  <a href="./README.ko.md">한국어</a> ·
  <a href="./README.fr.md">Français</a> ·
  <a href="./README.de.md">Deutsch</a> ·
  <strong>Español</strong> ·
  <a href="./README.ru.md">Русский</a> ·
  <a href="./README.pt.md">Português</a> ·
  <a href="./README.it.md">Italiano</a> ·
  <a href="./README.ar.md">العربية</a>
</p>

# Interline · 行间

Interline es una extensión de código abierto para Chrome y Firefox que muestra cada traducción debajo del párrafo original. También puedes consultar una frase, traducir una respuesta antes de enviarla o ver vídeos de YouTube con subtítulos bilingües.

**[Para Chrome](https://chromewebstore.google.com/detail/mcefogikngeheopmdmaapfgpnnlgcoid?hl=es)** · **[Para Firefox](https://addons.mozilla.org/es-ES/firefox/addon/interline-%E8%A1%8C%E9%97%B4/)** · [Sitio web](https://eigenlux-ai.github.io/interline-translator/es/?lang=es) · [Código fuente](https://github.com/eigenlux-ai/interline-translator)

Chrome 116+ · Firefox 140+ (escritorio) · [Licencia MIT](./LICENSE)

## Primeros pasos

Elige tu idioma de lectura y tu motor de traducción desde el icono de Interline en la barra de herramientas del navegador. Abre un artículo y pulsa **Alt+T**, o usa el botón flotante o el menú contextual. El motor integrado del Traductor de Google funciona en línea sin clave de API.

![Interfaz real de Interline con cada párrafo original y su traducción debajo](./assets/store/chrome/es/screenshot-1-read.jpg)

## Cuatro formas de traducir

| Probar la demo                                                                                  | En la extensión                                                                                                                                                                                                                               |
| ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Páginas web](https://eigenlux-ai.github.io/interline-translator/es/?lang=es#panel-0)           | Cambia entre las vistas bilingüe, solo traducción y solo original sin volver a traducir la página. Elige entre 10 estilos, cambia la fuente o pasa al modo oscuro.                                                                            |
| [Texto seleccionado](https://eigenlux-ai.github.io/interline-translator/es/?lang=es#panel-1)    | Selecciona una frase y haz clic en el icono de traducción para leer, copiar o escuchar la traducción. Algunos motores de IA pueden explicar palabras en contexto.                                                                             |
| [Campos de texto](https://eigenlux-ai.github.io/interline-translator/es/?lang=es#panel-2)       | Comprueba que la opción **Ajustes → General → Traducción en campos de texto** esté activada. Escribe un borrador y pulsa **Espacio tres veces** rápidamente para sustituirlo por la traducción. Tienes unos segundos para deshacer el cambio. |
| [Subtítulos de YouTube](https://eigenlux-ai.github.io/interline-translator/es/?lang=es#panel-3) | Haz clic en el botón **CC** de Interline en el reproductor para traducir los subtítulos de esta reproducción. El botón de ajustes contiguo permite cambiar la vista, el idioma y el motor.                                                    |

El idioma de escritura puede ser distinto del idioma de lectura. Cambia el atajo a 2–5 espacios seguidos o empieza un borrador con `/en` o `en:` para traducir solo ese borrador al inglés.

Algunas páginas del navegador, como `chrome://extensions` y `about:addons`, bloquean las extensiones. Ciertos sitios y editores también restringen la traducción.

**Capturas de pantalla** · [Tarjeta de selección](./assets/store/chrome/es/screenshot-2-select.jpg) · [Traducción de borradores](./assets/store/chrome/es/screenshot-3-reply.jpg)

## Subtítulos de YouTube

Interline usa los subtítulos existentes en vídeos, Shorts, reproductores integrados y emisiones en directo, incluido DVR. Puede dar prioridad a los subtítulos humanos ya disponibles en tu idioma. No transcribe el audio. La traducción automática de subtítulos viene desactivada por defecto y es independiente de la traducción de páginas.

Si las traducciones se retrasan en un vídeo con subtítulos sincronizados, elige **Pausar y preparar** para traducir las líneas siguientes. Selecciona **Seguir reproduciendo** cuando quieras seguir. La reproducción nunca se reanuda sola. Para subtítulos en directo, prueba con un motor más rápido.

Ajusta la apariencia y los límites de solicitudes o exporta el diagnóstico en **Ajustes → Subtítulos de vídeo**. Borra las traducciones de subtítulos en **Ajustes → Caché**.

[Probar el interruptor de subtítulos](https://eigenlux-ai.github.io/interline-translator/es/?lang=es#panel-3) · La demo combina subtítulos de ejemplo con una escena generada por IA.

## Elige tu motor de traducción

Usa el Traductor de Google o conecta **OpenAI, Anthropic, Google Gemini, OpenRouter** o un endpoint compatible con la API de OpenAI o Anthropic. Un servicio local como Ollama también funciona si se configura con un endpoint compatible. Los proveedores pueden cobrar por el uso o establecer cuotas.

Con un motor de IA puedes definir el tono, editar las instrucciones y mantener la coherencia terminológica con un glosario. Las reglas por sitio permiten traducir automáticamente los sitios coincidentes u omitirlos. La interfaz admite 12 idiomas, incluido el árabe de derecha a izquierda, y puedes cambiarla de forma independiente del idioma de lectura.

## Cómo se tratan los datos

- Interline no tiene sistema de cuentas, analíticas, telemetría ni intermediario de traducción. Tu navegador envía el texto directamente al proveedor elegido, incluido Google en el motor integrado. Las solicitudes pueden incluir borradores, subtítulos y las credenciales necesarias para autenticarse.
- Las solicitudes de IA pueden incluir el título de la página, el texto cercano y las entradas coincidentes del glosario. Si activas **Usar el contexto de la página**, el proveedor también recibe hasta los primeros 8000 caracteres de la página, incluido el texto al que aún no te has desplazado.
- Los ajustes, las claves de API y las traducciones en caché se guardan localmente. Por defecto, las copias de seguridad excluyen las claves de API, las cabeceras personalizadas y los parámetros de consulta de los endpoints. Una exportación confirmada aparte los incluye en texto sin cifrar. Mantén las copias de seguridad en privado.

[Política de privacidad](./PRIVACY.md)

## Compilar desde el código fuente

Necesitarás Git, Node.js 22.12+ y pnpm 10.7.1.

```sh
git clone https://github.com/eigenlux-ai/interline-translator.git
cd interline-translator
pnpm install --frozen-lockfile
```

- **Chrome** — Ejecuta `pnpm build`. Abre `chrome://extensions`, activa el modo de desarrollador y carga `.output/chrome-mv3/` como extensión descomprimida.
- **Firefox** — Ejecuta `pnpm build:firefox`. Abre `about:debugging#/runtime/this-firefox` y carga `.output/firefox-mv3/manifest.json` como complemento temporal.

## Desarrollo

Interline usa WXT, React, Mantine y TypeScript, a partir de [aie-wxt-mantine-surface-template](https://github.com/AIE-Templates/aie-wxt-mantine-surface-template).

| WXT                             | Chrome       | Firefox              |
| ------------------------------- | ------------ | -------------------- |
| Desarrollo (HMR)                | `pnpm dev`   | `pnpm dev:firefox`   |
| Compilar desde el código fuente | `pnpm build` | `pnpm build:firefox` |
| ZIP                             | `pnpm zip`   | `pnpm zip:firefox`   |

```sh
pnpm compile
pnpm lint
pnpm test
```

[Contribuir](./CONTRIBUTING.md) · [Guía del sitio web](./website/README.md) · [Recursos para tiendas](./assets/store/README.md)

[Informar de un error](https://github.com/eigenlux-ai/interline-translator/issues/new?template=bug_report.yml) · [Solicitar una función](https://github.com/eigenlux-ai/interline-translator/issues/new?template=feature_request.yml) · [Pull requests](https://github.com/eigenlux-ai/interline-translator/pulls)

Incluye la versión de tu navegador y los pasos para reproducir el problema. No incluyas claves de API, contenido privado de páginas ni copias de seguridad en incidencias públicas.
