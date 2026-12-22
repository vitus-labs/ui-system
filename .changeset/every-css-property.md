---
"@vitus-labs/unistyle": minor
---

Every standard CSS property has a theme key now. 208 new ones, such as `scrollMarginTop`, `maskImage`, `strokeWidth`, `borderTopWidth`, `anchorName`, `viewTransitionName` and `cornerShape`.

- `backgroundImage` takes any CSS image. Before, `linear-gradient(…)` or `none` was wrapped in `url(…)` and dropped by the browser. URLs with spaces, quotes or brackets are quoted.
- A specific property always wins over its shorthand (`fontSize` over `font`, `columnCount` over `columns`), whatever the order of the keys.
