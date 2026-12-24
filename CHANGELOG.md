# Changelog

## 1.4.1 — 2026-12-24

- Remove placeholders such as `{{0}}` that an AI engine adds to plain text. They appeared around author names on X, next to a repeated name. Translations already in the cache are cleaned when used.
- Hide formatting placeholders while a page translation is still streaming.

No new browser permissions. Existing settings and cached translations remain compatible.

## 1.4.0 — 2026-12-23

- Translate drafts that contain images, mentions, embeds, tables or a mail signature. The text is translated around them, and Undo restores the original draft. When an editor or a reply cannot keep them, the draft stays unchanged and a notice says why.
- Translate only the focused field when it sits inside a rich editor. Keep line breaks and paragraphs in Lexical, Slate, TipTap, Quill and ProseMirror, translate ProseMirror drafts in Firefox, and leave the caret behind the translation.
- Recognize and skip revealed passwords, including autofilled ones, and fields marked as one-time codes or payment cards.
- Keep the input hint and Undo working in modal dialogs, editable frames and scrolled pages. Undo restores paragraphs as well as text, and says so when it cannot restore the original.
- Keep the input hint and Undo button off the page's own controls. In Gmail's full-window composer they covered Send.
- Reuse cached page translations when expert templates or page context are in use, so visiting a page again no longer pays for the same text.
- Apply the glossary together with expert templates, and retry skipped paragraphs with the page's own prompt.
- Give reasoning models time to think: up to five minutes of silence once the engine has answered, and up to a minute when validating an engine. In Firefox, turn on reasoning for the engine to get the longer wait. Draft translation keeps its limit of 30 seconds.
- Remove Interline's own output token limit for subtitles. Retry failed subtitles within limits, and follow the `Retry-After` of AI engines.
- Translate streamed text as whole paragraphs, and wait for constantly changing text to settle instead of sending every value.
- Tell Simplified from Traditional Chinese when deciding what to skip, and keep the original visible when a translation fails in translation-only mode.
- Keep translations on pages that mark their root element as not translatable.
- Ask before importing a backup that would erase saved API keys, headers or address parameters, naming the engines.
- Ignore clicks scripted by a page on controls that spend quota, save settings or open tabs, and check who asks the background to call an engine.
- Leave unsent drafts next to a selection out of the context sent with it.
- Copy from the selection card on http pages, read aloud in the language of the text, and report settings that could not be saved.
- Say what the extension does in its name, in every language. The short name stays Interline.
- Keep the gap between an inline translation and its source when they run in opposite directions, and keep punctuation in place in captions of either direction.
- Restore YouTube captions that Interline turned on when the video changes, and keep the player overlay in place.

No new browser permissions. Existing settings remain compatible. Page overviews are now stored in the local translation cache. Some cached translations made with a user template or page context are requested once more. Engines that cannot stream replies no longer pass validation.

## 1.3.1 — 2026-12-17

- Ask before validating imported engines that use remote HTTP connections. The warning lists the servers without revealing paths or query parameters. Local loopback addresses are exempt.
- Keep translations visible for height-limited comments and put the final translated paragraph before the reply box. Preserve comment translations when a form opens, shows a validation message or is replaced.
- Translate questions and articles inside forms independently of the surrounding text. Keep translations next to the prose around inline forms and keep drafts out of page translation.
- Preserve later paragraphs when a site highlights or edits part of the first paragraph. Keep reply editor text nodes intact when turning off translation.
- Translate cloned list rows independently and remove translations from recycled rows even while they are off the page.
- Keep keyboard focus on the controls when screen reader users open and close the translation panel.
- Prevent duplicate input translation requests when an editor rewrites its frame. Leave spaces untouched when the browser cannot verify the frame's site.
- Keep new spaces, formatting and inline images added to a draft while input translation is in progress.
- Keep Undo available when a text field scrolls to show the end of a long translation.

No new browser permissions or changes to stored settings.

## 1.3.0 — 2026-12-12

- Translate content inside sub-frames, such as embedded forms and app shells. The top page still owns the on/off state, and every frame follows it.
- Re-translate a page, a selection or video subtitles while skipping cached results, from the floating-ball panel, the selection card or the subtitle panel.
- Add a Cache section to the settings page: see how many page and subtitle translations are stored, clear either kind, and choose whether the cache is on, how long entries last and whether use renews them. Changes that delete entries, including importing a backup or restoring defaults, show how many entries will be removed and ask first.
- Never switch to another translation service on its own. An engine in use can no longer be deleted or switched off, and edits to a validated engine take effect only after it validates again.
- Keep custom headers and base-URL query parameters on every provider request, and separate cache entries by custom headers.
- Keep drafts out of page translation and page summaries: editable regions and code editors are skipped, and summaries leave out collapsed sections and pages that opt out of translation.
- Make **Undo** after input translation safe in common editors (Quill, CodeMirror, ProseMirror, TipTap, Monaco) and plain fields. Undo restores the original only while the field still holds the inserted translation, keeps each editor's own undo history intact, and never removes later edits.
- Refine the settings page, floating ball, selection card and subtitle controls: clearer focus rings, contrast, motion and confirmations, accessible names in all 12 languages, and controls that wrap on narrow windows.
- Translate drafts in frames whose top page has no web address, and apply site rules of the embedding page to input translation.
- Upgrade Mantine to 9.9.1.

