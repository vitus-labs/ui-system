---
"@vitus-labs/kinetic": patch
---

Fix `.stagger()` and `.group()` bookkeeping:

- A render that React discards (an interrupted or suspended transition) no longer changes it. Before, `.stagger()` could fire `onAfterLeave` while children were still leaving, and `.group()` kept entries for items that were never shown (they piled up with `useDeferredValue` / `startTransition` lists) or moved a leaving item.
- `.stagger()` fires `onAfterLeave` when the last leaving child is removed from the data.
- React Native: `.group()` and `.stagger()` call `onEnter`, `onAfterEnter` and `onLeave`, an item that is removed and added again animates in, leaving items stay in place, and `.stagger()` with `reverseLeave` fires `onAfterLeave` after the last child.
