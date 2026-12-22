---
"@vitus-labs/kinetic-presets": minor
---

Real springs, run by the browser: `withSpring(fadeUp, { bounce: 0.5 })` for any preset, and `createScale({ from: 0.5, ...spring() })` for any factory. `spring()` turns a damped spring into a CSS `linear()` easing.

- `springIn`, `popIn`, `rubberIn`, `squishX`, `squishY` and the five `bounceIn…` presets use them. They take 0.5 to 0.7 seconds to settle, so `onAfterEnter` fires a little later than before (0.3 to 0.5 seconds).
- Presets and factories that move land softly (`cubic-bezier(0.25, 1, 0.5, 1)` instead of `ease-out`), with the same durations. An `easing` you pass is used as is.
- Importing one preset adds 0.3 KB to your bundle. Before, it pulled in all 122 (13.8 KB minified).
- `withEasing()` also replaces `linear(…)` and `steps(…)`.