No new browser permissions. Existing settings and cached translations remain compatible; the cache defaults to on, 30 days, renewed on use.

## 1.2.1 — 2026-11-26

- Fix a loop that made translated navigation tabs flicker as they moved into an overflow menu. On GitHub, the license tab now keeps its translation when it folds into **More** and when it returns to the tab bar.
- Keep in-page panels in sync with sites that switch between light and dark themes. Apply the latest saved appearance preference across open extension views.
- Let input methods handle Tab while composing text in extension dialogs and respect Tab presses already handled by a control.

## 1.2.0 — 2026-11-16

- Initialize the translation target from the browser language on first use; the interface follows that target. Input translation targets English and starts disabled for English browsers. Settings from earlier versions are preserved, including profiles that never saved a change.
- Build every browser target as Manifest V3. Firefox 140 or later declares its data permissions, keeps HTTP translation endpoints such as local Ollama reachable, and ships a reproducible source archive. Safari requires 18.4 or later.
- Name every selectable language in pickers and AI prompts, and treat regional and script variants of a language consistently.
- Exclude all custom headers as well as API keys from default backups; include them only in the confirmed credential export.
- Deliver input translation, settings saves, subtitle diagnostics export and subtitle cache clearing reliably on browsers without native asynchronous message replies.
- Recover editor translation in blank and embedded document frames, including editors that rebuild their document, and keep it working when a busy page delays the editor channel or a request goes unanswered.
- Apply inherited site restrictions to blank editor frames and to compose windows opened by a site; keep input translation disabled when a frame's site cannot be resolved.
- Return only the error name and message to pages when a translation fails, without provider request or response details.
- Let paused subtitle buffers finish when late human captions cover only part of a cue.
- Wait for complete selection translations before offering vocabulary notes.
- Restore editor handshake compatibility with Chrome 116–118 and localize provider-validation failures.

No new browser permissions; `alarms` now also retries saving initial preferences after a temporary storage failure. Existing settings and cached translations remain compatible. The manifest default locale is now English.

## 1.1.1 — 2026-11-13

- Detect subtitle translation falling behind playback and offer an explicit pause to prepare upcoming translations for ordinary videos. Live streams suggest switching to a faster engine.
- Preserve completed translations when retrying a stalled buffer and keep subtitle buffering intact across embedded-player fullscreen transitions. Playback resumes only on request.
- Refine buffering prompts and progress labels across all 12 interface languages.
- Sync the upstream surface template to v2.0.0 and update the build dependencies. Fix focus-listener cleanup, editor selection boundaries, numeric settings drafts, modal accessibility labels and RTL text measurement.

No new browser permissions. Existing settings and cached translations remain compatible. Buffering remains limited by the selected translation engine's throughput.

## 1.1.0 — 2026-11-12

- Add independent YouTube subtitle translation with player controls, bilingual display, configurable appearance, target language and engine, and optional automatic activation.
- Support watch pages, Shorts and embedded players, with caption-track recovery across SPA navigation, seeking and player replacement. Prefer existing human-created target-language captions when requested.
- Add bounded live subtitle updates and DVR recovery; preserve final sentence growth while earlier translations are pending.
- Bound retained subtitle track caches, add retry jitter and cooldown handling, reset fetch failure budgets after successful recovery, and provide local subtitle diagnostics and a separate translation-cache clear action.
- Render player controls through shared Mantine satellite surfaces, bundle Shadow DOM styles without cross-origin extension CSS requests, and refresh the WXT build dependencies.
- Refine subtitle settings across all 12 interface languages, keep General first in navigation, adapt form columns to available space, and correct preview text direction in RTL interfaces.
- Add an experimental Safari system-fullscreen subtitle output for local testing; the Chrome ZIP does not include a Safari app.

No new browser permissions. Existing settings and cached translations remain compatible. Automatic subtitle translation is off by default; captions must be available from YouTube.

## 1.0.10 — 2026-11-11

- Refine the settings workspace with persistent navigation, grouped controls, and side-by-side translation previews.
- Unify the settings page and in-page panel with warm-white daylight and obsidian night palettes, clearer control states, and consistent typography.
- Improve segmented controls and multi-select keyboard focus styling, and refine layouts on smaller screens.
- Prevent long localized labels, style previews, and glossary presets from being clipped; align Arabic previews with right-to-left layouts.

No new browser permissions. Existing settings and cached translations remain compatible.

## 1.0.9 — 2026-11-10

