---
'@vitus-labs/elements': patch
'@vitus-labs/coolgrid': patch
---

React Native: `Element` and `Row` now lay out like on the web in four more cases.

- `Element`: `block` fills a parent that aligns its children to one side. It had no effect there
- `Element`: with a `beforeContent` or `afterContent`, `contentAlignX`, `beforeContentAlignY` and the other slot alignments work on the axis where the slot wraps. The content stayed at the start
- `Element`: with a `beforeContent` or `afterContent`, an `Element` in a row is as wide as all of its slots. The main content was not counted, so the next sibling covered it
- coolgrid: columns fill a `Row` that has a height of its own

Nothing changes on the web.
