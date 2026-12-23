# @vitus-labs/rocketstyle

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

## 2.10.2

No changes in this release.

## 2.10.1

### Patch Changes

- [#453](https://github.com/vitus-labs/ui-system/pull/453) [`85b20fa`](https://github.com/vitus-labs/ui-system/commit/85b20fa7c3504947bc9fd2673e3398d585844128) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Types that were stricter than the code, or not strict enough:
  - **styler**: `${({ theme }) => theme.colors.primary}` type-checks in strict mode. `theme` was typed as possibly undefined, although interpolations always get one (`{}` without a provider). `styled.div` is no longer possibly undefined with `noUncheckedIndexedAccess`, and tag names autocomplete.
  - **rocketstyle**: custom `dimensions` work without `as const`. Before, every prop of such a component, `children` included, had to be the name of a dimension value. Props of dimensions with `multi: true` accept a list as well as a single value; the list was rejected.
  - **elements, coolgrid**: responsive arrays accept `null` for "same as the breakpoint before", e.g. `gap={[12, null, 24]}`. It already worked at runtime.

## 2.10.0

### Patch Changes

- [#451](https://github.com/vitus-labs/ui-system/pull/451) [`6a9c1ce`](https://github.com/vitus-labs/ui-system/commit/6a9c1cea707b03ce74e1837f09f2bafc47aef1e4) Thanks [@vitbokisch](https://github.com/vitbokisch)! - `$rocketstyle` in `.styles()` has the resolved type for values made with `mode()`: the value itself, not the function.

## 2.9.3

### Patch Changes

- [#447](https://github.com/vitus-labs/ui-system/pull/447) [`fe336a9`](https://github.com/vitus-labs/ui-system/commit/fe336a95bb71d8d0bf248b9b0e172322bd471b58) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Run the cleanup function that a React 19 ref callback may return. `Element` and every `attrs` / `rocketstyle` component dropped it, so observers set up in a ref were never disconnected.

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

- [#399](https://github.com/vitus-labs/ui-system/pull/399) [`c27fde5`](https://github.com/vitus-labs/ui-system/commit/c27fde58aa7588e3e60d2820bd0007135f83922e) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Fix Overlay, Iterator, Content and rocketstyle bugs found in the 2026-11 elements audit, and make two hot paths cheaper.
  - **rocketstyle:** `mode(light, dark)` values returned by transform-dimension callbacks (e.g. a `modifiers` "outlined" callback) are now resolved for the active mode. Before, the raw function was merged into `$rocketstyle` and emitted as CSS (`border-color: (mode) => …`).
  - **Overlay:** with nested modals only the topmost focus trap handles Tab. Before, the outer modal's trap pulled focus back to its own first control.
  - **Overlay:** the modal focus trap skips `input[type="hidden"]` and elements inside `[hidden]` / `[inert]` subtrees, so autofocus and Tab wrapping land on real controls.
  - **Overlay:** `alignX="center"` / `alignY="center"` now fall back to the side that pulls the content back on-screen. Overflowing on the right right-aligns the content to the trigger (and the same for bottom, left and top). Before, it picked the opposite side and moved the content further off-screen.
  - **Overlay:** a hover overlay no longer stays stuck open after a nested overlay closes if the pointer left while the nested one was open. Presence tracking keeps running while blocked; only closing is held back until it unblocks.
  - **Overlay:** a closed click-to-open overlay now listens for clicks on its trigger only. It adds a `document` listener only while it is open. 500 closed overlays used to add about 280µs to every page click.
  - **Iterator:** in children mode, `false` / `null` children no longer count toward `first` / `last` / `position`, and the items of a nested `.map()` array each get `itemProps` and their own positional metadata. Keyed items still keep their state across reorders.
  - **Element / Content:** `gap` puts its margins on the correct side for `reverseInline` / `reverseRows`.
  - **rocketstyle:** the dimensions map, reserved-key list and omit `Set` are now cached per dimension-themes object and shared across instances. Before, every instance rebuilt them on mount.
  - **attrs / rocketstyle:** `getDefaultAttrs()` now includes `.attrs(..., { priority: true })` values in the same order as the HOC (priority attrs, then attrs).

## 2.8.0

### Patch Changes

- [#372](https://github.com/vitus-labs/ui-system/pull/372) [`9606862`](https://github.com/vitus-labs/ui-system/commit/960686214dd5e5353dea900814e3af9c9505c4f6) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Correctness fixes: `isEqual` compares non-plain objects (Date/Map/Set/class instances) by reference instead of reporting distinct instances equal; rocketstyle `.theme()` keeps arrays and non-plain values intact and `.config({ inversed: false })` can now override `true`; rocketstories no longer re-prepends the prefix when chaining and `.config({ name })` takes effect.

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

### Patch Changes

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

- [#268](https://github.com/vitus-labs/ui-system/pull/268) [`a99742a`](https://github.com/vitus-labs/ui-system/commit/a99742a27279399f4533fb7f620ca036c7075c6f) Thanks [@vitbokisch](https://github.com/vitbokisch)! - `omit()` now accepts a prebuilt `ReadonlySet` of keys in addition to an array, and the three per-render callers feed it a stable Set so the lookup Set is no longer rebuilt on every render.

  **Why**

  `omit` builds `new Set(keys)` internally for O(1) lookups. When the key list is stable for a component's lifetime — which it is at every render-path caller — that Set was being reconstructed every render for nothing. The Set construction dominates the call cost when the source object is small (the usual case for props).

  Three hot callers, all previously passing a stable key array and paying the rebuild:
  - **rocketstyle** (`rocketstyle.tsx`, `finalProps` assembly) — additionally rebuilt a 3-way `[...RESERVED_STYLING_PROPS_KEYS, ...PSEUDO_KEYS, ...options.filterAttrs]` array each render. Now memoized into a single `Set` via `useMemo` (all three sources are stable for the instance).
  - **elements/List** — built a module-scope `Set` from the constant `Iterator.RESERVED_PROPS`.
  - **attrs** — built the `Set` once in the factory closure from `options.filterAttrs` (fixed at component-config time).

  `omit` stays fully backward compatible: array callers hit the same `new Set(keys)` path as before; only the internal length check moved from `keys.length` to `keysSet.size`.

  **Measured delta**

  Head-to-head microbench (median of 5 passes), realistic `finalProps` call: ~18-key mergeProps (dimension keywords + DOM/component props), 18 stable omit keys. Outputs byte-identical across all three strategies.

  | Strategy                                 | V8 (Node)             | JSC (Bun)             |
  | ---------------------------------------- | --------------------- | --------------------- |
  | current (concat + `new Set` each render) | 1.6M ops/s            | 1.5M ops/s            |
  | memoized array (Set still rebuilt)       | 1.7M ops/s (+5%)      | 1.5M ops/s (+2%)      |
  | **prebuilt Set (this change)**           | **3.0M ops/s (+47%)** | **6.5M ops/s (+77%)** |

  Memoizing the array alone barely moves the needle — the per-render `new Set` rebuild is the real cost, and passing a prebuilt Set removes it entirely.

- [#266](https://github.com/vitus-labs/ui-system/pull/266) [`d61892e`](https://github.com/vitus-labs/ui-system/commit/d61892ea0010d91eba81dd6a214dcb9f91554641) Thanks [@vitbokisch](https://github.com/vitbokisch)! - `calculateStylingAttrs`: drop per-render allocations on the dimension-resolution hot path. Replace `Object.keys(dimensions).forEach` and `Object.entries(result).forEach` with `for…in` loops, and replace the per-dimension `new Set(Object.keys(dimensions[key]))` keyword lookup with direct `Object.hasOwn` membership.

  **Why**

  `calculateStylingAttrs` runs in the `EnhancedComponent` render body (rocketstyle.tsx:351) — once per render of every rocketstyle-wrapped component, not memoized. The old implementation allocated, per render: a keys array + closure for `Object.keys(dimensions).forEach`, an entries array + closure for `Object.entries(result).forEach`, and — for each unresolved boolean dimension — a fresh `Set` plus its backing `Object.keys` array. The `Set` is rebuilt every render even though `dimensions[key]` is a stable config object, so the keyword membership was recomputed from scratch each time.

  `Object.hasOwn(dimensions[key], k)` is the exact equivalent of the prior `keywordSet.has(k)` (own enumerable keys of a plain config object) with zero allocation, and matches the `for…in` precedent already established by `pickStyledAttrs` directly above.

  **Measured delta**

  Head-to-head microbench (median of 5 passes, interleaved to neutralize drift), realistic fixture: 3 dimensions (~4–5 keywords each), `useBooleans` on, props = mix of dimension keywords + typical non-dimension props (`className`, `onClick`, `children`, `data-*`, `aria-*`, `style`, …). Outputs byte-identical between old and new.

  | Engine    | Old        | New        | Δ        |
  | --------- | ---------- | ---------- | -------- |
  | V8 (Node) | 2.0M ops/s | 2.3M ops/s | **+13%** |
  | JSC (Bun) | 1.7M ops/s | 8.6M ops/s | **+79%** |

  JavaScriptCore optimizes the `for…in` + `Object.hasOwn` form far better than `Object.keys`/`forEach`/`Set`; V8 gains are smaller but consistent. The rewrite is simpler code and faster on both engines.

- [#279](https://github.com/vitus-labs/ui-system/pull/279) [`fd0a6ac`](https://github.com/vitus-labs/ui-system/commit/fd0a6ac19c8171db5d407cb29d337fccfda5649d) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Performance pass on `@vitus-labs/rocketstyle` and `@vitus-labs/attrs`:
  - `attrs` and `rocketstyle`: wrap the innermost `EnhancedComponent` in `memo()`. attrs' `attrsHoc` already stabilizes its output via `useStableValue` + `useMemo`; rocketstyle's `rocketstyleAttrsHoc` now follows the same pattern. With both, a content-equal parent re-render bails at the memo boundary instead of walking the HOC stack.
  - `rocketstyleAttrsHoc`: brought to parity with `attrsHoc` (PR [#170](https://github.com/vitus-labs/ui-system/issues/170) pattern). Adds `useStableValue` + `useMemo` + a fast path for "no `.attrs()` configured" — the common case for rocketstyle components built with `.theme()`/dimensions only, which previously rebuilt every prop merge on every render.
  - `usePseudoState`: handlers ref-captured. Consumers passing inline `onMouseEnter`/`onMouseLeave`/etc (the common React idiom) no longer churn the wrapped handler identities every render, so downstream memoization actually takes effect on interactive components.
  - `useTheme`: drop the pointless `useMemo` wrapping `{ theme, mode, isDark, isLight }`. All call sites destructure the primitives; the memo bookkeeping cost more than the recomputation.
  - `useRef` hooks (both packages): add empty `[]` deps to `useImperativeHandle` so the getter isn't re-registered every render.
  - `chainOrOptions` + `chainReservedKeyOptions` (rocketstyle): replace `reduce-with-spread-accumulator` (O(K²)) with single-pass mutation (O(K)).
  - `validateInit` (rocketstyle): replace nested `.some()` with module-level `Set` lookup (O(R + D) instead of O(R × D)).
  - `calculateChainOptions` (both): drop the dead `const result = {}` allocation in the early-return path.

  Dead code removed:
  - `rocketstyle/constants/booleanTags.ts`: 33-line constant array imported by nothing in production. Only its own test referenced it.
  - `rocketstyle/utils/theme.ts`: orphan `calculateChainOptions` (a 2-arg variant unused outside its own test; the live impl lives in `utils/attrs.ts`).
  - `rocketstyle.tsx`: duplicate `IS_ROCKETSTYLE` + `displayName` assignment block.

## 2.6.2

### Patch Changes

- [#247](https://github.com/vitus-labs/ui-system/pull/247) [`00fdadc`](https://github.com/vitus-labs/ui-system/commit/00fdadc215bd2ddc67daad88e9294c496e148204) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Four small structural cleanups across the render path. No public API or behavioural changes.

  **Changes**
  1. **`pickStyledAttrs`** (`utils/attrs.ts`) — switch from `Object.keys(props).reduce(...)` to a direct `for...in` loop. Fires once per render of every rocketstyle-wrapped component; drops the intermediate `Object.keys` array allocation.
  2. **`isShallowEqualRocketstate`** (`rocketstyle.tsx`) — replace `Object.keys(a)` + `Object.keys(b)` with two `for...in` scans. Same key-walking semantics, two fewer transient string-array allocations per render.
  3. **`getThemeByMode`** (`utils/theme.ts`) — recursive theme walker: same `reduce` → `for...in` swap. Called inside cached `useMemo` blocks (one per theme/mode transition), so smaller payoff than per-render helpers but keeps the pattern consistent.
  4. **`PSEUDO_AND_META_KEYS` hoisted** (`constants/index.ts` + `rocketstyle.tsx`) — the render body was allocating a fresh `[...PSEUDO_KEYS, ...PSEUDO_META_KEYS]` 6-element array on every render to feed `pick()`. Pre-merged the constant at module scope.

  **Verification**
  - 236 rocketstyle tests pass (existing suite exhaustively covers `pickStyledAttrs`, `isShallowEqualRocketstate`'s shallow-equal contract, `getThemeByMode`'s recursive resolution, and the pseudo-state pickup path)
  - 2688 monorepo tests pass
  - `bun run lint`, `bun run typecheck` clean

  **Honest framing**

  Structural cleanup, **not a measurable headline perf win**. No microbench in-tree for rocketstyle, so no claimed delta. The wins are a handful of array allocations skipped per render — they compound across deep rocketstyle component trees (large design systems with many wrapped primitives) but live below single-component noise.

## 2.6.1

## 2.6.0

## 2.5.0

### Minor Changes

- [#227](https://github.com/vitus-labs/ui-system/pull/227) [`4114383`](https://github.com/vitus-labs/ui-system/commit/4114383abde75ce242fe38e2f08a67f17e567733) Thanks [@vitbokisch](https://github.com/vitbokisch)! - `.attrs()` callback form now keeps literal narrowing — no more `as const` workarounds.

  **What changed**

  `.attrs()` is now an overloaded interface with two signatures:
  - **Object form**: `<P extends TObj = {}>(param: P & Partial<NoInfer<DFP>>, …)`.
  - **Callback form**: `<P extends TObj = {}>(param: AttrsCb<DFP & P, Theme<T>>, …)`.

  The callback signature uses `AttrsCb<DFP & P, …>` directly so the return literal narrows contextually against `DFP`. Previously the single branched signature combined with the `Partial<NoInfer<DFP>>` from the object path caused literals in the callback's return to widen — consumers had to write:

  ```ts
  .attrs(({ rootElement }) => ({
    tag: 'ul' as const,        // ← needed before
    contentAlignX: 'block' as const,
  }))
  ```

  After this change, the `as const` is no longer needed — `'ul'` contextually narrows to `HTMLTags`.

  ```ts
  .attrs(({ rootElement }) => ({
    tag: 'ul',           // ✓ narrows to literal 'ul' assignable to HTMLTags
    contentAlignX: 'block',
  }))
  ```

  **No behavioral change** for existing object-form `.attrs({…})` or explicit-`<P>` callback `.attrs<P>((props) => …)` patterns. The OA-overlapping widening and EA-key optionality from the previous release stay intact.

## 2.4.0

### Minor Changes

- [#225](https://github.com/vitus-labs/ui-system/pull/225) [`a2f4762`](https://github.com/vitus-labs/ui-system/commit/a2f47626a0e8cd23469ac697f048897d99fabde2) Thanks [@vitbokisch](https://github.com/vitbokisch)! - `.attrs({ x: defaultValue })` now makes `x` optional at the JSX call site.

  Semantically, `.attrs()` provides a runtime default — so the consumer shouldn't be required to pass that prop. The previous types didn't reflect that: keys passed to `.attrs()` stayed required at the call site (especially when they overlapped with the wrapped component's required props, e.g. `component` on `List`).

  Two changes:
  - **DFP widening**: `IRocketStyleComponent`'s `DFP` now strips OA keys that EA defaults and re-adds them as `Partial`, and feeds `Partial<EA>` into the merge — every `.attrs()`-provided key becomes optional at the call site.
  - **`.attrs()` inference**: previously the object-form `.attrs({ … })` didn't update EA without an explicit `<P>` annotation (the param type `Partial<MergeTypes<[DFP, P]>>` defeated P inference). The new signature uses `P & Partial<NoInfer<DFP>>`, letting TS infer P from the param's keys while still accepting extra DFP defaults.

  Result on wrappers like:

  ```ts
  const CardList = rocketstyle()({ component: List, name: "CardList" }).attrs({
    component: Card,
    rootElement: false,
  });
  ```

  - `<CardList data={users} itemKey="id" />` — compiles (component default from .attrs).
  - `<CardList data={users} component={OtherCard} itemKey="id" />` — still compiles (override).
  - `<CardList data={users} valueName="x" />` — still rejected (per-mode narrowing from [#222](https://github.com/vitus-labs/ui-system/issues/222) preserved).

  **Behavior change to be aware of**: `.attrs<{ isRequired: boolean }>({ isRequired: true })` no longer requires `isRequired` at the JSX call site (it has a default). This is consistent with what `.attrs` means, but if anyone was relying on `.attrs()` keys being required JSX props, that no longer holds.

  Callback-form `.attrs((props) => …)` does not infer P; pass it explicitly (`.attrs<P>((props) => …)`) if you want callback-set defaults to widen the type surface.

## 2.3.0

### Minor Changes

- [#222](https://github.com/vitus-labs/ui-system/pull/222) [`5ec636e`](https://github.com/vitus-labs/ui-system/commit/5ec636e0a10eff4c72e414fe22a4ceb8e7ae0e05) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Preserve per-mode narrowing on overloaded components through `rocketstyle()` wrapping.

  PR [#199](https://github.com/vitus-labs/ui-system/issues/199) made `Iterator` and `List` overloaded interfaces so direct call sites get strict per-mode discrimination (e.g. `<List data={users} valueName="x" />` is rejected because `valueName?: never` on the object-array branch). Wrapping with `rocketstyle()({ component: List })` lost that — `ExtractProps<C>` picked the last overload, so the wrapper exposed only `ChildrenProps` and every iterator-style call errored.

  The fix is two-layered:
  - `ExtractProps` now pattern-matches against 1–4 callable overloads and returns the union of every overload's first-param type. Single-callable and plain-object inputs fall through to the previous behaviour unchanged.
  - `IRocketStyleComponent`'s `DFP` distributes over `OA`'s union branches and intersects each branch raw (not via `MergeTypes`), so `valueName?: never` markers survive — `MergeTypes`' `ExtractNullableKeys` would otherwise strip them.

  Result on wrapped components like `rocketstyle()({ component: List })`:
  - `<StyledList data={users} component={Card} />` — compiles (object-array branch).
  - `<StyledList data={users} valueName="x" component={Card} />` — rejected.
  - `<StyledList data={strings} component={Item} valueName="x" />` — compiles (string-array branch).
  - `<StyledList>{children}</StyledList>` — compiles (children branch).
  - `<StyledList data={strings}>{children}</StyledList>` — rejected (mode mixing).

  Trade-off: per-`T` narrowing inside `itemProps` / `wrapProps` callbacks is lost through the wrap (the callback's `item` argument is the constraint's upper bound, not the consumer's concrete `T`). Direct `<List data={users} itemProps={(u) => …} />` keeps full per-`T` narrowing. Wrapped consumers who need the concrete type in callbacks can annotate explicitly: `itemProps={(item: User) => …}`.

## 2.2.1

### Patch Changes

- [#217](https://github.com/vitus-labs/ui-system/pull/217) [`29aaed2`](https://github.com/vitus-labs/ui-system/commit/29aaed20c73c6cd466e0ac2ffb1512d4c519883a) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Fix publishing of internal `peerDependencies` — 2.2.0 shipped with the literal string `"workspace:^"` in published `peerDependencies`, which Bun (correctly) refuses to install. `npm publish` rewrites the workspace protocol in `dependencies` but **not** in `peerDependencies`, and `changeset publish` invokes `npm publish` under the hood. We now rewrite `workspace:^` (and `workspace:~`, `workspace:*`) to concrete caret ranges in a pre-publish step. The published artifact for `@vitus-labs/core` peer dep, for example, is now `"^2.2.1"` instead of `"workspace:^"`. Source declarations stay symbolic (`workspace:^`) so day-to-day workspace resolution is unchanged.

## 2.2.0

### Patch Changes

- [#210](https://github.com/vitus-labs/ui-system/pull/210) [`04aaac3`](https://github.com/vitus-labs/ui-system/commit/04aaac3cdb95dab6a4040013e0937a6120a01e15) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Two correctness fixes uncovered by the docs audit. Fix `isDark`/`isLight` swap in `getDefaultAttrs` mode helpers (`rocketstyle.tsx:532-533`) — runtime renders were correct via `useTheme`, but the static introspection path used by rocketstories fed `.attrs()` callbacks inverted helpers, so any story whose attrs branched on `helpers.isDark`/`helpers.isLight` showed wrong-mode-sensitive defaults. Tighten `IRocketStories.init` interface from a method (`() => {...}`) to a property literal — the runtime is an object literal, so `stories.init()` typechecked but threw `init is not a function` at runtime; now the type matches runtime. Includes regression tests for both.

- [#210](https://github.com/vitus-labs/ui-system/pull/210) [`04aaac3`](https://github.com/vitus-labs/ui-system/commit/04aaac3cdb95dab6a4040013e0937a6120a01e15) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Fix component-swap leak in `.config({ component })`. When `cloneAndEnhance` swaps the underlying component, the prior `attrs`, `priorityAttrs`, `compose`, and `filterAttrs` chain values were silently carried forward — they were tailored to the previous component's prop shape and could leak invalid props onto the rendered output. Now those chain values reset on component change. Style-side state (themes, dimensions, statics, pseudo) is preserved. Same-component swaps remain a no-op for attrs.

- [#208](https://github.com/vitus-labs/ui-system/pull/208) [`bb75613`](https://github.com/vitus-labs/ui-system/commit/bb75613ba75041ba405dbae1eb2f01ae66c7aa19) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Migrate internal `peerDependencies` to the `workspace:^` protocol. At publish time the protocol is rewritten to a real caret range (`^X.Y.Z`) — same end result for downstream consumers — but in-source declarations stay symbolic, so they don't need updating on every version bump. Deletes `scripts/sync-peer-deps.mjs` and the `version` lifecycle hooks that invoked it across 10 packages. Combined with the new `bumpVersionsWithWorkspaceProtocolOnly` and `onlyUpdatePeerDependentsWhenOutOfRange` Changesets options, minor bumps in any one package now correctly propagate as minor across the whole fixed group instead of cascading into a major bump.
