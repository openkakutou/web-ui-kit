---
status: done
---
# Progress bar and empty-state components

## Description
Loading is covered by the spinner only. Large character/stage loads and exports need determinate progress, and empty panels (no sprite selected, nothing loaded) need a consistent empty-state pattern with icon/title/action slots.

## Acceptance Criteria
- [x] <wuik-progress> determinate and indeterminate with aria-valuenow
- [x] <wuik-empty-state> with title, description and action slot
- [x] Both token-styled with visual snapshots

## Result (2026-12-24)
v0.27.0. `<wuik-progress>` and `<wuik-empty-state>`, built from what the six apps draw themselves.