- Add a translation typeface switch to the in-page panel. Choosing the page font keeps translations in the site's own typeface; with the default "Match page" style they then match the source's font, size, weight and colour (#2).
- Pick the written-hand typeface by target language instead of always using Chinese kai: kai for Simplified Chinese, kai shu for Traditional Chinese, kyokasho for Japanese, myeongjo for Korean, serif italic for Latin, Cyrillic and Greek scripts, and naskh for Arabic. Only fonts already on the system are used. Without them, translations fall back to the page's own font.
- Fix the input translation hint, where the loading spinner rendered as a blank square.

No new browser permissions. Existing settings and cached translations remain compatible.

## 1.0.8 — 2026-11-04

- Make the selection translation card draggable by its header. The new position lasts for the current card; a new selection re-anchors it.
- Leave API keys out of configuration exports by default. Exporting with keys is a separate action behind a plain-text warning.
- Label the Anthropic-compatible example Base URL as a third-party service. A blank Base URL still uses the official Anthropic endpoint.
- Reduce per-page memory: ship only the Mantine component styles the in-page UI uses (float-ui CSS 262 KB → 158 KB), load satellite styles only while satellites exist, cap the re-injection HTML cache, and clean up removed content inside shadow roots.
- Upgrade zod and @ai-sdk/provider-utils to fix GHSA-mrhx-c7xc-m3w5 and GHSA-866g-f22w-33x8.

Thanks to Rito-492 for the first external contribution. No new browser permissions. Existing settings and cached translations remain compatible.

## 1.0.7 — 2026-10-31

- Fix translation lifecycle, page traversal, placeholder handling and input replacement regressions.
- Prevent stale provider settings requests from overwriting newer configuration and tighten loopback URL validation.
- Correct Gemini model capability detection and thinking parameters.
- Ignore outdated asynchronous satellite stylesheet refreshes so newer styles remain applied.

No new browser permissions. Existing settings and cached translations remain compatible.

## 1.0.6 — 2026-10-22

- Snap the floating ball to the nearest edge when dragging is cancelled or pointer capture is lost, and use the latest pointer position when settling a drag.
- Widen the floating panel to 328px. Open beside the ball when neither above nor below has enough room, keep it within the viewport, and scroll internally when needed.
- Add panel expand/collapse animations that follow the ball position and respect reduced-motion preferences. Fix display-mode indicator alignment during and after these animations.
- Expand the settings layout to 1280px and remove the narrower inner section limit.
- Add a localized About section with version and project links, data/model source explanations, and open-source license notices, including the foundation template and WXT. Update the project copyright holder to Eigenlux.

No new browser permissions. Existing settings and cached translations remain compatible.

## 1.0.5 — 2026-10-21

- Restore immediate floating-ball dragging when the pointer moves while held, while retaining long-press dragging, edge snapping and saved placement.
- Clear the drag state when pointer capture is lost.

No new browser permissions. Existing settings and cached translations remain compatible.

## 1.0.3 — 2026-09-16

- Translate the whole sentence when a site wraps part of it in a custom element. Previously only the wrapped phrase was translated: the rest of the heading or paragraph stayed in its original language and the translation appeared in the middle of the sentence.
- Remove leftover placeholder braces from a translation when the engine mangles the formatting markers, so no stray `{{`/`}}` characters remain in the text.

No new browser permissions. Existing settings and cached translations remain compatible.

## 1.0.2 — 2026-09-08

- Revise localized interface and store copy, and translate previously hardcoded interface text.
- Keep input translation settings live in existing tabs, preserve edits made while translation is pending, and stop page translation when a site is disabled.
- Cancel stale selection, annotation and free machine translation requests; prevent translators from restarting after their extension context is invalidated.
- Prevent stale configuration reads and backup file reads from overwriting newer settings or selections. Report backup success only after saving completes.
- Refresh translations when inline source content changes, validate provider parameters as configured, and keep requests with different model or prompt settings separate.
- Split page discovery into short tasks and batch source checks and old-translation cleanup during dynamic updates to reduce repeated DOM work.

- Preserve page overviews and per-paragraph context across translation toggles so previously translated paragraphs reuse their cache when scrolling.
- Enforce cache expiry on reads, prevent cache-key collisions and cleanup races, preserve detected source languages on cache hits, and share settings snapshots safely across components.

No new browser permissions. Existing settings remain compatible. The cache-key format changes in this release, so existing translation entries are regenerated on first use.

## 1.0.1 — 2026-09-07

- Fix page translation starting on content clipped by nested scroll containers. Use browser intersection updates for initial and dynamic content, retaining the 300px viewport preload margin.
- Limit page translation to two active batches. Defer unsent content when it leaves the viewport, and prioritize the current viewport when a slot becomes available.
- Recheck source identity and visibility after language detection; ignore callbacks from stopped translation sessions.
- Replace store artwork with captures of the actual extension in English, Chinese, Japanese and Korean. Refresh listing copy, READMEs, privacy details and contribution links; remove obsolete README SVGs.
- Localize the provider quick-add description across all 12 interface languages.

No new browser permissions. Existing settings remain compatible.
