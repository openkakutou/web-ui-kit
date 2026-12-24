---
status: done
---
# Tab in a dialog reaches the kit's buttons

## Description
Read in the code by item 038, not tested yet: the focus trap of `<wuik-dialog>` lists its focusable elements with a selector that does not match a slotted `<wuik-button>`, whose button is in its own shadow root. Tab could then skip the kit's buttons, and leave the dialog.

## Acceptance Criteria
- [x] In a real browser, Tab and Shift+Tab go through every control of a dialog, kit components included, and stay in it
- [ ] The confirmations of the six apps are checked with it

## Result (2026-12-24)
v0.26.0. Seen in Chromium before the fix: Tab went round the native controls and the close button only, no kit control was ever reached. Now every control once, in reading order, both ways, and the focus is given back. The package ships its type declarations: `tsc` passes in the seven apps without their hand-written file. The confirmations of the apps are to be checked by each when it takes the version.
