# @vitus-labs/unistyle

## 2.11.1

No changes in this release.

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

### Patch Changes

- [#458](https://github.com/vitus-labs/ui-system/pull/458) [`189e375`](https://github.com/vitus-labs/ui-system/commit/189e3759eaf701e63269e4b2094b12412f8b277b) Thanks [@vitbokisch](https://github.com/vitbokisch)! - React Native: `padding`, `margin` and `inset` from a theme are now in px. They came out in `rem`, which React Native can't read.

## 2.10.2

No changes in this release.

## 2.10.1

No changes in this release.

## 2.10.0

### Minor Changes

- [#451](https://github.com/vitus-labs/ui-system/pull/451) [`6a9c1ce`](https://github.com/vitus-labs/ui-system/commit/6a9c1cea707b03ce74e1837f09f2bafc47aef1e4) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Every standard CSS property has a theme key now. 208 new ones, such as `scrollMarginTop`, `maskImage`, `strokeWidth`, `borderTopWidth`, `anchorName`, `viewTransitionName` and `cornerShape`.
  - `backgroundImage` takes any CSS image. Before, `linear-gradient(…)` or `none` was wrapped in `url(…)` and dropped by the browser. URLs with spaces, quotes or brackets are quoted.
  - A specific property always wins over its shorthand (`fontSize` over `font`, `columnCount` over `columns`), whatever the order of the keys.

## 2.9.3

### Patch Changes

- [#447](https://github.com/vitus-labs/ui-system/pull/447) [`fe336a9`](https://github.com/vitus-labs/ui-system/commit/fe336a95bb71d8d0bf248b9b0e172322bd471b58) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Faster rendering: the responsive cache key is encoded directly instead of through `JSON.stringify` with a callback per property, the theme is no longer copied on every element render, and `Element` skips two redundant prop copies.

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

- [#386](https://github.com/vitus-labs/ui-system/pull/386) [`ddcbc69`](https://github.com/vitus-labs/ui-system/commit/ddcbc69f9c73cbbefb50e7f4b574312cd170a8eb) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Rebuild on `@vitus-labs/tools-*` 2.8.0.

  Build toolchain update only — the emitted JS and `.d.ts` are byte-identical
  to the 2.7.1 build for all 15 packages. No source or public API changes.

- [#373](https://github.com/vitus-labs/ui-system/pull/373) [`919c556`](https://github.com/vitus-labs/ui-system/commit/919c55608b85fb99b1cf9704e1054df9a18bd220) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Fix responsive delta optimizer dropping re-emitted nested blocks and shorthand declarations after an intermediate override, fix unitless/length property conversion kinds (gridColumnStart, flexBasis, letterSpacing, ...), make `value()` honour `em`, `%` and other output units, and remove dead `spacingShorthand`.

- [#382](https://github.com/vitus-labs/ui-system/pull/382) [`e5376d9`](https://github.com/vitus-labs/ui-system/commit/e5376d96a482071de6ea34d73836e6f4b8ea23be) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Responsive breakpoint optimizer: shorthands whose longhands don't share their name prefix (`border-radius` ↔ `border-top-left-radius`, `inset` ↔ `top`, `margin-inline` ↔ `margin-left`, `place-items` ↔ `align-items`, `gap` ↔ `row-gap`, `grid-area` ↔ `grid-row-start`, `font` ↔ `line-height`, …) now invalidate each other, so a declaration repeated after its shorthand reset it is no longer dropped.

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

### Patch Changes

- [#296](https://github.com/vitus-labs/ui-system/pull/296) [`d9af6fb`](https://github.com/vitus-labs/ui-system/commit/d9af6fb6eb39dee9970fe686945ed6b978c46286) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Deep repo audit: 6 parallel auditors (memory leaks / wasted re-renders / correctness bugs / perf / bundle / security) followed by verified fixes across 8 packages. 27 new regression tests; 2821 total pass.

  **Correctness bugs fixed**
  - **styler `normalizeCSS`**: the line-comment guard only protected `//` immediately after `:`, so protocol-relative URLs (`url(//cdn...)`), path double-slashes, and string contents (`content: "//"`, `content: "a  b"`) were truncated or collapsed. The scanner now tracks quoted-string and `url(...)` state and preserves those spans verbatim.
  - **styler `splitAtRules`/`splitRules`**: brace counting ignored quotes, so `content: "{"` corrupted depth tracking — an `@media` block after it was never extracted and its styles silently dropped in production (`insertRule` rejects the nested form). Both scanners now skip quoted spans (escape-aware).
  - **attrs + rocketstyle ref forwarding**: `useImperativeHandle(ref, () => internalRef.current, [])` snapshotted the node once at mount — after a host remount (e.g. `tag="div"` → `tag="button"`) the consumer's ref kept the detached old node. Replaced with a merged callback ref that re-fires per attach/detach, so refs always track the live node.
  - **connector-native `parseCSS`**: `!important` was not stripped — `margin: 10px !important` expanded to invalid RN styles like `{marginRight: "!important"}` (throws in dev). The suffix is now stripped before dispatch.
  - **hooks `useControllableState`**: functional updates computed from the render-captured value, so two `setValue(p => p+1)` in one event handler yielded +1, and stale closures computed from old values. Updates now route through React's functional setState in uncontrolled mode with a current-value ref for the controlled branch and `onChange`.

  **Wasted re-renders fixed**
  - **unistyle Provider**: the context value `{ ...theme, __VITUS_LABS__: {...} }` was rebuilt every render, re-rendering every theme consumer whenever the Provider's parent re-rendered. Now memoized.
  - **core Provider**: the external engine's ThemeProvider received the raw `theme` prop instead of the `useStableValue`-stabilized one, piercing every styled component's memo when consumers pass inline theme literals. Now passes the stabilized object.
  - **rocketstyle `useTheme`**: the `theme = {}` destructure default allocated a fresh object per render in no-Provider apps, missing the ThemeManager WeakMap caches and invalidating `finalProps` useMemo on every render of every rocketstyle component. Now a module-scope stable sentinel.
  - **hooks `useWindowResize`**: resize ticks resolving to unchanged dimensions re-rendered all consumers; now bails via functional-update comparison (mirrors `useElementSize`), and `onChange` only fires on real changes.
  - **connector-native `styled`**: every styled component subscribed to `useWindowDimensions()`, so rotation/resize re-rendered the entire tree — including fully static templates whose output can't change. Static templates now skip the hook entirely (variant chosen at creation time).
  - **kinetic `Transition`**: a ~12-key config object was allocated every render but only consumed inside a `[stage, delay]` effect; now built inside the effect. `TransitionGroup` also prunes its cached `onAfterLeave` closure when a leaving key reappears (web + native).

  **Bundle**
  - **unistyle −1 000 B gzipped (−8.9%)**: 238 property descriptors carried a `css` field that was always exactly `camelToKebab(key)`; the field is now derived in one pass at module load.

  **Security hardening** (audit found zero vulnerabilities — prototype-pollution guards, SHA-pinned actions, React 19 style-children escaping all verified)
  - npm provenance attestations enabled (`NPM_CONFIG_PROVENANCE`) — the workflow already granted `id-token: write`; now it's actually used.
  - `release.yml` passes `publishedPackages` through `env:` instead of inline `${{ }}` interpolation (injection-safe convention).
  - styler README documents the trusted-interpolation contract (same model as styled-components/Emotion) with do/don't examples.

  **Memory leaks**: full sweep found none — every module-level cache is bounded/weak, every listener/observer has cleanup (verified, not assumed).

## 2.7.1

## 2.7.0

### Minor Changes

- [#274](https://github.com/vitus-labs/ui-system/pull/274) [`b4bba44`](https://github.com/vitus-labs/ui-system/commit/b4bba443b1cfb24dc350f99bba4fd2b2ca1818cd) Thanks [@vitbokisch](https://github.com/vitbokisch)! - - `elements`: `Overlay` (modal) auto-traps focus and locks page scroll while open. Focus selector widened to include `contenteditable`, `video[controls]`, `audio[controls]`, `summary`. Hooks inlined — no `@vitus-labs/hooks` peer.
  - `hooks`: add `useLocalStorage`, `useEventListener`, `useCopyToClipboard`, `useResizeObserver`.
  - `unistyle`: add `between(breakpoints, minKey, maxKey)` for closed-range media queries; dev warning for unknown theme keys; CI-enforced `ITheme` ↔ `propertyMap` parity test.
  - `styler`: hash-collision dev warning in `sheet`.
  - `kinetic`: fix `Stagger.native` dropping per-child `delay`; `Transition.native` honors `useReducedMotion`.
  - `connector-emotion` + `connector-styled-components`: per-connector smoke tests; broken `useCSS` shims removed (now styler-only).

### Patch Changes

- [#270](https://github.com/vitus-labs/ui-system/pull/270) [`41772d9`](https://github.com/vitus-labs/ui-system/commit/41772d95bf281cb00b61ec34d813def70a6ce1dc) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Fix `borderCollapse`: it was declared in the `ITheme` prop type but had no `propertyMap` descriptor, so passing it type-checked yet emitted no CSS. Added the missing `simple` descriptor so `borderCollapse: 'collapse' | 'separate'` now produces `border-collapse: …`. Verified by diffing all 305 typed `ITheme` keys against the property map — this was the only typed-but-unmapped key (the other, `keyframe`, is intentionally consumed by the `animation` special handler).

## 2.6.2

### Patch Changes

- [#249](https://github.com/vitus-labs/ui-system/pull/249) [`e573e6c`](https://github.com/vitus-labs/ui-system/commit/e573e6c411ae195efe17b9d0c9dda2b218165037) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Five structural cleanups across the responsive engine. No public API or behavioural changes.

  **Changes**
  1. **`createMediaQueries`** (`responsive/createMediaQueries.ts`) — `Object.keys.reduce` → for-in + direct mutation. Avoids the keys array allocation + reduce callback overhead per breakpoint setup.
  2. **`shouldNormalize`** (`responsive/normalizeTheme.ts`) — `Object.values(props).some(...)` → for-in early-exit. Drops the values array allocation; the early `return true` is hit by any responsive token so most calls bail out quickly.
  3. **`normalizeTheme`** (`responsive/normalizeTheme.ts`) — `Object.entries.forEach` → for-in. Avoids the entries-tuple array allocation per theme normalization.
  4. **`transformTheme`** (`responsive/transformTheme.ts`) — same pattern, applied to outer (`theme`) and inner (object-shape value) loops. Two entries-array allocations skipped per pivot.
  5. **`optimizeTheme/shallowEqual`** (`responsive/optimizeTheme.ts`) — two `Object.keys` allocations replaced with for-in counting (same pattern as rocketstyle's `isShallowEqualRocketstate`).
  6. **`alignContent` isReverted check** (`styles/alignContent.ts`) — `['inline', 'reverseInline'].includes(direction)` → direct `===` comparison. Avoids the per-call 2-element array allocation on a path that fires for every styled component with a `direction` prop.

  ## Measured deltas

  Same-process microbench (median of 3 runs, bun 1.3.13 + tinybench, runnable at [`packages/styler/benchmarks/perf-audit-bench.tsx`](packages/styler/benchmarks/perf-audit-bench.tsx)):

  | Helper                                      | Old ops/s | New ops/s | Δ             |
  | ------------------------------------------- | --------- | --------- | ------------- |
  | `createMediaQueries` (5 breakpoints)        | 18.8M     | 21.6M     | **+15.9%**    |
  | `shouldNormalize` (5-prop theme)            | 20.2M     | 24.3M     | **+20.3%**    |
  | `shallowEqual` (5-key style objects, equal) | 23.2M     | 24.1M     | +4.0%         |
  | `alignContent isReverted` check             | 24.5M     | 24.6M     | +0.3% (noise) |

  The `shallowEqual` improvement is smaller than the rocketstyle equivalent because the early-exit `a === b` reference check dominates; the `alignContent` change is below noise but still a real allocation reduction. The structural argument stands for both — they just sit below tinybench's resolution for tiny inputs.

  ## Verification
  - 207 unistyle tests pass (existing suite covers all five helpers via the responsive pipeline)
  - 2688 monorepo tests pass
  - `bun run lint`, `bun run typecheck` clean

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
