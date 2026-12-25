# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.29.5] - 2026-12-25

### Fixed

- `<wuik-code-field>`: the line numbers could sit a row off the text, a few hundred lines down (seen in character-viewer-web: the bold number of the marked line one row above the marked row, from line 1072 of a block of 273 lines). The gutter and the coloured layer were scrollers of their own, set from the textarea's scroll only when it fired a scroll event; making either again (a new colouring, a new text) reset or clamped its own offset and nothing set it back (measured: textarea and gutter at 3032, layer at 3011). They are now moved by the textarea's scroll (a transform, read again after each repaint, on resize and once after opening), so they have no offset of their own. The row height is one value for the numbers, the text and the mark, a whole number of pixels (`round(up, 1.5 * font size, 1px)`: 20 px, not 19.5), so a row starts on a whole pixel. A read only field set up before it is shown (in a closed dialog, or hidden) now opens on its marked line when it gets a size: it opened at the top, or a few lines off, as the line height was not known.

## [0.29.4] - 2026-12-24

### Added

- `<wuik-code-field marked-line>`: points at a line of the text, in the gutter's numbers (`first-line`): its number on a grey cell, two thin lines and a faint tint behind its text (neutral: not the focus amber, not the error red; every syntax colour keeps 4.5:1 on it), no alert (that is `setProblem`). A read-only field opens on it, three lines below the top, with the caret at its start.

## [0.29.3] - 2026-12-24

### Changed

- Faster to build, for every app: a component's styles are one constructed stylesheet shared by all its instances (`adoptedStyleSheets`), not a `<style>` each instance has parsed again. Where the browser has none (jsdom), the `<style>` stays, as before. Measured in Chromium with the CPU slowed 4 times, 300 elements: connecting a `<wuik-list-row>` went from 0.3 to 0.55 ms to 0.04 ms, and the whole row (create, connect, layout) from 1.1 to 1.9 ms to 0.7 to 1.2 ms.
- `<wuik-list-row>` makes its tooltip only when the row is `truncate`. A row has one shadow root instead of two; a `truncate` row is the same as before.

## [0.29.2] - 2026-12-24

### Added

- `<wuik-code-field first-line>`: the number of the first line of a block taken from a longer file. The gutter, `setProblem` and its "Line N" message count from it. Without it, or with anything but a whole number from 1, the numbers start at 1 as before.

### Changed

- A read-only `<wuik-code-field>` opens at its start: when its text is set, the caret and the scroll are on the first line. Focusing it (a dialog does) no longer scrolls to the last lines. A field written in is unchanged.

## [0.29.1] - 2026-12-24

### Changed

- The magnifier of a search `<wuik-text-input>` is a small inline SVG: its handle leaves the ring at 45 degrees and ends outside it, so it no longer reads as the letter Q.
- `<wuik-field-pair>`: its `error` is said once, under the pair, and describes the group; both boxes are outlined (through a new `invalid` attribute of `<wuik-text-input>`, which outlines a box and marks it invalid without a message of its own). Before, the same message was given to each box and read twice.


## [0.29.0] - 2026-12-24

### Added

- `<wuik-code-field label>`: a field for code, after character-editor's `code-editor.ts`. Line numbers, a coloured layer under a transparent textarea (the caret, the selection and the screen reader are the browser's), a marked line and a message for a problem (`setProblem`), Tab that types a tab and Escape then Tab to leave, and cancelable `wuik-undo` and `wuik-redo` for an app that has its own history. The colouring is the app's (`highlight`: tokens of type comment, string, number, keyword or function); it falls back to plain text when the tokens do not add up to the text, so the layer never drifts from the caret.
- The `--wuik-syntax-comment`, `-string`, `-number`, `-keyword` and `-function` colour tokens, in both themes, each measured at 4.5:1 or more on the surface.
- `<wuik-field-pair label first second>`: two short number boxes on one row with one name for both (a position, a range), as three editors made by hand. `first-label` and `second-label` caption the boxes; `wuik-input` and `wuik-change` carry both values.
- `<wuik-slider show-label>` and `<wuik-color-picker show-label>` draw their `label` as text over the control.
- `<wuik-panel heading-level>` makes the panel's header a heading of that level.
- `type="search"` draws a magnifier at the start of the field.
- A tab follows the `label` attribute of its panel when it changes: no more writing into the tab strip's shadow root.

