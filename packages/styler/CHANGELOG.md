# @vitus-labs/styler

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

- [#460](https://github.com/vitus-labs/ui-system/pull/460) [`e74b60a`](https://github.com/vitus-labs/ui-system/commit/e74b60a616ebe5285257b479c9b73cfb213cd93b) Thanks [@vitbokisch](https://github.com/vitbokisch)! - README: benchmark numbers of this version. A page with 1,000 elements renders on the server in 0.45 ms (was 0.49), and the package is 7.13 KB (was 7.04).

## 2.10.2

### Patch Changes

- [#456](https://github.com/vitus-labs/ui-system/pull/456) [`3c1c71d`](https://github.com/vitus-labs/ui-system/commit/3c1c71ddbba622657ecd703a828d991c31ef5b14) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Two differences between server and browser are gone:
  - `useId` below a styled component gives the same id on both sides. Before, the server rendered a `<style>` next to the element and the browser didn't, so React reported a hydration mismatch, and labels could lose their fields.
  - `styled(Component)` wins over the styles inside `Component` on the server too, at equal specificity. Before, the server wrote the wrapper's CSS first, so a page could look different after a client-side navigation.

## 2.10.1

### Patch Changes

- [#453](https://github.com/vitus-labs/ui-system/pull/453) [`85b20fa`](https://github.com/vitus-labs/ui-system/commit/85b20fa7c3504947bc9fd2673e3398d585844128) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Types that were stricter than the code, or not strict enough:
  - **styler**: `${({ theme }) => theme.colors.primary}` type-checks in strict mode. `theme` was typed as possibly undefined, although interpolations always get one (`{}` without a provider). `styled.div` is no longer possibly undefined with `noUncheckedIndexedAccess`, and tag names autocomplete.
  - **rocketstyle**: custom `dimensions` work without `as const`. Before, every prop of such a component, `children` included, had to be the name of a dimension value. Props of dimensions with `multi: true` accept a list as well as a single value; the list was rejected.
  - **elements, coolgrid**: responsive arrays accept `null` for "same as the breakpoint before", e.g. `gap={[12, null, 24]}`. It already worked at runtime.

## 2.10.0

### Patch Changes

- [#451](https://github.com/vitus-labs/ui-system/pull/451) [`6a9c1ce`](https://github.com/vitus-labs/ui-system/commit/6a9c1cea707b03ce74e1837f09f2bafc47aef1e4) Thanks [@vitbokisch](https://github.com/vitbokisch)! - A custom property can hold a `{…}` block (`--config: { a: b };`). Before, the semicolon after it was removed and the next declaration was lost.

## 2.9.3

### Patch Changes

- [#447](https://github.com/vitus-labs/ui-system/pull/447) [`fe336a9`](https://github.com/vitus-labs/ui-system/commit/fe336a95bb71d8d0bf248b9b0e172322bd471b58) Thanks [@vitbokisch](https://github.com/vitbokisch)! - - `createGlobalStyle`: server-rendered rules are removed when the component unmounts or its CSS changes. In SSR apps a page's global styles stayed in effect after navigating away.
  - A nested rule written after an at-rule that contains nested rules stays after it, so the later one wins as in native CSS, styled-components and Emotion.

## 2.9.2

No changes in this release.

## 2.9.1

No changes in this release.

## 2.9.0

### Minor Changes

- [#403](https://github.com/vitus-labs/ui-system/pull/403) [`a9ebec7`](https://github.com/vitus-labs/ui-system/commit/a9ebec75b5c3c07d58074f0f55aa7ab25f55201c) Thanks [@vitbokisch](https://github.com/vitbokisch)! - `styled(StyledComponent)` now folds into a single component at creation time (styled-components v6 semantics): the base template is followed by the extension in one rule, so the extension deterministically wins, `$`-transient props reach the base interpolations, and `${Base}` selectors still match extensions. `styled(NonStyledComponent)` and wrappers that hoist statics are unchanged. Dynamic styled components no longer forward the injected context `theme` to custom component targets (matches the static path).

  Released as a minor because both changes can alter existing output: an extension that relied on the base winning a specificity tie now loses to the extension, and a custom component that read the injected `theme` prop should call `useTheme()` instead (an explicitly passed `theme` prop is still forwarded).

### Patch Changes

- [#403](https://github.com/vitus-labs/ui-system/pull/403) [`a9ebec7`](https://github.com/vitus-labs/ui-system/commit/a9ebec75b5c3c07d58074f0f55aa7ab25f55201c) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Sheet eviction now only trims the cssText lookup caches and never the set of rules already in the DOM (it re-inserted live rules — duplicates and cascade reorder); production stores a marker instead of the cssText. `getClassName` → `insert` share the miss-path hash, and static `css` snippets reached through a function interpolation are memoized from their second use.

- [#403](https://github.com/vitus-labs/ui-system/pull/403) [`a9ebec7`](https://github.com/vitus-labs/ui-system/commit/a9ebec75b5c3c07d58074f0f55aa7ab25f55201c) Thanks [@vitbokisch](https://github.com/vitbokisch)! - `createGlobalStyle` rules are now mount-scoped and ref-counted: a dynamic global that changes value (A → B → A) replaces its previous rules instead of leaving the stale ones in effect, and rules are removed when the last instance unmounts (styled-components parity). Dynamic globals no longer hash the whole stylesheet on every client render.

- [#403](https://github.com/vitus-labs/ui-system/pull/403) [`a9ebec7`](https://github.com/vitus-labs/ui-system/commit/a9ebec75b5c3c07d58074f0f55aa7ab25f55201c) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Fix SSR/hydration gaps: hydrate every token of a merged `data-href="vl-a vl-b"` precedence tag (previously all SSR rules were duplicated on hydration), ship referenced `@keyframes` inside the component/global `<style precedence>` (they were missing from SSR HTML), and stop `useCSS` from growing the shared server buffer forever (it emits no CSS on the server; documented).

## 2.8.0

### Minor Changes

- [#376](https://github.com/vitus-labs/ui-system/pull/376) [`1036122`](https://github.com/vitus-labs/ui-system/commit/1036122c6a0fd7c2574e9a59aa693ca456f27570) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Add component selectors for static styled components (`${Button} { ... }` resolves to its class; dynamic components throw a clear error) and function themes: `<ThemeProvider theme={outer => ({ ...outer, x })}>`.

### Patch Changes

- [#376](https://github.com/vitus-labs/ui-system/pull/376) [`1036122`](https://github.com/vitus-labs/ui-system/commit/1036122c6a0fd7c2574e9a59aa693ca456f27570) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Fix stylesheet insertion: global CSS is split at top-level `;` so `@import`/`@charset` no longer break `insertRule` (and are inserted first), and boosted vs. unboosted identical CSS now get distinct class names so the boosted rule is actually inserted. Dynamic styled components without a `ThemeProvider` now receive an empty `theme` object instead of `undefined`.

- [#376](https://github.com/vitus-labs/ui-system/pull/376) [`1036122`](https://github.com/vitus-labs/ui-system/commit/1036122c6a0fd7c2574e9a59aa693ca456f27570) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Fix prop forwarding: `styled.svg` now keeps SVG attributes (`viewBox`, `xmlns`, `d`, `fill`, `stroke*`, ...), every `on[A-Z]*` event handler is forwarded (capture, media, toggle, pointer, ...), `inert`/`popover*`/`suppressHydrationWarning` are allowed, and a custom `shouldForwardProp` is now honoured for component targets.

- [#383](https://github.com/vitus-labs/ui-system/pull/383) [`85989d4`](https://github.com/vitus-labs/ui-system/commit/85989d425dc2904cee491306acbfc2aea1b125f2) Thanks [@vitbokisch](https://github.com/vitbokisch)! - - styler: without a `ThemeProvider`, interpolations still receive an empty `theme`, but `theme={}` is no longer forwarded to wrapped components.
  - styler: `on*` props are forwarded to DOM elements only when they are functions.
  - styler: a stray top-level `;` in global CSS is no longer inserted as a (throwing) rule.
  - core: `init()` only resets optional engine members (`keyframes`, `createGlobalStyle`, `useTheme`) when a full engine (`css` + `styled`) is supplied, so partial `init()` calls keep them.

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

- [#281](https://github.com/vitus-labs/ui-system/pull/281) [`4d301dd`](https://github.com/vitus-labs/ui-system/commit/4d301dd85507a1d7018d00eeb4ecc7e4cf0bafad) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Perf pass on the styler hot path — six micro-wins compounding to ~7-8% on SSR scenarios. Same engine, same output; no API or behavior changes.

  **`styled.ts` — dynamic render**
  - Drop `delete rawProps.theme` and replace with `Object.assign({ theme }, rawProps)` when `theme` isn't already provided. The `delete` was poisoning V8's hidden-class shape for every dynamic render's props object; the spread keeps the shape stable.
  - Lazy `useRef` init for the 2-slot LRU cache — one less object literal allocated per render before the first cache hit.

  **`sheet.ts` — `prepare()` / `insert()`**
  - 2-slot LRU in front of `prepareCache` and `insertCache`. Reference compare hits before `Map.get`'s hash + bucket walk, which matters on the typical SSR loop where the same component re-renders 500x with identical cssText.
  - No-`@` fast path: when cssText contains no `@`-rules and no `@layer` is configured (~95% of styled CSS), `prepare()` / `insert()` build the rule string directly and skip `splitAtRules` entirely (regex, linear scan, two intermediate arrays, map, spread — all gone).
  - `splitAtRules` inline `@`-prefix dispatch: replaced the `cssText.slice(i, i + 20)` + regex pattern with a 1-char `charCodeAt` gate that calls `startsWith` only on a match. No per-`@` allocation; `startsWith` is a V8 intrinsic.

  **`resolve.ts` — `normalizeCSS`**
  - 2-slot LRU in front of `normCache`. Same shape and rationale as the sheet caches — SSR loops alternate between very few cssText values.

  **Bench numbers** (median, single pass on the same machine; full table in `packages/styler/benchmarks/results.md`):

  | Scenario    | Pre   | Post  | Δ     |
  | ----------- | ----- | ----- | ----- |
  | ssr-static  | 674.5 | 730.4 | +8.3% |
  | ssr-dynamic | 400.7 | 429.5 | +7.2% |
  | ssr-themed  | 346.1 | 371.2 | +7.3% |

  CSR scenarios are within the noise floor (already cache-hit dominated by the per-tick repeated renders).

  All 406 styler tests and 2776 monorepo tests pass. One test (`warns in dev when two different cssText strings produce the same hash`) was updated to clear the new hot slots when bypassing the public `clearCache()` to plant its synthetic collision.

- [#282](https://github.com/vitus-labs/ui-system/pull/282) [`a5d7f8b`](https://github.com/vitus-labs/ui-system/commit/a5d7f8ba326f1208335305dd2ea076bca8b57274) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Fix CSR regression introduced by PR [#281](https://github.com/vitus-labs/ui-system/issues/281) + further perf cleanup on hot caches.

  PR [#281](https://github.com/vitus-labs/ui-system/issues/281)'s CI bench job showed **csr-many −10.0%**, csr-mount −6.2%, csr-update −6.6% vs main. The wins on SSR were real but came with these CSR regressions, which the PR shipped anyway because local bench variance hid them.

  **Root cause: `Object.assign({theme}, rawProps)` in `DynamicStyled`.** PR [#281](https://github.com/vitus-labs/ui-system/issues/281) replaced the `delete rawProps.theme` pattern with `Object.assign` to dodge a hypothesized V8 hidden-class deopt. But the deopt concern was misplaced — `rawProps` is freshly destructured per render and discarded; nothing reads it after the function returns. The `Object.assign` allocated a new object on every dynamic render, costing more than the deopt it was trying to avoid.

  **Fix.** Mutate `rawProps` directly. Skip the write entirely when there's no provider (csr-mount / csr-many runs without `ThemeProvider`) AND the caller didn't pass an explicit `theme` prop. This also saves `buildProps`'s for-in iteration one extra key.

  ```ts
  // Before (PR [#281](https://github.com/vitus-labs/ui-system/issues/281)):
  const resolveProps =
    rawProps.theme === undefined
      ? Object.assign({ theme }, rawProps)
      : rawProps;

  // After:
  if (theme !== undefined && rawProps.theme === undefined)
    rawProps.theme = theme;
  ```

  **Hot-cache cold-miss cleanup.** The 2-slot LRU hot caches in `sheet.insert()`, `sheet.prepare()`, and `normalizeCSS()` ran 4 reads + 4 compares before falling through to `Map.get` on cold-miss — paid by every csr-many call (50 distinct cssText per tick → 100% miss rate). Nested so the cold-start path is a single `null` check:

  ```ts
  // Before:
  if (hotA !== null && hotA.key === key) return hotA.value;
  if (hotB !== null && hotB.key === key) {
    /* promote */
  }
  // → 4 ops on cold start

  // After:
  if (hotA !== null) {
    if (hotA.key === key) return hotA.value;
    const hotB = this.hotB;
    if (hotB !== null && hotB.key === key) {
      /* promote */
    }
  }
  // → 1 op on cold start (hotA === null), same cost as before on hit
  ```

  All 412 styler tests + 2782 monorepo tests pass; lint and typecheck clean.

- [#274](https://github.com/vitus-labs/ui-system/pull/274) [`b4bba44`](https://github.com/vitus-labs/ui-system/commit/b4bba443b1cfb24dc350f99bba4fd2b2ca1818cd) Thanks [@vitbokisch](https://github.com/vitbokisch)! - - `elements`: `Overlay` (modal) auto-traps focus and locks page scroll while open. Focus selector widened to include `contenteditable`, `video[controls]`, `audio[controls]`, `summary`. Hooks inlined — no `@vitus-labs/hooks` peer.
  - `hooks`: add `useLocalStorage`, `useEventListener`, `useCopyToClipboard`, `useResizeObserver`.
  - `unistyle`: add `between(breakpoints, minKey, maxKey)` for closed-range media queries; dev warning for unknown theme keys; CI-enforced `ITheme` ↔ `propertyMap` parity test.
  - `styler`: hash-collision dev warning in `sheet`.
  - `kinetic`: fix `Stagger.native` dropping per-child `delay`; `Transition.native` honors `useReducedMotion`.
  - `connector-emotion` + `connector-styled-components`: per-connector smoke tests; broken `useCSS` shims removed (now styler-only).

## 2.6.2

### Patch Changes

- [#242](https://github.com/vitus-labs/ui-system/pull/242) [`c483cab`](https://github.com/vitus-labs/ui-system/commit/c483cabc569b31aca111f1bbb5e59e30801bbffc) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Five targeted hot-path optimizations across `styled`, `useCSS`, `sheet`, `resolve`, `shared`, and `forward`.

  **What changed**
  1. **`DynamicStyled` LRU-2 cacheRef** (`styled.ts`) — the previous single-slot ref missed every render when a prop alternates between two values (toggle / hover / animation frame), forcing repeated `getClassName` / `prepare` work even though both class names were already cached upstream. Two slots cover the alternation case without meaningfully growing per-instance state.
  2. **`splitAtRules` / `splitRules` char access** (`sheet.ts`) — `cssText[i]` allocates a fresh 1-char string in V8 per iteration; `cssText.charCodeAt(i)` returns a primitive. Material on long stylesheets with at-rule blocks.
  3. **`CSSResult._isDynamic` memoization** (`resolve.ts` + `shared.ts`) — `isDynamic` was rescanning the same nested CSSResult sub-trees every time a consumer (styled, useCSS, createGlobalStyle, nested interpolation) asked. Lazy-cache the result per instance; CSSResults are created once at module level and reused everywhere.
  4. **`buildProps` ref skip** (`forward.ts`) — when the caller passes no `ref`, the destructure default is `undefined`. Assigning that as an own-property still costs React a traversal during reconciliation. Skip the assignment for `undefined`; explicit `ref={null}` is preserved verbatim.
  5. **`useCSS` single-pass content check** (`useCSS.ts`) — replaces three `cssText.trim()` calls per render with one `cssText.length > 0` check. `normalizeCSS` already strips leading/trailing whitespace, so the lengthier `.trim()` invariant was redundant.

  **Bench impact** (bun 1.3.13, react 19.2.6, jsdom, three-run median):

  | Scenario    | Before (ops/s) | After (ops/s) | Δ        |
  | ----------- | -------------- | ------------- | -------- |
  | ssr-static  | 489.8          | ~712          | **+45%** |
  | ssr-dynamic | 412.9          | ~427          | +3–5%    |
  | ssr-themed  | 337.7          | ~360          | +6–7%    |
  | csr-mount   | 12195          | ~14000        | +5–20%   |
  | csr-update  | 10669          | ~13000        | +0–27%   |
  | csr-many    | 16958          | ~19500        | +15%     |

  `csr-update` was previously [#3](https://github.com/vitus-labs/ui-system/issues/3) (behind `styled-components` and `@emotion/styled`); after the LRU-2 it ties or leads. SSR scenarios were already first; the static path gets the largest absolute win because most page CSS is static and now skips per-render rescans entirely. CSR variance is inherent — React's own work dominates these scenarios — but every reproduced delta is in styler's favour.

  **Bundle**: 4.65 KB → 4.72 KB gzipped (+70 B). Under the 12 KB size budget.

  **Verification**: 393 styler tests + 2688 monorepo tests pass; biome / tsc / `pkgs:build` all green; all 6 bench scenarios show styler in the top spot vs `styled-components` 6 and `@emotion/styled` 11.

- [#253](https://github.com/vitus-labs/ui-system/pull/253) [`51f61b2`](https://github.com/vitus-labs/ui-system/commit/51f61b23f8ae7a474b1a3c68e6f4410504fd92df) Thanks [@vitbokisch](https://github.com/vitbokisch)! - `CSSResult._staticResolved` cache: memoize the resolved CSS string on `CSSResult` instances that `shared.ts#isDynamic` has classified as static. Safe because props don't affect the output when there are no function interpolations — the resolved string is then a pure function of the template literal.

  **Why**

  `shared.ts#isDynamic` already populates `_isDynamic` on every `CSSResult` reached at styled-component / globalStyle creation time. The follow-up `resolveValue` path re-walked the template's `strings` + `values` on every render even when `_isDynamic === false` was already known. The common pattern is a shared static snippet (e.g. `const base = css\`padding: 12px;\``) interpolated into many dynamic components — that snippet's resolve work was paid once per dynamic render of every consumer. Memoizing on the instance turns that into one resolve per snippet, total.

  **Measured delta**

  Same-process microbench (median of 3 runs, bun 1.3.13 + tinybench, runnable at [`packages/styler/benchmarks/perf-audit-bench.tsx`](packages/styler/benchmarks/perf-audit-bench.tsx)):

  | Helper                                                              | Old ops/s | New ops/s | Δ                   |
  | ------------------------------------------------------------------- | --------- | --------- | ------------------- |
  | `nested-static resolve` (8 repeated resolves of one shared snippet) | 2.6M      | 6.5M      | **+149.4%** (~2.5×) |

  The 8-repeat fixture models the realistic case: one static `css\`…\`` snippet that gets interpolated into many dynamic styled components. First call computes + caches; subsequent calls return the cached string in O(1).

  **Other ideas explored and dropped**

  I also benched two other candidates in this round and dropped them after the numbers came in:
  1. **`normalizeCSS` slice-batching** (replace per-char `out += css[i]` with run-based `slice` appends): +19% on long CSS strings but **−15% on short CSS**. The flushRun closure overhead dominates for short inputs. Real-app CSS is mixed, so a net regression risk on the common medium-length case wasn't worth keeping.
  2. **`sheet.insertCache` / `prepareCache` split by `boost`** (avoid `${cssText}\0` allocation in boosted lookups): when measured fairly with pre-allocated maps (matching production class-field lifetimes), the delta was **+0.2%** — noise. The string allocation V8 paid was already amortized; doubling the map count for ~0 gain isn't worth the complexity.

  **Verification**
  - 393 styler tests pass (no new tests — existing `resolve` / nested-CSSResult coverage exercises the new memoized path)
  - 2689 monorepo tests pass
  - `bun run lint`, `bun run typecheck` clean

- [#254](https://github.com/vitus-labs/ui-system/pull/254) [`60fc25c`](https://github.com/vitus-labs/ui-system/commit/60fc25c1c31526aead35a7156618ab5e2f8ac4e8) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Add behavioural lock-in tests for three perf-critical paths shipped earlier this session whose original tests were lost during PR [#242](https://github.com/vitus-labs/ui-system/issues/242)'s squash-merge.

  **What's tested**
  1. **`DynamicStyled` LRU-2 cacheRef alternation** (`styled.test.tsx`) — spy on `sheet.getClassName` and assert zero additional calls across 6 alternation renders after both slots prime. Locks in the LRU-2 cache-hit behaviour from PR [#242](https://github.com/vitus-labs/ui-system/issues/242). Without this, a future regression that quietly broke the two-slot ring buffer would only show up via downstream perf signals.
  2. **`CSSResult._isDynamic` memoization** (`shared.test.ts`) — four tests covering populate-on-first-call (static + dynamic), cache-on-subsequent-call (via sentinel mutation of `values`), and nested-CSSResult propagation. Locks in the PR [#242](https://github.com/vitus-labs/ui-system/issues/242) memo behaviour.
  3. **`CSSResult._staticResolved` cache** (`resolve.test.ts`) — four tests covering populate-on-first-resolveValue, cache-hit via sentinel mutation, no-cache for dynamic CSSResults, and fallthrough when `_isDynamic` is unclassified. Locks in the PR [#253](https://github.com/vitus-labs/ui-system/issues/253) static-resolve memoization.

  **Why now**

  The follow-up audit found these three perf-critical behaviours had no behavioural tests on `main`. The original tests I added in PR [#242](https://github.com/vitus-labs/ui-system/issues/242)'s correction commit `f4226464` weren't captured in the squash because auto-merge had already snapped its squash body to the prior commits. Without tests, a future regression silently breaks the cache hit/miss path — downstream perf signals are too slow.

  No production code changes; tests only.

  **Verification**
  - 403 styler tests pass (+10 from this PR)
  - 2699 monorepo tests pass
  - Coverage: lines 99.34%, statements 98.71%, branches 94.46%, functions 98.45% — all above thresholds
  - `bun run lint`, `bun run typecheck` clean

## 2.6.1

### Patch Changes

- [#231](https://github.com/vitus-labs/ui-system/pull/231) [`75dc87f`](https://github.com/vitus-labs/ui-system/commit/75dc87f6fbc281676d5ed0791df9a08010e414cc) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Add a tracked CSS-in-JS perf benchmark at `packages/styler/benchmarks/`. Run with `bun run bench` from the styler package. Compares `@vitus-labs/styler` against `styled-components` 6 and `@emotion/styled` 11 on six scenarios: SSR (static / dynamic / themed) + CSR (mount / update / many distinct components).

  Documents the runtime perf landscape and serves as a regression check — a >10% drop on any styler row vs `results.md` should be investigated before merging.

  No runtime change; this only adds bench infra + devDependencies (`jsdom`, `tinybench`) to styler.

- [#233](https://github.com/vitus-labs/ui-system/pull/233) [`178cf8e`](https://github.com/vitus-labs/ui-system/commit/178cf8ede7fadb9749eacdace9886d9d77d13c16) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Cache the pre-built ReactElement for the no-extra-props case of static `styled` components.

  Most `<MyStyled />` call sites pass no props beyond `ref` — the destructure, `buildProps` iteration, and `createElement` calls produce the same element shape every render. Pre-build that element once at component creation and short-circuit in the render fn when `rawProps` is empty and `ref` is nullish.

  **Impact**: styler's overhead-over-bare-React for static SSR drops from ~0.065 μs/render to ~0.008 μs/render (~88% reduction). Net effect on full SSR throughput is +3–4% because React's `renderToString` itself dominates the remaining cost. Most-benefit consumers: pages that emit many static styled components with no extra props (typical layout/typography building blocks).

  ReactElement values are immutable so sharing the cached element across renders is safe; React still treats each render as a fresh tree by identity.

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
