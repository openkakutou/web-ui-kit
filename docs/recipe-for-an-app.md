# Recipe for a viewer or editor app

How character-viewer-web v0.20.0 was redone (its item 023), for its five sibling apps. Paths are in that repository.

1. Take `@openkakutou/web-ui-kit` ^0.24.0. Import `tokens.css` and the package once in `src/main.ts`; type it with a `src/types/web-ui-kit.d.ts` such as this repo's.
2. `src/style.css`: copy the page rules (`html, body` full height, `body` background, colour and font from the tokens, `overflow: hidden`, `wuik-app-shell` full height). Only `--wuik-*` tokens; the one literal is the 640px media query.
3. Shell (`src/shell/workspace-shell.ts`): `wuik-app-shell`, a `wuik-toolbar` with a wrapping row (brand, name of what is loaded with an ellipsis and a `title`, actions on the right), then a vertical `wuik-tabs` with one `wuik-tab-panel` a section.
4. Narrow screen: `followNarrowViewport` makes the tabs horizontal under 640px. Focus: on `wuik-tab-change`, `trigger === "activation"` goes to the section's heading, `"navigation"` stays on the list.
5. Every section opens with `wuik-section-header`: the label of the section list, one sentence of help, its actions. Panels are `wuik-panel`, never one inside another.
6. First screen (`src/shell/launch-screen.ts`, `src/input/character-file-input-view.ts`): the app's name, what it does in one sentence, a `wuik-file-drop-zone`, one line per section. A failed load uses `error`; "choose another" uses `reset()` and `focus()`. The files of the folder travel on with what was loaded.
7. Controls: `wuik-button` (one primary a view), `wuik-select` with a label, `wuik-switch` for an instant option, `wuik-file-button` for one file, `wuik-list-row` for lists, `wuik-tag` for names and numbers, `wuik-tooltip` on an icon-only button, `wuik-help-hint` for an explanation, `wuik-dialog` for a popup.
8. Previews: a `wuik-viewport` with `src/viewer/viewport-fit.ts`, which fits again when a hidden section shows; never at each frame. Animated ones: one box for the whole animation (`src/viewer/animation-box.ts`, `stage-draw.ts`), the shown frame staying until the next is drawn.
9. Texts: every string in `en.json` and `fr.json`, titles in sentence case.
10. Tests: import the kit in tests that click inside its shadow DOM; give a stage an injectable `drawPixels` and a file widget an injectable reader; drive a select or a switch by `wuik-change`, a file button by `wuik-files-selected`.
11. Check with real files on captures of every screen, looked at one by one: 1440, 1024 and 390 wide, dark and light, English and French, a small, a large and a long-named file and one that fails. No sideways scroll, a keyboard walk with a visible focus, baselines from the pinned Playwright image only.
12. The kit follows no system theme by itself: an app sets `data-theme`.

## Learned on the next two apps

- A preview that must show what a match shows is compared with the game first, at the same tick and with the same values: lifebar-viewer-web drew nothing at all of a real lifebar, stage-viewer-web framed its stages a third too close.
- A preview with a camera or a drag of its own does not sit in a `wuik-viewport`.
- A two-choice switch of view is a `wuik-select`: the kit's radio group is vertical only.
- The language switcher is on the first screen too.
- In a test, the buttons of `wuik-tabs` exist once the root is in `document.body` and `slotchange` has run; in Playwright a kit button is `locator("wuik-button", { hasText })`.
- The workflow's visual job runs in the same pinned Playwright container as the baselines, with `-u "$(id -u):$(id -g)"` locally.

## Dropping the copies the apps made (kit 0.25)

The screens redone in the six apps left the same code in each. Each of these now comes from the kit; an app drops its copy when it takes the version that has it, and nothing changes in the kit for an app that keeps its own.

