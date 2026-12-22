---
"@vitus-labs/elements": patch
"@vitus-labs/unistyle": patch
---

Faster rendering: the responsive cache key is encoded directly instead of through `JSON.stringify` with a callback per property, the theme is no longer copied on every element render, and `Element` skips two redundant prop copies.
