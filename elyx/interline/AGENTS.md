# Project context

This is an Elyx design project. `.elyx` files contain the designs, and
`elyx.json` contains project settings.

## About this project

Interline · 行间 helps people read, write and watch videos across languages.
This workspace records version 1.3.1 of the extension and its public website.
Use the running product and the repo-relative `meta.code` links when checking
the baseline against source.

Open `index.elyx` for the project overview. It starts with all nine desktop
settings sections, followed by narrow layouts, product examples and the
website. The `blocks/directory.elyx` board at the bottom links to every screen and state.
When adding a screen, include it in the directory and its flow board.

- `DesignSystem.elyx` covers tokens, controls, style previews and icons.
  `controls/react-icons.elyx` imports the actual React exports from the
  repository. Keep this project inside the checkout to resolve that import.
  The product screens use editable native layers and tintable SVG assets.
  Their `meta.code` references identify the corresponding implementation.
- `flows/Settings.elyx`, `flows/TabletSettings.elyx`, `flows/NarrowSettings.elyx`
  and `flows/EnglishSettings.elyx` each show all nine sections. See
  `flows/MobileDetails.elyx` for narrow actions and `flows/Licenses.elyx`
  and `flows/LocalizedLicenses.elyx` for long lists.
- `flows/Website.elyx` shows Chinese and English, desktop and mobile, the
  three experience tabs and an expanded FAQ.
- Extension colors follow `src/react-app/managers/VisualManager/theme.ts`
  and `color-ramps.ts`. Change the appearance context to `dark` to inspect
  the dark palette. The host article and website have independent colors.
- `flows/SettingsByContext.elyx` uses measured layouts. Choose one of
  `media=tablet` (1024 px), `media=mobile` (390 px) or `lang=en` (1440 px).
  The default is Chinese at 1440 px. Appearance can be combined with each.
  These are discrete captures. Use `flows/Responsive.elyx` to compare them.
- `tokens/metrics.elyx` uses local macOS fonts for the UI, serif, monospace
  and translation families, including Palatino Italic for English samples.
  Check line breaks against the extension when
  substituting the preferred fonts in the theme.
- Connections indicate destinations. Dense overview boards hide the lines by
  default. Check event handling, timing and permissions in the implementation.
  Translation, provider and cache states use local sample data. The video
  stage isolates Interline's controls from the host player's interface.

## Structure

A sensible structure to follow when creating components is to place them in directories like these:
    controls/
    blocks/
    screens/
    flows/
    resources/
        assets/
        fonts/

- 'controls' contains buttons, toggles, text fields, and other small interface elements.
- 'resources/assets' contains images and icons, and 'resources/fonts' contains fonts.
- 'blocks' contains larger reusable pieces such as dialogs, popovers, navigation bars, and panels.
- 'screens' contains the complete windows or pages that make up the product.
- 'flows' brings screens together to explain a journey or product behavior.

## Working in this project

- Follow the patterns in existing `.elyx` files.
- Preserve the project's established design language and conventions.
- Edit shared tokens, controls and blocks at their source. Keep screen-specific
  overrides local and verify both appearances after a shared change.
- Run `elyx normalize -w` on changed designs and `elyx diagnostics` from this
  directory. Run `node tools/check.mjs` to check screen coverage, navigation,
  connection targets, source references, React icon exports and color ramps.
- Before committing a baseline, run `node tools/check.mjs --render`. It renders
  every board and screen in both appearances, checks the settings contexts,
  and compares embedded instances with their standalone screens. Inspect the
  PNGs in the temporary directory printed by the command.
- After changing shared files outside the desktop editor, save pending edits
  and use View → Reload. The open canvas can retain old variants or font
  tokens even when CLI renders are correct. Inspect the actual canvas at
  reading size. In `flows/Display.elyx`, check both English views for the ten
  style choices, both typefaces, complete sample text and “Download model”.
  Inspect the relevant screen and flow together when checking other changes.
- Keep this file current as the project evolves.
