---
"@vitus-labs/elements": patch
---

`Element`'s `alignX` / `alignY` (and the `content*` / `beforeContent*` / `afterContent*` variants) now accept `'spaceEvenly'` in their types. It already rendered `space-evenly` at runtime since 2.9.1, but TypeScript rejected it.
