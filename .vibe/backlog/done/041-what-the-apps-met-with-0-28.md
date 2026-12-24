---
status: done
---
# What the apps met when taking 0.28

## Description
Reported by the agents of the apps and found in their code (kit 0.29):
- a code field: character-editor's `src/ui/code-editor.ts` (line numbers, a coloured layer under a transparent textarea, Tab and Escape then Tab, a marked line, undo left to the app), with syntax colour tokens for both themes and the colouring given by the app;
- the compact error bubble goes out of the window near an edge; the tooltip of a cut list row leaves its second line out; `type="search"` has no icon; the locale switcher has no name unless the app gives one; the slider and the colour picker cannot show their label; `<wuik-panel>`'s header is not a heading; the apps write into the tab strip's shadow root to relabel a tab; an open `<wuik-dialog>` is reported hidden by Playwright;
- two short number boxes on a row with one name for both, made by hand in three editors.

## Acceptance Criteria
- [x] Each is a component, an attribute or a fix of the kit, with its test first, its visual and accessibility-tree baselines (looked at) and its entry in docs/api.md
- [x] Syntax colours measured at 4.5:1 in both themes (`src/tokens/index.test.ts`)
- [x] docs/recipe-for-an-app.md lists what each app may drop, with its files

## Result (2026-12-24)
v0.29.0: a code field with syntax colours, a pair of number boxes, visible labels for the slider and the colour picker, a search icon, the error bubble kept in the window, headings for panels, tabs that follow their panel's label. docs/recipe-for-an-app.md lists what each app may drop. No real screen reader was used.
