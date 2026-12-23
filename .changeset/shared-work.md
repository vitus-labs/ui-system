---
"@vitus-labs/core": minor
"@vitus-labs/styler": minor
"@vitus-labs/attrs": minor
"@vitus-labs/rocketstyle": minor
"@vitus-labs/elements": minor
"@vitus-labs/coolgrid": minor
"@vitus-labs/unistyle": minor
"@vitus-labs/hooks": minor
---

Faster components. In a real browser, a page of 100 cards (802 elements) mounts in 27–36% less JavaScript time and updates in 44–45% less. rocketstyle buttons update in half the time or less, `attrs` components and `Element` in about half, a closed `Overlay` in about two thirds. On the server, the same page takes 36% fewer instructions. The HTML and CSS are the same as before.

- rocketstyle calculates a theme once per combination of dimensions and mode, and all instances use it. Defining a component costs 57% less: the rest is set up on its first render
- `Element`, `Text`, `attrs` and rocketstyle render through fewer component layers and hooks
- `styler` reuses the finished CSS when the functions in a template return the same values as before, also across elements of one component
- `Overlay` keeps its handlers in one object per overlay instead of a hook each
- `useMediaQuery` (and with it every Kinetic element) uses one listener per query for the whole page, not one per component
- New in core: `mergeRefs` and `createSharedValue`

Two details to know:

- When a rocketstyle `provider` is hovered or focused, only components with `.config({ consumer })` render again. Before, all rocketstyle components inside it did
- `.styles()` callbacks and composed HOCs run when a component renders for the first time, not when it is defined
