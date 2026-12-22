---
"@vitus-labs/styler": patch
---

A custom property can hold a `{…}` block (`--config: { a: b };`). Before, the semicolon after it was removed and the next declaration was lost.