### Changed

- The error bubble of a compact `<wuik-text-input>` is shifted back into the window when the field is near an edge.
- The tooltip of a cut `<wuik-list-row truncate>` says the second text too, under the first, and shows when only the second text is cut.
- `<wuik-locale-switcher>` is named "Language" ("Langue") when the app gives no `label`.

### Fixed

- An open `<wuik-dialog>` is visible to Playwright (`toBeVisible()`): its host covered nothing, the dialog being in the browser's top layer; it now covers the window while open, the pointer going through it.

## [0.28.0] - 2026-12-24

### Added

- `focus()` on the host of `<wuik-button>`, `<wuik-text-input>`, `<wuik-select>`, `<wuik-slider>`, `<wuik-color-picker>`, `<wuik-checkbox>`, `<wuik-switch>`, `<wuik-file-button>`, `<wuik-list-row>`, `<wuik-tag>` and `<wuik-nav-item>` gives the focus to the native control inside.
- `<wuik-dialog close-label="…">` names the close button, which is also the part `close-button`.
- `<wuik-list-row truncate>` keeps the main text on one line with an ellipsis and shows the whole text in a tooltip, only while it is cut; `<wuik-tooltip visual-only>` leaves out the `aria-description` for a text that is the trigger's name already.
- The accessibility tree of each section of the dev page and of the open dialogs is kept as a test (`tests/visual/aria-tree.spec.ts`).

### Changed

- The error of a `compact` `<wuik-text-input>` is drawn as a bubble under the field while the pointer is on it or the focus is in it (it was an outline and a `title`).
- `<wuik-select>` has its value before it is in the page: the value set, else the option marked `selected`, else the first option.
- The warning sign of an empty `<wuik-button>` is drawn by CSS (`::after`) and is no longer in the button's text.
- A `<wuik-sidebar-nav>` item with badges is named "Commands (2 errors, 1 warning)", not "Commands , 2 errors, 1 warning".

### Fixed

- `<wuik-dialog>` had no accessible name: its `aria-labelledby` pointed from a shadow tree to an id of the page's tree. It is named by the text of its heading, kept in step when the text changes.
- `<wuik-tab-panel>` had no accessible name for the same reason: it is named by its `label`.
- `<wuik-shortcuts-panel>` drew the Swap and Cancel buttons of a conflict in every row, not only the row in conflict (an author `display` beat `hidden`).

## [0.27.0] - 2026-12-24

### Added

- `<wuik-tabs>` `select(index)` and `selectedIndex` for the app's own code: no focus move, the tab scrolled into view, `wuik-tab-change` with `trigger: "api"`.
- `<wuik-tabs>` shows an arrow at each end of a horizontal strip that does not fit, next to the fade; the arrows are out of the Tab order and hidden from screen readers.
- `attachListNavigation`: a row the app marks `selected` takes the tab stop while the focus is not in the list, so no hide-and-show trick is needed.
- `<wuik-toast>` `action` (slot `action`, and `show({ action: { label, onAction } })`), and Escape dismisses a toast that has the focus.
- `<wuik-progress>` (determinate or indeterminate, `aria-valuenow` and `aria-valuetext`) and `<wuik-empty-state>` (title, description, icon and actions slots).
- Every element is in `HTMLElementTagNameMap`: `createElement("wuik-button")` and `querySelector("wuik-tabs")` are typed with the element's class.

### Changed

