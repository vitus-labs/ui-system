---
"@vitus-labs/attrs": patch
"@vitus-labs/elements": patch
"@vitus-labs/rocketstyle": patch
---

Run the cleanup function that a React 19 ref callback may return. `Element` and every `attrs` / `rocketstyle` component dropped it, so observers set up in a ref were never disconnected.
