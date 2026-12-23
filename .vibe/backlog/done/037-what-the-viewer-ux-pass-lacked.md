---
status: done
depends_on: []
---
# What the character viewer's UX pass lacked in the kit

## Description
Measured in a real browser while redoing character-viewer-web's screens (its item 023, 2026-12-23), the model for the five other apps:
- `<wuik-file-drop-zone>` shows no button, cannot be opened, focused or reset by the app, and stays green ("Folder selected") above the error of a load that failed: it needs an evident action, `open()`, `focus()`, `reset()` and an error state with its message;
- no button that opens a file chooser (`accept`, one or several files) for a small place such as a toolbar or a panel;
- `<wuik-help-hint>`'s popover starts 22 px off the left edge on a 390 px screen: it must stay in the viewport, as the tooltip (item 031);
- `<wuik-dialog>`'s slotted heading is drawn as body text, its close button off the heading's axis;
- `<wuik-tabs>` vertical: arrows select, but an app cannot tell an arrow from a click or Enter to decide where the focus goes; on a narrow screen the strip gives no hint that it scrolls;
- no tag (file names, state numbers), clickable or not, with a disabled state;
- `<wuik-app-shell>` leaves a column for an empty sidebar slot, and a long title pushes the page sideways: the apps had to set `grid-template-columns` themselves;
- a `<wuik-button hidden>` stays visible, as `<wuik-spinner hidden>` does: the kit's `:host { display }` rules hide the browser's own.

## Acceptance Criteria
- [x] Each point is fixed in the kit, with a test and a visual snapshot, without breaking the apps that use the current version
- [x] The README or docs show how an app uses each new part

## Result (2026-12-23)
v0.24.0: every point, each with a test in a real browser (`tests/visual/ux-geometry.spec.ts`) and a snapshot; `hidden` hides every component, not only the button and the spinner. The tooltip's own clamp stays in item 031.
