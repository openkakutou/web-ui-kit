---
status: in_progress
---
# Tab in a dialog reaches the kit's buttons

## Description
Read in the code by item 038, not tested yet: the focus trap of `<wuik-dialog>` lists its focusable elements with a selector that does not match a slotted `<wuik-button>`, whose button is in its own shadow root. Tab could then skip the kit's buttons, and leave the dialog.

## Acceptance Criteria
- [ ] In a real browser, Tab and Shift+Tab go through every control of a dialog, kit components included, and stay in it
- [ ] The confirmations of the six apps are checked with it
