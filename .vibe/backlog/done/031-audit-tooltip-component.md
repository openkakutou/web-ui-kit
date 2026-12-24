---
status: done
---
# Audit the tooltip component against real app usage

## Description
<wuik-tooltip> exists, yet character-viewer-web built its own beginner-mode tooltips (item 022). Audit the kit tooltip for keyboard focus, Escape dismissal, aria-describedby wiring, viewport flipping and touch behaviour, and close the gaps so the app's custom tooltips can migrate.

## Acceptance Criteria
- [x] Behaviour checklist (hover, focus, Escape, flip, touch) verified by tests|Gaps vs character-viewer-web's custom tooltips listed and fixed|Visual snapshot added if missing
- [x] 
- [x]

## Result (2026-12-24)
v0.27.0. Seen at 390 px in Chromium: tooltips were cut at the left, right and top edges, and the first Escape closed the dialog around them. They flip and shift to stay in the page; Escape closes the tooltip first.
