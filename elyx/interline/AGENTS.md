# Project context

This is an Elyx design project. `.elyx` files contain the designs, and
`elyx.json` contains project settings.

## About this project

Interline · 行间 helps people read, write and watch videos across languages.
This standalone workspace records version 1.3.1 of the extension and its
public website. Keep the complete design, sample data and preview setup in
this directory. Use local design assets, tokens and components throughout.

## Setup

Install Node.js, pnpm and the Elyx CLI. From the directory containing
`elyx.json`, run these commands before opening the canvas or rendering.

```sh
elyx --version
cd code
pnpm install --ignore-workspace --ignore-scripts --frozen-lockfile
cd ..
node tools/check.mjs
elyx diagnostics
```

The private package in `code/` has its own `pnpm-lock.yaml`. Keep the
development dependencies installed so Elyx can resolve the React types
and discover every control. After moving the design or updating the lockfile,
repeat the installation. Exclude `node_modules/` when copying or sharing
the project. The controls render directly in Elyx without a dev server.

## Boards and controls

Open `index.elyx` for the project overview. It starts with all nine desktop
settings sections, followed by narrow layouts, product examples and the
website. The `blocks/directory.elyx` board at the bottom links to every screen and state.
When adding a screen, include it in the directory and its flow board.

- `DesignSystem.elyx` covers tokens, controls, style previews and icons.
  Prefer Mantine components for controls. Use native layers for screen
  composition, connections and states that require layout or CSS the
  Elyx renderer cannot reproduce.
- `code/RenderRoot.jsx` provides Mantine styles, the local theme from
  `code/theme.js` and the selected appearance. Keep preview adjustments
  in `code/`. Avoid imports or implementation links outside this project.
- `controls/` exports shared instances of Mantine components and local
  adapters. `code/Appearance.jsx` supplies the two-card typeface picker.
  Each instance sets its locale so Chinese and English can share a board.
  The ten style swatches retain native layers because Elyx 1.0.1 draws
  dashed, dotted and wavy text decorations as solid lines.
- `controls/icons.elyx` shows 30 local SVG assets from `resources/assets/`.
  The inline glyphs in `code/icons.jsx` inherit the controls' colors.
- `flows/Settings.elyx`, `flows/TabletSettings.elyx`, `flows/NarrowSettings.elyx`
  and `flows/EnglishSettings.elyx` each show all nine sections. See
  `flows/MobileDetails.elyx` for narrow actions and `flows/Licenses.elyx`
  and `flows/LocalizedLicenses.elyx` for long lists.
- `flows/MobileNavigation.elyx` shows the mobile settings drawer. The menu
  button in `blocks/mobile-header.elyx` opens the matching screen in
  `screens/mobile/drawers/`. Keep the original screen intact beneath the
  scrim and panel from `blocks/navigation-mobile.elyx`. Close, the scrim and
  the active row return to that exact screen, including any draft. The other
  eight rows open their sections. Menus and dialogs inherit the header of
  the screen behind them.
- The drawer frames are static snapshots. Connections show tap destinations.
  The panel metadata describes motion, reduced motion, focus and scroll
  behavior for implementation. These examples do not run animations or
  simulate swipe gestures and keyboard events.
- `flows/Website.elyx` shows Chinese and English, desktop and mobile, the
  four experience tabs and an expanded FAQ. In the subtitle example,
  “Show translation” links the bilingual and original-only screens for the
  same language and width. Both use `blocks/site-subtitle-examples.elyx`
  and the editable player in `blocks/site-subtitles.elyx`. The illustration
  keeps `subtitle-scene.png` fixed. The website slides the thumb, shifts the
  source line and fades the translation. With reduced motion, the thumb
  switches instantly and the source line stays still. Only the translation
  fades in (180 ms) and out (140 ms). Elyx shows the two static endpoints.
  Keep changes local to these website blocks so the extension player
  remains independent.
- `flows/WebsiteLanguages.elyx` pairs each closed language picker with its
  open menu at desktop and mobile widths. The picker in
  `blocks/site-language.elyx` shows all 12 native names. Five choices link
  to prototype screens for Simplified Chinese, English, German, Japanese
  and Arabic. The live website supports all 12 destinations. The trigger,
  current choice and outside area return to the current language's home.
- `blocks/site-locale-views.elyx` covers the first viewport for German
  line lengths, Japanese type and Arabic right-to-left layout. Preserve
  the left-to-right source excerpt and directional isolates in Arabic
  copy when changing mixed-script text.
- `flows/Store.elyx` holds the browser store images: five screenshots, the
  small tile and the banner. Copy, typefaces and captures for each language
  live in `tokens/store/`; Simplified Chinese is the default and the `lang`
  context selects the others. The captures in `resources/assets/store/` show
  the real extension and also illustrate the website. Refresh them with
  `pnpm store:capture` from the repository root, then run `pnpm store:render`.
- Keep all six ramps in `tokens/palette.elyx` and `code/palette.js` in sync.
  Change the appearance context to `dark` to inspect the dark palette.
  The host article and website have independent colors.
- `flows/SettingsByContext.elyx` uses measured layouts. Choose one of
  `media=tablet` (1024 px), `media=mobile` (390 px) or `lang=en` (1440 px).
  The default is Chinese at 1440 px. Appearance can be combined with each.
  These are discrete captures. Use `flows/Responsive.elyx` to compare them.
- `tokens/metrics.elyx` uses local macOS fonts for the UI, serif, monospace
  and translation families, including Palatino Italic for English samples.
  Check line breaks on desktop and narrow boards after font substitutions.
- Connections indicate destinations. Dense overview boards hide the lines by
  default. Translation, provider and cache states use local sample data.
  The video stage isolates Interline's controls from the host player's interface.

## Structure

- `code/` contains the standalone Mantine package and preview components.
- `tokens/` defines shared colors, typography and dimensions.
- `controls/` contains buttons, toggles, text fields and other small components.
- `resources/assets/` contains images and icons. Store bundled fonts in `resources/fonts/`.
- `blocks/` contains reusable dialogs, popovers, navigation bars and panels.
- `screens/` contains complete windows and pages.
- `flows/` brings screens together to show a journey or behavior.

## Working in this project

- Follow the patterns in existing `.elyx` files.
- Preserve the project's established design language and conventions.
- Edit shared tokens, controls and blocks at their source. Keep screen-specific
  overrides local and verify both appearances after a shared change.
- Override the complete `props` map on a code instance. A label-only map
  replaces the size, variant and disabled state too. Use scalar props in
  Elyx and assemble arrays, callbacks and icon slots in the local adapters.
  Code components show a static state. Keep open menus and transitions in
  connected screens.
- Run `elyx normalize -w <file>` on each changed design and `elyx diagnostics`
  from this directory. Run `node tools/check.mjs` to check local imports,
  screen coverage, navigation, connections, SVG icons and color ramps.
- Before committing a baseline, run `node tools/check.mjs --render`. It checks
  the code preview statuses and provider, renders every board and screen in
  both appearances, checks the settings contexts and compares embedded
  instances including props with their standalone screens. It counts known
  CSS limitations and fails on unexpected warnings. Inspect the PNGs in the
  temporary directory printed by the command.
- After changing shared files outside the desktop editor, save pending edits
  and use View → Reload. The open canvas can retain old variants or font
  tokens even when CLI renders are correct. Inspect the actual canvas at
  reading size. In `flows/Display.elyx`, check both English views for the ten
  style choices, both typefaces, complete sample text and “Download model”.
  Inspect the relevant screen and flow together when checking other changes.
- Keep this file current as the project evolves.
