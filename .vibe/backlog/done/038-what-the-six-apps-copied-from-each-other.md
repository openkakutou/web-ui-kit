---
status: done
---
# What the six apps copied from each other

## Description
The screens redone on 2026-12-23 in the six viewers and editors left the same needs in each, met by copies:
- **List navigation:** one tab stop, arrows, Home, End, type to find (character-editor `src/ui/list-navigation.ts`, character-viewer-web `src/viewer/list-navigation.ts` with hidden rows and a preferred row, stage-editor's layer panel with several rows selected).
- **Theme:** the system's by default, a switch, remembered (four copies of a theme toggle).
- **Number input** with an accessible name and no visible label, compact enough for a table's cell (character-editor's frames and boxes are native inputs for that reason).
- **Icon button** without the button's side padding (character-editor lowers `--wuik-space-4`).
- **Search input** with a clear button; a list row with a second, quieter text; a group header that opens and closes and is a heading.
- **Dialog** that opens with the focus on its safe choice, not on Close.

## Acceptance Criteria
- [x] Each is a component, an attribute or a helper of the kit, tested, with its visual snapshot and its page in the docs
- [x] docs/recipe-for-an-app.md says how an app drops its copy
- [x] Nothing an app uses today changes without it asking

## Result (2026-12-24)
v0.25.0: list navigation, theme controller and switch, compact number input, icon button, search input, second text of a row, heading level of a group, `autofocus` in a dialog, slider text, WebGL probe released. Tried in a copy of character-viewer-web, whose own list navigation was dropped (tests pass). The apps drop their copies when they take the version (recipe in `docs/recipe-for-an-app.md`). Left: item 039.
