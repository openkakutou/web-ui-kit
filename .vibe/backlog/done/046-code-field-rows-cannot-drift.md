---
status: done
---
# The rows of the code field cannot drift

## Description
In a popup of character-viewer-web the bold line number of a marked line sat one row above the marked row, 165 lines into a block. The numbers and the coloured text each had a scroll offset of their own, copied from the textarea on its scroll events only, and the row height was 19.5 px.

## Acceptance Criteria
- [x] The gutter and the layer are moved by the textarea's scroll, with no offset of their own
- [x] One row height for numbers, text and mark, a whole number of pixels
- [x] A field set up before it has a size opens on its marked line once it has one
- [x] A test of each; a baseline of a line marked far down; the row of a number and of its text measured at device pixel ratios 1, 1.25 and 2

## Result (2026-12-25)
v0.29.5. The numbers and the coloured text had each a scroll offset of their own, lost at each repaint: 21 px behind on row 165 of a popup. Both are now moved by the textarea's scroll. Rows are 20 px high instead of 19.5.
