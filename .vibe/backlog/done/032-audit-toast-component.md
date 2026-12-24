---
status: done
---
# Audit the toast component against real app usage

## Description
<wuik-toast> and the toast region exist but no app seems to use them; apps show ad-hoc banners. Audit the API for save/export/load feedback (queueing, auto-dismiss pause on hover/focus, aria-live politeness, reduced motion, action slot) and close the gaps.

## Acceptance Criteria
- [x] Live-region and reduced-motion behaviour covered by tests|Ad-hoc banners in the apps listed with what blocks using the toast|Visual snapshot covers each severity
- [x] 
- [x]

## Result (2026-12-24)
v0.27.0. At 390 px a toast touched the edge; it keeps a margin, takes an action (undo) and is dismissed with Escape. Its announcement was not tried with a real screen reader. The six apps' banners are lasting statuses, none is a toast.
