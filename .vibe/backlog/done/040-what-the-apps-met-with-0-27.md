---
status: done
---
# What the apps met when taking 0.27

## Description
Reported by the agents of the six apps:
- the text of a `<wuik-button>` always holds a "⚠" in its shadow root (`empty-indicator`), hidden by `display: none`: Playwright, and any tool that reads the text, sees "Play ⚠";
- `<wuik-text-input>` gives no focus delegation (`focus()` on the host), and `compact` hides its error message but for the outline and a tooltip;
- `<wuik-select>` has no value before it is connected;
- the close button of `<wuik-dialog>` cannot be named by a test;
- no tooltip on a list row cut by an ellipsis: the apps use the native `title`.

## Acceptance Criteria
- [x] Each is corrected or answered in docs/api.md, a test first
- [x] The apps' workarounds are listed, with the file of each, for their next runs

## Result (2026-12-24)
v0.28.0: the button's warning sign is drawn by CSS; `focus()` on a component reaches its control; a compact input shows its error in a bubble; a select has its value before it is connected; `close-label` on a dialog; `truncate` on a list row, with a tooltip only when it is cut. The accessibility tree of every component is kept as a test: dialogs and tab panels had no name, the shortcuts panel showed two useless buttons in every row. No real screen reader was used. The workarounds of the apps are listed in the agent's report and go to each app's next run.
