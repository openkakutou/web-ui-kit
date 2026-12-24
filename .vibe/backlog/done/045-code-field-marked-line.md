---
status: done
---
# A code field that points at a line without calling it an error

## Description
character-viewer-web opens the source of a state or an animation to show one line (the `anim = 191` a check names, the frame naming a missing sprite). `setProblem` marks a line but says it as an alert and sets `aria-invalid`: wrong for "this is the line you came for".

## Acceptance Criteria
- [x] `marked-line` marks the gutter cell and draws a band behind the text, in `first-line`'s numbers
- [x] No alert, no `aria-invalid`
- [x] A read-only field opens on the marked line

## Result (2026-12-24)
v0.29.4. Neutral, not amber: an amber band read as the focus ring. The fill stays at 4 % so that the code's colours keep 4.5:1 in the light theme; two lines carry the mark.
