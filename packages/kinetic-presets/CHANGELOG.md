# @vitus-labs/kinetic-presets

## 2.11.1

No changes in this release.

## 2.11.0

No changes in this release.

## 2.10.2

No changes in this release.

## 2.10.1

No changes in this release.

## 2.10.0

### Minor Changes

- [#451](https://github.com/vitus-labs/ui-system/pull/451) [`6a9c1ce`](https://github.com/vitus-labs/ui-system/commit/6a9c1cea707b03ce74e1837f09f2bafc47aef1e4) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Real springs, run by the browser: `withSpring(fadeUp, { bounce: 0.5 })` for any preset, and `createScale({ from: 0.5, ...spring() })` for any factory. `spring()` turns a damped spring into a CSS `linear()` easing.
  - `springIn`, `popIn`, `rubberIn`, `squishX`, `squishY` and the five `bounceIn…` presets use them. They take 0.5 to 0.7 seconds to settle, so `onAfterEnter` fires a little later than before (0.3 to 0.5 seconds).
  - Presets and factories that move land softly (`cubic-bezier(0.25, 1, 0.5, 1)` instead of `ease-out`), with the same durations. An `easing` you pass is used as is.
  - Importing one preset adds 0.3 KB to your bundle. Before, it pulled in all 122 (13.8 KB minified).
  - `withEasing()` also replaces `linear(…)` and `steps(…)`.

## 2.9.3

No changes in this release.

## 2.9.2

No changes in this release.

## 2.9.1

No changes in this release.

## 2.9.0

### Patch Changes

- [#400](https://github.com/vitus-labs/ui-system/pull/400) [`1d15cf6`](https://github.com/vitus-labs/ui-system/commit/1d15cf69255ca08e74a9b2ae6386a50cfef32f97) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Kinetic correctness fixes from the 2026-11 audit.

  **@vitus-labs/kinetic**
  - Settled transitions restore the inline styles a phase overwrote. Final `transform` / `filter` / `clip-path` values no longer linger after `entered` (they broke `position: fixed` descendants and clipped overflow), and the child's own inline `transform` / `transition` survive. The final `enterToStyle` values are no longer left inline; put a resting state in the element's own style or classes.
  - Reversing a transition mid-flight no longer flashes the opposite phase's start state. It continues from the current state.
  - Turning reduced motion on mid-transition now completes the phase instead of hanging.
  - `Collapse`: the content is a BFC (`display: flow-root`), so child margins are measured and the animation doesn't jump at the end. Reversing mid-animation now starts from the current height.
  - Phases also complete on `transitioncancel`, or when `getAnimations()` reports nothing running (for example a 0px → 0px collapse or a `display: none` ancestor).
  - `appear` with SSR renders the element in its enter start state instead of nothing, and the client's hydration render matches it.
  - `Stagger`: `onAfterLeave` still fires when a child is added during leave. `onAfterEnter` fires once, for the last child, the same as `kinetic().stagger()`. `transition-delay` is no longer copied into children's `style`.
  - `TransitionGroup`: the leaving-entry merge is O(n), with a fast path when nothing is leaving.

  **@vitus-labs/kinetic-presets**
  - `clipDiamond`'s end state now uncovers the corners.
  - `withEasing` now rewrites every segment of a multi-property transition, not just the last one.
  - Documented that `scaleOut`, `zoomOut*` and `puffOut` are entrances. Their names are unchanged.

## 2.8.0

### Patch Changes

- [#384](https://github.com/vitus-labs/ui-system/pull/384) [`d78cef3`](https://github.com/vitus-labs/ui-system/commit/d78cef3f6a9068eea213b88cef234832b05a9a1a) Thanks [@vitbokisch](https://github.com/vitbokisch)! - - kinetic: removing a `Stagger` sibling no longer restarts the remaining items' in-flight enter/leave (the recomputed delay is read via a ref and applied only when a phase starts).
  - kinetic-presets: README documents the corrected `reverse()` semantics (visible end state preserved; motion direction reversed).
  - elements: a hover overlay no longer closes when its trigger blurs while the pointer is still over it.
  - elements: `Iterator` fallback keys for unkeyed children are `.${index}`, so they can't collide with a user key like `"1"`.

- [#377](https://github.com/vitus-labs/ui-system/pull/377) [`fafb301`](https://github.com/vitus-labs/ui-system/commit/fafb30129bfda5bbd3fd07e902b436e2772dcf7b) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Fix several kinetic transition correctness bugs.

  kinetic:
  - `Stagger` and the `delay` prop are no longer defeated by the `transition` shorthand; the delay is re-applied and cleared once entered.
  - `TransitionGroup` / `kinetic().group()`: a leaving item keeps its position instead of jumping to the end (which cancelled its exit), and a re-added key that was in the initial render now animates in. Children without a `key` warn in development.
  - `kinetic().stagger()` / `.group()` forward `onEnter`, `onAfterEnter` (stagger: last child) and `onLeave`.
  - Interrupted enter/leave transitions no longer leave stale classes behind.
  - Animation end detection: completes via the fallback timeout when the child does not attach the ref (with a dev warning), restarts the timer when switching entering to leaving, waits for the longest running transition, and completes on the next frames when durations are explicitly zero.

  kinetic-presets:
  - `reverse()` keeps the visible end state (the element is no longer hidden after entering).
  - `withDuration()` / `withDelay()` handle comma-separated transitions, `cubic-bezier(...)` and decimal times like `.3s`, and replace an existing delay instead of adding a third time value.

- [#386](https://github.com/vitus-labs/ui-system/pull/386) [`ddcbc69`](https://github.com/vitus-labs/ui-system/commit/ddcbc69f9c73cbbefb50e7f4b574312cd170a8eb) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Rebuild on `@vitus-labs/tools-*` 2.8.0.

  Build toolchain update only — the emitted JS and `.d.ts` are byte-identical
  to the 2.7.1 build for all 15 packages. No source or public API changes.

## 2.7.4

### Patch Changes

- [#348](https://github.com/vitus-labs/ui-system/pull/348) [`5129bb8`](https://github.com/vitus-labs/ui-system/commit/5129bb8d88d7404b52d1b55c9cee7e492aa10649) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Rebuild on `@vitus-labs/tools-*` 2.7.1.

  Patch bump of the build toolchain — rolldown and rolldown-plugin-dts are
  unchanged from 2.7.0, so the emitted bundles are equivalent and every
  size budget still passes. No source or public API changes.

- [#348](https://github.com/vitus-labs/ui-system/pull/348) [`5129bb8`](https://github.com/vitus-labs/ui-system/commit/5129bb8d88d7404b52d1b55c9cee7e492aa10649) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Rebuild on `@vitus-labs/tools-*` 2.7.0.

  The build toolchain moves to rolldown 1.2.6 and rolldown-plugin-dts
  0.28.2, so the published bundles are regenerated. No source or public
  API changes — bundle sizes shift by tens of bytes and all size budgets
  still pass.

  2.7.0 also drops `rollup-plugin-filesize` from `tools-rolldown`, which
  removes the `pacote` -> `cacache`/`sigstore`/`node-gyp` subtree from the
  install graph: 157 fewer packages and 5 fewer security advisories.

## 2.7.3

## 2.7.2

## 2.7.1

## 2.7.0

## 2.6.2

## 2.6.1

## 2.6.0

## 2.5.0

## 2.4.0

## 2.3.0

## 2.2.1

### Patch Changes

- [#217](https://github.com/vitus-labs/ui-system/pull/217) [`29aaed2`](https://github.com/vitus-labs/ui-system/commit/29aaed20c73c6cd466e0ac2ffb1512d4c519883a) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Fix publishing of internal `peerDependencies` — 2.2.0 shipped with the literal string `"workspace:^"` in published `peerDependencies`, which Bun (correctly) refuses to install. `npm publish` rewrites the workspace protocol in `dependencies` but **not** in `peerDependencies`, and `changeset publish` invokes `npm publish` under the hood. We now rewrite `workspace:^` (and `workspace:~`, `workspace:*`) to concrete caret ranges in a pre-publish step. The published artifact for `@vitus-labs/core` peer dep, for example, is now `"^2.2.1"` instead of `"workspace:^"`. Source declarations stay symbolic (`workspace:^`) so day-to-day workspace resolution is unchanged.

## 2.2.0

### Patch Changes

- [#208](https://github.com/vitus-labs/ui-system/pull/208) [`bb75613`](https://github.com/vitus-labs/ui-system/commit/bb75613ba75041ba405dbae1eb2f01ae66c7aa19) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Migrate internal `peerDependencies` to the `workspace:^` protocol. At publish time the protocol is rewritten to a real caret range (`^X.Y.Z`) — same end result for downstream consumers — but in-source declarations stay symbolic, so they don't need updating on every version bump. Deletes `scripts/sync-peer-deps.mjs` and the `version` lifecycle hooks that invoked it across 10 packages. Combined with the new `bumpVersionsWithWorkspaceProtocolOnly` and `onlyUpdatePeerDependentsWhenOutOfRange` Changesets options, minor bumps in any one package now correctly propagate as minor across the whole fixed group instead of cascading into a major bump.
