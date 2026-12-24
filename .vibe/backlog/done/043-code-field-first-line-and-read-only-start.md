---
status: done
---
# A code field for a block of a longer file

## Description
character-viewer-web shows the lines of one state of a file in a read-only `<wuik-code-field>`. The gutter counted from 1, and the field opened on the last lines because the caret sits at the end of a text set by script.

## Acceptance Criteria
- [x] `first-line` numbers the gutter, the marked problem line and its message from that number; anything but a whole number from 1 is 1
- [x] A read-only field opens at its start (caret and scroll on the first line), whichever of `value` and `readonly` is set first
- [x] A field written in is unchanged (character-editor)

## Result (2026-12-24)
In `[Unreleased]` for 0.29.2; tests in `src/components/code-field.test.ts`, API in `docs/api.md`.

## Result (2026-12-24)
v0.29.2: `first-line` on the code field; a read only field opens at its start.
