---
"@vitus-labs/kinetic": minor
---

The children of `.group()` slide to their new place when a sibling is added, removed or moved. Before, they jumped there in one frame. A slide that is interrupted continues from where it is, and nothing moves under reduced motion.

Set the timing with `.group({ move: '500ms ease-out' })`, or go back to the old behavior with `.group({ move: false })`. Web only.

- The built-in presets that move land softly (`cubic-bezier(0.25, 1, 0.5, 1)` instead of `ease-out`). Durations are the same.
- React Native follows `cubic-bezier()` and `linear()` easings. Before, both fell back to `ease`.
