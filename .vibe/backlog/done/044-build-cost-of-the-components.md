---
status: done
---
# What a component costs to build

## Description
character-viewer-web waited 8 to 14 s (CPU slowed 4 times) from the folder to the first section, with hundreds of `wuik-list-row`, buttons, switches and inputs built. A `<style>` per instance was parsed again for each, and each list row built a tooltip with a shadow root of its own that only a `truncate` row uses.

## Acceptance Criteria
- [x] One stylesheet per component, shared (`attachTemplate`, `adoptedStyleSheets`), with the `<style>` kept where the browser has none
- [x] A list row makes its tooltip only when `truncate`
- [x] Measured before and after in Chromium, CPU slowed 4 times

## Result (2026-12-24)
v0.29.3. Chromium, CPU slowed 4 times, machine loaded: a list row 1.1 to 1.9 ms before, 0.7 to 1.2 ms after. Not done: the observers wuik-button, wuik-select and others make per instance, and the ten nodes a wuik-text-input or a wuik-switch clones (0.6 to 1 ms each), the next cost if an app shows it.