| The app's copy | The kit |
|---|---|
| `list-navigation.ts` (character-editor, character-viewer-web), the arrow keys of stage-editor's layer panel | `attachListNavigation(list, { preferredRow, onChoose })` |
| `theme-toggle.ts` (the two read: character-editor, character-viewer-web), `theme.ts` (stage-editor) | `createThemeController(key)` and `<wuik-theme-switch storage-key>` |
| native `<input type="number">` in a cell, with its own CSS | `<wuik-text-input compact type="number" aria-label="…">` |
| `--wuik-space-4` lowered under an icon button | `<wuik-button icon aria-label="…">` |
| a search field with its own clear button | `<wuik-text-input type="search" label="…">` |
| a second line in a row, made by hand | `<span slot="secondary">` in `<wuik-list-row>` |
| a group header made of a row and a heading | `<wuik-list-row expandable heading-level="3">` |
| `cancel.shadowRoot.querySelector("button").focus()` after opening a dialog | `autofocus` on the safe `<wuik-button>` |

The kit ships its type declarations (`types` in `package.json`, `dist/types/src/`): an app deletes its hand-written `src/types/web-ui-kit.d.ts` and `tsc` reads the real ones. Tried by deleting that file in a scratch copy of each of the seven apps with the kit packed by `npm pack`: `tsc --noEmit` passes in all seven.

### Example: character-viewer-web drops `src/viewer/list-navigation.ts`

Tried on a scratch copy of the app with the kit packed by `npm pack` and put in its `node_modules`: `tsc --noEmit` is clean and the app's tests pass without the 15 tests of the deleted copy, which the kit now has.

```diff
--- a/src/viewer/list-navigation.ts
+++ /dev/null
(deleted, with src/viewer/list-navigation.test.ts)

--- a/src/types/web-ui-kit.d.ts
+++ /dev/null
(deleted: the kit's own declarations say it)

--- a/src/viewer/animation-list.ts
+++ b/src/viewer/animation-list.ts
@@
-import { attachListNavigation } from "./list-navigation.ts";
+import { attachListNavigation } from "@openkakutou/web-ui-kit";
@@
-  attachListNavigation(groupsRoot, () => {
-    return entryByNumber.get(selected)?.row ?? null;
-  });
+  attachListNavigation(groupsRoot, {
+    preferredRow: () => entryByNumber.get(selected)?.row ?? null,
+  });

--- a/src/game-mode/command-list.ts
+++ b/src/game-mode/command-list.ts
@@
-import { attachListNavigation } from "../viewer/list-navigation.ts";
+import { attachListNavigation } from "@openkakutou/web-ui-kit";
```

The copies differ from the kit's in three ways an app should know: arrows stop at the ends of the list (as before); a key with Ctrl, Cmd or Alt is left to the page unless `onChoose` is given; typing ignores accents, which the character-editor copy did not.

### Starting the theme without a flash

The tokens are light unless `data-theme="dark"`. Call `createThemeController(key).start()` as the first statement of `src/main.ts`, before the kit's components are created, so the root has its `data-theme` before anything of the app is drawn. A page that must have it before its own first paint can read the same two things (the stored value, `prefers-color-scheme`) in an inline script of `index.html`; not verified here.

### Differences between the theme copies

Two copies (character-editor, character-viewer-web) start dark and are light only when the system prefers light; stage-editor's starts light unless the system prefers dark. The kit takes the first: the two differ only for a browser that reports no preference. Stored values (`"light"`, `"dark"`) are the same in every app, so a choice already remembered under an app's key is kept when it passes the same key.

## What the next two apps asked for (after kit 0.26)

- lifebar-editor's `mark()` in `src/shell/elements-list.ts` hid and showed the selected row in one task to make the list repaint its tab stop. The kit now moves the tab stop to a row marked `selected` while the focus is outside the list: delete those lines. Tried in a scratch copy of the app with the kit packed: its `src/shell` tests (39) pass, and with the released 0.26.0 and the lines deleted `elements-list.test.ts` fails on "is one stop of the Tab key, on the selected row".
- A tab chosen from the app's code is `tabs.select(index)` (or `tabs.selectedIndex = index`): the focus stays where it is, and `wuik-tab-change` carries `trigger: "api"`. A handler that moves the focus on `"activation"` is not run for it.
- `<wuik-theme-switch>` follows any `data-theme` set on the root element, so a capture script or an inline script before the first paint can set it.
- A tab strip that does not fit shows an arrow at each end: nothing to change in an app.
- The kit's elements are in `HTMLElementTagNameMap`: `document.createElement("wuik-tabs")` has the element's type, and casts such as `as HTMLElement & { ... }` keep compiling (tried on the seven apps with their hand-written declarations deleted).
- `<wuik-progress>` and `<wuik-empty-state>` replace, where an app wants them, the "n of N files" text of character-editor's loader (`src/input/character-file-input-view.ts`) and the muted "empty" paragraphs (`animation-editor.ts`, `state-editor.ts`, `command-editor.ts`, stage-editor's `layer-panel.ts` and `bgctrl-editor.ts`, character-viewer-web's `animation-list.ts` and `command-list.ts`, lifebar-editor's `sprite-browser.ts`).
- The apps' status lines (`save-export.ts` in stage-editor and lifebar-editor, `gif-export.ts` in character-viewer-web, the file-input views) are persistent inline statuses, which is where the kit says they belong: none of them is a toast. The toast fits a transient confirmation with an action ("Frame deleted", Undo).

