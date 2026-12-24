---
status: done
---
# An error said once, and a magnifier that looks like one

## Description
A field pair's error was read twice by a screen reader, once for each box. The search icon drawn with borders read as the letter Q in every app.

## Acceptance Criteria
- [x] A pair's error is drawn and read once, both boxes outlined
- [x] The search icon is a magnifier at 1x and 2x, in both themes

## Result (2026-12-24)
v0.29.1: a pair's error is drawn once under it and describes the group, both boxes outlined through a new `invalid` attribute; the search icon is an inline SVG.
