# @vitus-labs/coolgrid

## 2.11.1

### Patch Changes

- [#461](https://github.com/vitus-labs/ui-system/pull/461) [`08db19b`](https://github.com/vitus-labs/ui-system/commit/08db19b1cde3de390432d93430d08cb674a289d9) Thanks [@vitbokisch](https://github.com/vitbokisch)! - React Native: `Element` and `Row` now lay out like on the web in four more cases.
  - `Element`: `block` fills a parent that aligns its children to one side. It had no effect there
  - `Element`: with a `beforeContent` or `afterContent`, `contentAlignX`, `beforeContentAlignY` and the other slot alignments work on the axis where the slot wraps. The content stayed at the start
  - `Element`: with a `beforeContent` or `afterContent`, an `Element` in a row is as wide as all of its slots. The main content was not counted, so the next sibling covered it
  - coolgrid: columns fill a `Row` that has a height of its own

  Nothing changes on the web.

## 2.11.0

### Minor Changes

- [#458](https://github.com/vitus-labs/ui-system/pull/458) [`189e375`](https://github.com/vitus-labs/ui-system/commit/189e3759eaf701e63269e4b2094b12412f8b277b) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Faster components. In Chromium and WebKit, a page of 100 cards (802 elements) mounts in 36–37% less JavaScript time and updates in 44% less. rocketstyle buttons, `attrs` components and `Element` update in about half the time, a closed `Overlay` in about three quarters. On the server, the same page takes 36% fewer instructions. The HTML and CSS are the same as before.
  - rocketstyle calculates a theme once per combination of dimensions and mode, and all instances use it. Defining a component costs about half
  - `Element`, `Text`, `attrs` and rocketstyle render through fewer component layers and hooks
  - `styler` reuses the finished CSS when the functions in a template return the same values as before, also across elements of one component
  - `Overlay` keeps its handlers in one object per overlay instead of a hook each
  - `useMediaQuery` (and with it every Kinetic element) uses one listener per query for the whole page, not one per component
  - New in core: `mergeRefs` and `createSharedValue`

  Details to know:
  - When a rocketstyle `provider` is hovered or focused, only components with `.config({ consumer })` render again. Before, all rocketstyle components inside it did
  - `.config({ passProps: [] })` passes no styling props. It passed all of them
  - A rocketstyle component without a single chained call renders. It threw an error

## 2.10.2

No changes in this release.

## 2.10.1

### Patch Changes

- [#453](https://github.com/vitus-labs/ui-system/pull/453) [`85b20fa`](https://github.com/vitus-labs/ui-system/commit/85b20fa7c3504947bc9fd2673e3398d585844128) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Types that were stricter than the code, or not strict enough:
  - **styler**: `${({ theme }) => theme.colors.primary}` type-checks in strict mode. `theme` was typed as possibly undefined, although interpolations always get one (`{}` without a provider). `styled.div` is no longer possibly undefined with `noUncheckedIndexedAccess`, and tag names autocomplete.
  - **rocketstyle**: custom `dimensions` work without `as const`. Before, every prop of such a component, `children` included, had to be the name of a dimension value. Props of dimensions with `multi: true` accept a list as well as a single value; the list was rejected.
  - **elements, coolgrid**: responsive arrays accept `null` for "same as the breakpoint before", e.g. `gap={[12, null, 24]}`. It already worked at runtime.

## 2.10.0

No changes in this release.

## 2.9.3

No changes in this release.

## 2.9.2

No changes in this release.

## 2.9.1

### Patch Changes

- [#426](https://github.com/vitus-labs/ui-system/pull/426) [`158c340`](https://github.com/vitus-labs/ui-system/commit/158c34003417b3b60f12b2b64a6c13f10c0789be) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Follow-up fixes:
  - **unistyle / coolgrid**: `spaceEvenly` is now mapped to `space-evenly` in `ALIGN_CONTENT_MAP_X` / `ALIGN_CONTENT_MAP_Y`. coolgrid's `contentAlignX="spaceEvenly"` (already allowed by its type) was silently ignored; Element's `alignX` / `alignY` / `content*Align*` props accept it too.
  - **unistyle**: theme property types now accept values that `value()` already passed through at runtime — `var(--x)` (also for colors), `clamp()`, `min()`, `max()`, and the `ch`, `cm`, `mm`, `in`, `pt`, `pc` units.
  - **kinetic**: with reduced motion, `<Stagger>` / `kinetic().stagger()` fired `onAfterLeave` after the first child left instead of after the last (every child's leave completes synchronously in one commit). It now fires once, after all children.
  - **rocketstyle**: the `.attrs()` callback helpers type (`AttrsCb`) named `createElement`, but the runtime passes core's `render` as `helpers.render`. The type now matches the implementation.

## 2.9.0

### Patch Changes

- [#402](https://github.com/vitus-labs/ui-system/pull/402) [`dd04b9f`](https://github.com/vitus-labs/ui-system/commit/dd04b9fc925ab10024f0a7dc833ec1dac4df52ea) Thanks [@vitbokisch](https://github.com/vitbokisch)! - **unistyle** — responsive pipeline fixes from the 2026-11 audit:
  - `makeItResponsive` no longer resolves CSS results with empty props when breakpoints exist. Styles whose CSS contains a function interpolation (`extendCss` callbacks, `colCss` / `rowCss`, Element `css` callbacks reading `props.theme`) now take the unoptimized path and resolve with real render-time props instead of silently rendering the wrong value or dropping the line.
  - A `css\`…\`` result (or any non-plain object) used as a theme value is no longer mistaken for a breakpoint map and dropped.
  - The output cache is scoped per `styles` function and `normalize` flag: two components sharing one theme object no longer share output.
  - **Behaviour change:** responsive arrays with holes now inherit the previous breakpoint, as the README documents: `[12, null, 15]` gives `sm: 12` (was `sm: 15`), and a leading hole (`[null, 4]`) leaves `xs` unset (was `4`).
  - `createMediaQueries` defaults `rootSize` to 16 (a missing `rootSize` produced `NaNem`).
  - The breakpoint delta optimizer re-emits declarations reset by related properties at an intermediate breakpoint (`border-top` / `border-color`, `border-width` / `border-top`, `grid-area` / `grid-row`, logical / physical sides such as `margin-inline-start` / `margin-left`), and ignores `/* … */` comments.
  - Faster responsive cache misses: family-indexed delta invalidation, key-indexed `styles()` descriptor lookup, and a bounded content-keyed cache for fresh plain-data theme objects.

  **coolgrid** — `Col` clamps `size` to `columns`, so `size > columns` no longer produces a width over 100%.

## 2.8.0

### Patch Changes

- [#373](https://github.com/vitus-labs/ui-system/pull/373) [`919c556`](https://github.com/vitus-labs/ui-system/commit/919c55608b85fb99b1cf9704e1054df9a18bd220) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Col: use the same relative unit for gap in width calc and margin, hide size-0 columns with `display: none` (no longer focusable off-screen), and native Row now calls a user-supplied `onLayout`.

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

### Patch Changes

- [#276](https://github.com/vitus-labs/ui-system/pull/276) [`d25e339`](https://github.com/vitus-labs/ui-system/commit/d25e3393a7af48c2367986a6e77f70b2812235c0) Thanks [@vitbokisch](https://github.com/vitbokisch)! - - `elements/Overlay`: strip `body.overflow` management from `useScrollReposition`. `useScrollLock` is now the sole owner, gated on `isContentLoaded`. Fixes a silent permanent scroll-lock on async-mount modals.
  - `elements/Overlay/useOverlay`: remove `prevFocusRef` (set, never read) and its dead effect.
  - `kinetic`: `Transition.tsx` honors the `delay` prop (was advertised, ignored on web).
  - `hooks`: drop `useFocus` and `useHover` from the native re-exports — they return DOM-only handler names that no RN component fires.
  - `coolgrid`: delete `Container/utils.ts:getContainerWidth` — exported but only consumed by its own tests.

- [#273](https://github.com/vitus-labs/ui-system/pull/273) [`1ff9db0`](https://github.com/vitus-labs/ui-system/commit/1ff9db072b4e7c47dde960aefde7d3991944e834) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Perf + correctness audit, round 3 — seven fixes across five packages, identified by a multi-modal codebase audit with 3-judge adversarial verification per finding.

  **Correctness fix (kinetic)** — `nextFrame` now returns a canceller that aborts both rAFs. The prior implementation returned only the OUTER rAF id, so cleanup left the inner rAF live and the transition callback fired against potentially-stale or detached elements on fast toggles (open-while-closing, StrictMode double-invoke). All 6 call sites in `Transition` / `TransitionItem` / `TransitionRenderer` updated in lockstep.

  **Memory hygiene**
  - `styler`: `sheet.insertCache` and `sheet.prepareCache` were keyed by full cssText (200–5000 B per entry) and only cleared by HMR/SSR hooks — long-running SPAs accumulated every unique cssText forever. `evictIfNeeded()` now bounds all three caches via the existing `evictMapByPercent`.
  - `kinetic`: `splitCache` (className → string[] memoization) was unbounded module-level Map; now capped at 256 entries with the same oldest-10%-evict pattern.

  **Per-render allocations**
  - `coolgrid`: `omitCtxKeys` rebuilt a 10-key Set on every Container/Row/Col render (5 components, web + native). Now uses a module-scope `CONTEXT_KEYS_SET`, matching the `omitKeysSet`/`filterAttrsSet` pattern from PR [#268](https://github.com/vitus-labs/ui-system/issues/268).
  - `connector-native`: `styled` re-spread `forwardedProps` into `createElement` despite the object being freshly allocated one line earlier and held by no caller. Now mutates directly (mirrors the styler rawProps-mutation trick); also hoists the `shouldForwardProp` resolution to component-creation time.

  **Algorithmic / consistency**
  - `rocketstyle`: `removeNullableValues` was O(n²) (`.filter().reduce(spread)` allocates a fresh accumulator per step). Now O(n) single-pass, matching the sibling implementation in `@vitus-labs/attrs`.
  - `kinetic`: `parseTransformString` allocated a fresh stateful `RegExp` on every call. `TRANSFORM_RE` now hoisted to module scope (mirrors the existing `EASING_NAMES` pattern in the same file); `lastIndex` reset per use.

  Verified by 2-of-3 adversarial judges (correctness / perf / safety lenses) per finding, with 9 separate candidates refuted and excluded. Full suite 2730+ pass; 5 new lock-in tests covering the nextFrame canceller and the multi-cache eviction.

## 2.6.2

### Patch Changes

- [#245](https://github.com/vitus-labs/ui-system/pull/245) [`5540257`](https://github.com/vitus-labs/ui-system/commit/5540257276936fc226be8ee28859d63d0d1f5737) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Two small structural cleanups in `useContext.tsx`. No public API or behavioural changes.

  **Changes**
  1. **Drop the `pickThemeProps` wrapper.** It was a one-line indirection around `pick(props, keywords)` used at a single call site. Inlined the `pick` call and removed the unused `PickThemeProps` exported type (no external consumers — `useContext.tsx` is not re-exported from `index.ts`).
  2. **`getGridContext`: direct property access on `props` for top-level keys.** Callers always pass a plain object (a `pick()` result or a user-supplied literal), so `(props as Obj).columns` is equivalent to `get(props, 'columns')` but skips `get`'s path-parsing + safety-guard loop. The nested theme lookups (`'grid.columns'` / `'coolgrid.columns'`) still go through `get` because they have real nested paths.

  **Verification**
  - 77 coolgrid tests pass (no new tests — the existing suite covers `getGridContext`, `useGridContext`, and the Container/Row/Col consumer paths)
  - 2688 monorepo tests pass
  - `bun run lint`, `bun run typecheck` clean

  **Honest framing**

  Structural cleanup, not a measurable headline perf win. Two `get` calls saved per `getGridContext` invocation (which fires once per Container/Row/Col render), plus one less function call per `useGridContext`. No microbench in-tree, so no claimed delta — the wins are theoretical and compound across deep grid trees but are not visible at single-component granularity.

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