## What each app may drop with kit 0.29

Found by searching the apps' sources (read only); a line number is where the search found it, not a promise that nothing else uses it.

| In the app | The kit |
|---|---|
| character-editor `src/ui/code-editor.ts` (the whole file) and the `.code-editor*` rules of `src/style.css` (from line 1433), used by `src/editors/script-blocks.ts` | `<wuik-code-field label value>`: `field.highlight = (text) => highlightZss(text).map(...)` (type `controller` becomes `function`, `plain` has no type), `field.setProblem({ line, message })`, `wuik-input` for `onInput`, and `wuik-undo` and `wuik-redo` (call `event.preventDefault()`) for `onUndo` and `onRedo`. `scripts/zss-highlight.ts` stays: it is the app's colouring. |
| `localeSwitcher.setAttribute("label", t("app.languageLabel", "Language"))` in character-editor (`src/shell/home-view.ts:200`, `src/shell/app-shell.ts:394`), character-viewer-web (`src/shell/chrome-controls.ts:53`), stage-editor (`src/main.ts:279,1109`), stage-viewer-web (`src/shell/workspace-shell.ts:212,387`, `src/shell/launch-screen.ts:38,91`), lifebar-editor (`src/shell/workspace-shell.ts:259,1188`, `src/shell/launch-screen.ts:62`), lifebar-viewer-web (`src/shell/workspace-shell.ts:376,626`, `src/shell/launch-screen.ts:67,99`), screenpack-editor (`src/shell/launch-screen.ts:54`, `src/shell/workspace-shell.ts:706`), game (`src/main.ts:205,231`) | The switcher is named "Language" or "Langue" by itself and follows the language. Keep the line only for a name that says more ("Language of the interface"). |
| The rewrite of a tab's text in the strip's shadow root (`retranslateSections` and its likes): character-viewer-web `src/shell/workspace-shell.ts:96`, lifebar-viewer-web `src/shell/workspace-shell.ts:260`, stage-viewer-web `src/shell/workspace-shell.ts:92`, stage-editor `src/main.ts:1056` | `panel.setAttribute("label", t(...))`: the tab, its selection and its focus stay, and the panel's name follows. |
| The native `title` of a row that can be cut, now that the tooltip has both lines: character-viewer-web `src/sounds/sound-browser.ts:477` (the second line is in `secondaryText`), stage-editor `src/editor/bgctrl-editor.ts:237,764`, lifebar-editor `src/shell/workspace-shell.ts:899` | `<wuik-list-row truncate>` with the second text in `slot="secondary"`. |
| Two number boxes and a group made by hand: lifebar-editor `src/editor/fields-panel.ts` (the `role="group"` field at line 252 and its pair control), stage-editor `src/editor/elements-editor.ts:1320-1340` (the batch deltaX and deltaY boxes). The third editor of the report (character-editor) was not located by line: not verified. | `<wuik-field-pair label first second first-label second-label>`. |
| A `role="heading"` or a heading element put by hand around a panel's header, a label drawn by hand above a slider or a colour picker | `<wuik-panel heading-level>` and `show-label`. Not found by search in the seven apps: not verified that none exists. |
| A test that clicks into an open dialog through `wuik-dialog >> dialog` because `wuik-dialog` itself counted as hidden | `await expect(page.locator("wuik-dialog")).toBeVisible()`. Only the kit's own specs did it in the search (`tests/visual/ux-geometry.spec.ts`). |

A compact number cell near the right of a table needs nothing any more: its error bubble stays inside the window (character-editor's `src/ui/number-cell.ts` is already a plain compact input).
