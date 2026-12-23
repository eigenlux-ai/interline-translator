# Chrome Web Store assets

This directory is also the shared baseline for other browsers. See the [store asset index](../README.md) for Firefox, Edge and Safari overrides, and [CHROMEWEBSTORE.md](./CHROMEWEBSTORE.md) for Chrome submission details.

## Upload files

`global/` holds the default English set. `zh_CN`, `zh_TW`, `ja`, `ko`, `fr`, `de`, `es`, `ru`, `pt`, `it` and `ar` hold the localized sets. Upload the `pt` set for both Brazilian and European Portuguese. Each directory contains:

| File                       | Use                                                               |
| -------------------------- | ----------------------------------------------------------------- |
| `screenshot-1-read.jpg`    | A web page with each translation below its paragraph              |
| `screenshot-2-select.jpg`  | The card for a selected sentence                                  |
| `screenshot-3-reply.jpg`   | A reply translated in place, with the original draft beside it    |
| `screenshot-4-youtube.jpg` | Bilingual subtitles and the controls Interline adds to the player |
| `screenshot-5-engines.jpg` | The Engines settings, with the free engine and connected services |
| `promo-small.jpg`          | Small promotional tile, 440 × 280                                 |
| `promo-marquee.jpg`        | Marquee, 1400 × 560; also the website's share image               |
| `summary.txt`              | Short description, identical to the manifest's                    |
| `listing.txt`              | Full description                                                  |

Screenshots are 1280 × 800 and go up in the order shown. Submit the extension ZIP separately.

## What the images show

- The interface inside every browser window is captured from the built extension. The headings, window frame, background and the card showing the original draft are drawn in Elyx.
- The web pages, people and posts are fictional. The subtitle scene plays on a sample page that stands in for YouTube, with original artwork from `source/`.
- A local adapter returns the reviewed translations in `scripts/store/scenes/copy.mjs`. No request reaches a translation service, so the images do not measure translation quality. The connected engines in the settings screenshot are sample entries without real keys.
- English shows a French page. The other languages show an English page.

## Updating

Install the [Elyx CLI](https://www.npmjs.com/package/@elyx-design/cli) and ffmpeg, and set `CHROME_FOR_TESTING` to a Chrome for Testing binary. Rendering uses macOS system fonts.

```sh
pnpm build
pnpm store:capture        # all languages, or name some: pnpm store:capture ja ko
pnpm store:render
pnpm store:check
```

- `scripts/store/scenes/` holds the sample pages, their text and the capture script. Captures are saved in `elyx/interline/resources/assets/store/`, which the website also uses.
- `elyx/interline/flows/Store.elyx` holds the layouts, and `elyx/interline/tokens/store/` the headings and typefaces of each language.
- Look at every image after rendering. The check covers files, dimensions and descriptions, not appearance.