- The kit's own visual suite compares at `maxDiffPixelRatio` 0.0002 instead of 2% (two runs of the 70 tests in the pinned container differ by 0 pixels), and its CI job now runs in that same Playwright image instead of a bare runner. Ten baselines were stale behind the tolerance and were regenerated: `section-tabs-overflow` (it had no arrows), `section-toast-action` (light and dark), `section-small-controls-light` (the theme switch label), and `section-buttons`, `-feedback`, `-locale`, `-navigation`, `-selects`, `-toggles` (a few glyphs drawn differently from the bare runner that made them). The preset an app gets from `./testing/visual-preset` keeps its 2% default: an app opts in with `expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.0002 } }` after measuring (at 0, lifebar-editor had 5 of 23 baselines stale, character-viewer-web 0 of 15).

### Fixed

- `<wuik-theme-switch>` follows a `data-theme` set by anything but the controller (an inline script, an app's own code, a test); its label could stay on "Switch to dark mode" on a dark page.
- `<wuik-tooltip>` stays inside the screen: it went off the left, right and top edges of a 390 px page. It goes to the other side of its trigger when there is no room, and is shifted back in near an edge.
- Escape with a tooltip open in a `<wuik-dialog>` closes the tooltip only; it used to close the dialog too.
- `<wuik-toast-region>` keeps a margin on both sides on a 390 px screen.
- `<wuik-toast>` centres its items on one line and its `action` is a secondary button: it was 8 px lower than the message and looked like text.

## [0.26.0] - 2026-12-24

### Added

- The package ships its type declarations (`types` and the `types` condition of `exports`, built to `dist/types/src`): an app can delete its hand-written `src/types/web-ui-kit.d.ts`. New type exports for what apps had declared by hand: `I18nInstance` and `TabChangeDetail`.

### Fixed

- `<wuik-dialog>` Tab and Shift+Tab reach the kit's components (`<wuik-button>`, `<wuik-text-input>`, any custom element whose shadow root holds the control, nested ones too), in reading order; they were skipped before and Tab went round the native controls and the close button only. The first focus on open follows the same order.
- In `attachListNavigation`, a capital letter typed with Shift searches like any letter instead of extending the selected range.

## [0.25.0] - 2026-12-24

### Added

- `attachListNavigation(list, options?)` makes a list of `<wuik-list-row>` one tab stop: arrows, Home, End, type to find (accents and case ignored, `data-typeahead` text), hidden rows and closed groups skipped, a `preferredRow` for the tab stop, and with `onChoose` Shift ranges and Ctrl/Cmd+A for a list with several rows selected.
- `createThemeController(storageKey?)` (start, current, set, toggle, onChange) and `<wuik-theme-switch storage-key compact>`: the system's theme by default, a switch, the choice remembered under the app's own key. FR/EN strings included.
- `<wuik-text-input compact>` for a table's cell, with the host's `aria-label` naming the native input; `type="search"` with a clear button (and Escape) for a search field.
- `<wuik-button icon>` for a button of one glyph, as wide as it is tall; it warns without an `aria-label`.
- `<wuik-list-row>` has a `secondary` slot for a second, quieter text, and `heading-level` to put its button inside a heading for the header of a group that opens and closes.
- `<wuik-dialog>` opens with the focus on the descendant that has `autofocus`, for the safe choice of a confirmation.
- `<wuik-slider hide-readout>` and the `formatValue` property replace or hide the number shown beside the slider (the text is also the `aria-valuetext`).

### Fixed

- `<wuik-viewport-3d>` releases the WebGL context it probes support with at each mount, which was never released and counted against the browser's limit of about 16.

## [0.24.0] - 2026-12-23

### Added

- `<wuik-file-drop-zone>` shows an evident "Choose files" (or "Choose a folder") action, and has `open()`, `focus()` and `reset()` methods. The new `error` attribute shows a message and the error look in place of the green accepted state, for a selection the app could not load. FR/EN strings included.
- `<wuik-file-button>` is a button that opens the file chooser (`accept`, one or several files) for a toolbar or a panel; `wuik-files-selected` carries the accepted `files` and the `rejected` ones.
- `<wuik-tag>` is a small label for file names or state numbers: plain text, or a real button with `interactive`, with a `disabled` state that does not rely on colour alone.
- `<wuik-tabs>` emits `wuik-tab-change` with `{ index, panel, trigger }`, where `trigger` is `"navigation"` (arrow keys, Home, End) or `"activation"` (click, Enter, Space), so an app can decide where the focus goes. A tab strip wider than its space fades the edge that hides tabs.

### Changed

- `<wuik-dialog>` draws its slotted heading as a heading (large, bold, no margin) whatever element it is, level with the close button; the header row is now as tall as the close button.
- `<wuik-app-shell>` columns and regions can shrink below their content (`minmax(0, 1fr)`), so a long toolbar title no longer pushes the page sideways on a narrow screen; apps can drop their `grid-template-columns` override.
- `<wuik-file-drop-zone>` now shows its action button, so its default look is taller by one button row.

### Fixed

- `<wuik-help-hint>`'s popover stays inside the viewport (8px gap) instead of starting off the screen edge.
- The `hidden` attribute hides every component: the kit's own `display` rule no longer beats the browser's. Apps can drop their `wuik-button[hidden]` and `wuik-spinner[hidden]` rules.
- `<wuik-file-drop-zone>` no longer stays green above the error of a failed load.

## [0.23.1] - 2026-11-09

### Fixed

- The 0.23.0 package was never published because its release check failed; 0.23.1 ships the same changes.

## [0.23.0] - 2026-11-09

### Added

- Drop-down lists without a visible label can now be given a name that screen readers announce, and a very long option no longer makes the list overflow its space. Apps can now replace their plain drop-down lists with the kit's one, including placeholders, grouped options and long lists.

## [0.22.0] - 2026-10-31

### Added

- Apps can now offer yes/no options with a checkbox, which also shows a partially-selected state, or with an on/off switch for options that apply right away. Both work with the keyboard and screen readers, take part in real forms (submit, reset, required), look right in light and dark themes, and are available in English and French.

## [0.21.0] - 2026-10-31

### Added

- Buttons have a new outline danger style: a destructive action can now sit next to the view's one filled primary button, with a red edge and normal text colour that stays readable in both themes.

## [0.20.0] - 2026-10-31

### Added

- A list row can be marked unavailable while staying reachable by keyboard: it ignores clicks and Enter/Space, is announced as unavailable, and is shown dimmed with a dotted underline so the state does not rely on colour alone.

## [0.19.0] - 2026-10-30

### Added

- `<wuik-text-input hint="…">` shows help text under the field that screen readers announce together with it; while the field is invalid, the error message is announced after the hint.

## [0.18.0] - 2026-10-30

### Added

- `<wuik-text-input type="number">` is a numeric field with `min`, `max` and `step`: arrow keys step the value, a numeric keyboard is requested on mobile (`inputmode` can be overridden), and a value outside the range shows the invalid state with an explanatory message once the field has been left. FR/EN strings included.

## [0.17.0] - 2026-10-09

### Added

- `<wuik-file-drop-zone directory>` takes a whole folder: the native picker selects a folder, a dropped folder is walked recursively, and `wuik-files-selected` carries `paths` (each file's path relative to the folder's parent). `accept` is ignored in this mode; the status line shows the folder name and file count. FR/EN strings included.

### Fixed

- `<wuik-button>` now forwards its host `aria-*` attributes (`aria-label`, `aria-expanded`, …) to the inner native button, so assistive technology sees them on the focused element. `aria-pressed` stays driven by `pressed`.

## [0.16.0] - 2026-10-08

### Added

- `CommandStack` can tell whether the history is back at a saved position: `markSaved()` records it and `isAtSavedState` reports it (editing then undoing back to it reads `true` again). Commands can carry a `meta` value, read back through `undoMeta` / `redoMeta` before an undo or redo, so an app can announce or navigate to what is about to change. `CommandStack` and `Command` are now generic over the meta type; existing code is unaffected.

## [0.15.1] - 2026-10-08

### Fixed

- Release pipeline: 0.15.0 was tagged but never published (lint failure on `package.json` formatting). 0.15.1 contains the same code; use it instead.

## [0.15.0] - 2026-10-08 (not published)

### Changed

- **Breaking — new visual identity ("Studio").** Every component now uses a warm, dark-first look: an amber accent, rounded corners, a comfortable 34 px control height, a 2 px focus ring, and DM Sans / IBM Plex Mono embedded in the package (no external font request). The light theme is a full twin of the dark one.
- **Breaking — dark is now the default theme.** Without a `data-theme` attribute the kit renders dark; set `data-theme="light"` for light. An unknown value now falls back to dark. `prefers-color-scheme` is still not consulted.
- **Breaking — color tokens renamed**: `--wuik-color-accent` → `--wuik-color-primary`, `--wuik-color-text-on-accent` → `--wuik-color-on-primary`, `--wuik-color-danger` → `--wuik-color-error`, `--wuik-color-text-on-danger` → `--wuik-color-on-error`, `--wuik-color-text-secondary` → `--wuik-color-text-muted`, `--wuik-color-focus-ring` → `--wuik-color-focus`. See `docs/migrating-to-0.15.md`.
- The type scale is now 12 / 13 / 14 / 16 / 20 / 28 px and the default body size is 14 px (`--wuik-font-size-base`); `--wuik-font-size-md` is new.
- Control edges (inputs, secondary buttons, drop zones, swatches) use a stronger border that meets 3:1 contrast against the surfaces they sit on; the old border color is now for dividers only.

### Added

- New tokens: `--wuik-color-surface-raised`, `--wuik-color-border-control`, `--wuik-color-annotation-1/2` (canvas overlays such as collision boxes), radii (`--wuik-radius-*`), border widths, two elevation levels (`--wuik-shadow-card`, `--wuik-shadow-overlay`), motion durations that drop to zero under reduced motion, control heights, a minimum pointer target and focus-ring width/offset.
- `<wuik-button>` has a `ghost` variant for low-emphasis toolbar actions.
- Application-shell components: `<wuik-sidebar-nav>` with `<wuik-nav-group>` and `<wuik-nav-item>` (grouped section navigation, current marker, error/warning badges, Alt+digit hint, collapse to an icon rail), `<wuik-section-header>` (title card with a focusable heading, help slot and actions slot), `<wuik-list-row>` (28 px list row, selected state, optional disclosure with `aria-expanded`), `<wuik-badge>` (count/status pill that never relies on colour alone), `<wuik-tooltip>` (hover and keyboard-focus label, dismissible with Escape), `<wuik-help-hint>` (contextual "?" explanation), `<wuik-toast>` / `<wuik-toast-region>` (transient confirmations announced to assistive technology) and `<wuik-select>` (labelled native select with error and required states).
- `<wuik-file-drop-zone>` now follows the active locale (default prompt, rejection and selection messages) and keeps a visible "Selected: file names" line after a choice.

## [0.14.1] - 2026-09-23

### Added

- `<wuik-text-input>` gives consuming apps a shared text-input/form-field component: a visible label, placeholder, and required state, with a built-in invalid/error state (danger-colored border, inline message, `aria-invalid`/`aria-describedby`) that only appears once the user has actually left a required field empty — never on a freshly-loaded, untouched form. An `error` attribute lets an app show its own validation message (e.g. a server-side rejection) at any time.

## [0.13.0] - 2026-09-09

### Added

- `<wuik-spinner>` gives consuming apps a shared loading indicator: a rotating ring in `sm`/`md`/`lg` sizes, decorative by default so it can be dropped inside an app's own status region without a duplicate screen-reader announcement, or given an accessible `label` for standalone use. Its rotation slows down (rather than stopping) when the user's system has reduced motion enabled.

## [0.12.0] - 2026-09-09

### Added

- CI now runs the full test, lint, and visual-regression suite on the real `ubuntu-24.04` runner on every push and pull request, not only when a version is tagged for release — a stale or provisional visual-regression baseline is caught immediately instead of only being discovered by the release pipeline after a version has already been tagged.

## [0.11.1] - 2026-09-05

### Fixed

- Updated the vertical-orientation tabs demo section's visual-regression baseline, which was only a local placeholder in the previous release; the component itself did not change.

## [0.11.0] - 2026-09-05

### Added

- `<wuik-tabs orientation="vertical">` lays its tabs out as a column instead of a row, for use as a sidebar section list. Up/Down arrow keys move the selection in this mode instead of Left/Right; Home/End still jump to the first/last tab either way. Default (horizontal) tabs are unchanged.

## [0.10.1] - 2026-09-05

### Fixed

- Updated the viewport-3d and shortcuts demo sections' visual-regression baselines to reflect the layout shift caused by the new dialogs demo section added in the previous release; neither component itself changed.

## [0.10.0] - 2026-09-05

### Added

- `<wuik-dialog>` gives consuming apps a shared modal dialog/popup: a dimmed backdrop, focus moved inside on open and trapped there while open, Esc/backdrop-click/close-button all closing it, and focus returned to whatever triggered it once closed. A slotted heading provides its accessible name; a `wuik-close` event tells a consumer why it closed (Esc, backdrop, close button, or the `close()` method).

## [0.9.1] - 2026-09-05

### Fixed

- Updated the buttons demo section's visual-regression baseline to reflect the new pressed-state example buttons added in the previous release; the button component itself did not change.

## [0.9.0] - 2026-09-05

### Added

- `<wuik-button>` accepts a `pressed` attribute to show a toggle-style/selectable button in a visually distinct "pressed" state (a token-driven color shift plus a subtle inset shadow, working on top of any variant), automatically exposing `aria-pressed="true"` to assistive technology so consumers no longer need to set it by hand.

## [0.8.1] - 2026-09-05

### Fixed

- Corrected the buttons demo section's visual-regression baseline, which had gone stale after an unrelated page addition shifted its rendering by a hairline; it is not a real product change and the button component itself is unaffected.

## [0.8.0] - 2026-09-05

### Added

- A radio group component for picking exactly one option from a labelled list, keyboard-operable with arrow keys (wrapping past either end) and a visible focus indicator, following the light/dark theme automatically. Two options accidentally sharing the same value show a clear error instead of silently picking the wrong one.

## [0.7.0] - 2026-09-03

### Added

- A shared visual-regression testing setup any consuming app can build its own suite on top of: a fixed viewport, browser locale, and screenshot diff threshold, plus a small helper that forces animations and fonts to settle before a screenshot is taken — so a diff is a real visual change, not machine-to-machine noise. This kit's own components now have a baseline screenshot each, checked automatically before every release; a real visual regression fails the release instead of silently shipping.

## [0.6.0] - 2026-08-17

### Added

- A reusable undo/redo history primitive that any editor app can plug its own actions into: register an action's do/undo pair, then undo or redo it, including a long chain of consecutive actions in the right order. Rapid repeated edits of the same kind (like dragging a value) merge into a single undo step instead of one per intermediate change, and the history size is capped so it can't grow without bound during a long editing session.
- A remappable keyboard shortcut manager and a shared panel to go with it: an app registers its actions with a default key, and users can rebind any of them through the panel, with their choice remembered the next time they visit. Trying to reuse a key another action already has never silently overwrites it — instead the panel names the other action and offers to swap the two keys. A key that's just a modifier on its own, or one already claimed by the browser, is rejected with a clear message instead of being silently accepted. A reset control brings a changed action back to its original key.
- A shared localization (i18n) layer any app can set up in a few lines, with its own English and French message catalogs, plus a `<wuik-locale-switcher>` control that lists the available languages and switches the active one live, with no page reload. The chosen language is detected from the browser by default and remembered across visits once a user picks one manually. This kit's own text — the shortcut panel and the slider/color picker's invalid-value messages — is now translated into English and French as the first proof the mechanism works end-to-end; a missing translation always falls back to English rather than showing a blank or broken label.

## [0.5.0] - 2026-08-16

### Added

- A reusable 3D orbit/pan/zoom camera control (`<wuik-viewport-3d>`) for wrapping any 3D-rendering preview — first built for previewing Ikemen GO 3D model-based stages: drag to orbit around the model, Shift-drag or right-drag to pan, mouse wheel to zoom toward the model, and a built-in "Reset view" button, all fully usable from the keyboard alone (arrow keys to orbit, Shift+arrow keys to pan, plus/minus to zoom, `0`/`Home` to reset). A visible one-time hint explains the controls, and the camera can never flip upside-down while orbiting. Shows a clear "3D preview unavailable" message instead of a broken view when the browser doesn't support WebGL. Works with any wrapped content — the control never touches its pixels — and never hijacks the page's own scroll: wheel-zoom only engages once the viewport has been focused.
- A reusable zoom/pan viewport control (`<wuik-viewport>`) for wrapping any canvas-based preview (sprite viewers, stage backgrounds, animation playback): mouse wheel zoom centered on the cursor, drag-to-pan, and a reset-to-fit action, all fully usable from the keyboard alone (arrow keys to pan, plus/minus to zoom, `0`/`Home` to reset), with a screen-reader announcement of zoom-level changes. Works with any wrapped content — the control never touches its pixels — and never hijacks the page's own scroll: wheel-zoom only engages once the viewport has been focused.
- An accessibility baseline pass confirming and permanently guarding every component's keyboard operability, visible focus indicator, and text color contrast (light and dark themes verified against WCAG AA). The color picker now accepts an optional `label` attribute for an accessible name, matching the slider.

### Fixed

- The invalid-configuration message shown by the slider and color picker was slightly too low-contrast to read comfortably in the light theme; it now uses the same easy-to-read text color as the rest of the component, while the red outline still clearly flags the error.
- Fixed a stale package version that had blocked the last release from actually publishing to npm; the version is now always read directly from the package's own metadata, so this can't happen again.

## [0.4.0] - 2026-08-09

### Added

- Four framework-free form/input components, usable on their own with no CSS required: a keyboard-operable drag-and-drop file drop-zone, a slider with a live value readout, a color picker with an optional preset swatch palette, and a button with primary/secondary/danger variants. Each shows a clearly visible error state for invalid input (a rejected file, a malformed color, a broken slider range) instead of failing silently, and each follows the light/dark theme automatically.

## [0.3.0] - 2026-08-09

### Added

- Four framework-free layout components, usable together or on their own with no CSS required: a titled panel, a toolbar, a keyboard-accessible tab strip, and a root app shell (toolbar + sidebar + main content) that any of the other three can be slotted into. All four follow the light/dark theme automatically.

## [0.2.0] - 2026-08-09

### Added

- The package is now published to the public npmjs.org registry on every tagged release, so any Vite app can add it as a normal dependency (`npm install @openkakutou/web-ui-kit`) and resolve it via a standard semver range — no extra build configuration needed.

## [0.1.0] - 2026-08-09

### Added

- Design tokens for color (with a light/dark pair), spacing, and typography, importable from the package's single CSS entrypoint. Dark mode is switched by setting `data-theme="dark"` on the page.

[Unreleased]: https://github.com/openkakutou/web-ui-kit/compare/v0.29.5...HEAD
[0.29.5]: https://github.com/openkakutou/web-ui-kit/compare/v0.29.4...v0.29.5
[0.29.4]: https://github.com/openkakutou/web-ui-kit/compare/v0.29.3...v0.29.4
[0.29.3]: https://github.com/openkakutou/web-ui-kit/compare/v0.29.2...v0.29.3
[0.29.2]: https://github.com/openkakutou/web-ui-kit/compare/v0.29.1...v0.29.2
[0.29.1]: https://github.com/openkakutou/web-ui-kit/compare/v0.29.0...v0.29.1
[0.29.0]: https://github.com/openkakutou/web-ui-kit/compare/v0.28.0...v0.29.0
[0.28.0]: https://github.com/openkakutou/web-ui-kit/compare/v0.27.0...v0.28.0
[0.27.0]: https://github.com/openkakutou/web-ui-kit/compare/v0.26.0...v0.27.0
[0.26.0]: https://github.com/openkakutou/web-ui-kit/compare/v0.25.0...v0.26.0
[0.25.0]: https://github.com/openkakutou/web-ui-kit/compare/v0.24.0...v0.25.0
[0.24.0]: https://github.com/openkakutou/web-ui-kit/compare/v0.23.1...v0.24.0
[0.23.1]: https://github.com/openkakutou/web-ui-kit/compare/v0.23.0...v0.23.1
[0.23.0]: https://github.com/openkakutou/web-ui-kit/compare/v0.22.0...v0.23.0
[0.22.0]: https://github.com/openkakutou/web-ui-kit/compare/v0.21.0...v0.22.0
[0.21.0]: https://github.com/openkakutou/web-ui-kit/compare/v0.20.0...v0.21.0
[0.20.0]: https://github.com/openkakutou/web-ui-kit/compare/v0.19.0...v0.20.0
[0.19.0]: https://github.com/openkakutou/web-ui-kit/compare/v0.18.0...v0.19.0
[0.18.0]: https://github.com/openkakutou/web-ui-kit/compare/v0.17.0...v0.18.0
[0.17.0]: https://github.com/openkakutou/web-ui-kit/compare/v0.14.1...v0.17.0
[0.14.1]: https://github.com/openkakutou/web-ui-kit/compare/v0.13.0...v0.14.1
[0.13.0]: https://github.com/openkakutou/web-ui-kit/releases/tag/v0.13.0
[0.12.0]: https://github.com/openkakutou/web-ui-kit/releases/tag/v0.12.0
[0.11.1]: https://github.com/openkakutou/web-ui-kit/releases/tag/v0.11.1
[0.11.0]: https://github.com/openkakutou/web-ui-kit/releases/tag/v0.11.0
[0.10.1]: https://github.com/openkakutou/web-ui-kit/releases/tag/v0.10.1
[0.10.0]: https://github.com/openkakutou/web-ui-kit/releases/tag/v0.10.0
[0.9.1]: https://github.com/openkakutou/web-ui-kit/releases/tag/v0.9.1
[0.9.0]: https://github.com/openkakutou/web-ui-kit/releases/tag/v0.9.0
[0.8.1]: https://github.com/openkakutou/web-ui-kit/releases/tag/v0.8.1
[0.8.0]: https://github.com/openkakutou/web-ui-kit/releases/tag/v0.8.0
[0.7.0]: https://github.com/openkakutou/web-ui-kit/releases/tag/v0.7.0
[0.6.0]: https://github.com/openkakutou/web-ui-kit/releases/tag/v0.6.0
[0.5.0]: https://github.com/openkakutou/web-ui-kit/releases/tag/v0.5.0
[0.4.0]: https://github.com/openkakutou/web-ui-kit/releases/tag/v0.4.0
[0.3.0]: https://github.com/openkakutou/web-ui-kit/releases/tag/v0.3.0
[0.2.0]: https://github.com/openkakutou/web-ui-kit/releases/tag/v0.2.0
[0.1.0]: https://github.com/openkakutou/web-ui-kit/releases/tag/v0.1.0
