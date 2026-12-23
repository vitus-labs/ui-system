# @vitus-labs/core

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

No changes in this release.

## 2.10.0

No changes in this release.

## 2.9.3

### Patch Changes

- [#446](https://github.com/vitus-labs/ui-system/pull/446) [`b1c11cd`](https://github.com/vitus-labs/ui-system/commit/b1c11cd7a3e5965e12d0a5534368e82ab198f35e) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Remove the `react-is` dependency: no published package has a third-party runtime dependency anymore. `render()` now also accepts `<Activity>`, which `react-is` does not recognize. Core exports the `PlatformConfig` type, so `export const { css, styled } = config` works with declaration output under TypeScript 7.1.

- [#447](https://github.com/vitus-labs/ui-system/pull/447) [`fe336a9`](https://github.com/vitus-labs/ui-system/commit/fe336a95bb71d8d0bf248b9b0e172322bd471b58) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Fix hooks and `Overlay` that disagreed with each other or with their callers:
  - `useScrollLock` and modal `Overlay`s share one lock. Closing them out of order unlocked the page under an open modal and then left it unscrollable.
  - `useFocusTrap` and modal `Overlay`s share one stack. A modal opened from a trapped container pinned Tab to its first control, and closing the outer one first moved focus out of the open modal.
  - `useControllableState`: when a controlled parent rejects a change, the next functional update starts from the real value.
  - `useDebouncedCallback`: `flush()` runs a call that the callback itself scheduled.
  - `throttle` / `useThrottledCallback`: an overdue trailing call no longer delivers older arguments after newer ones, a call made by the trailing invocation is not lost, and setting the system clock back does not block calls.
  - `Overlay` with `openOn="hover"` closes when the pointer left before React rendered it.
  - `Overlay` keeps `id`, `role`, `aria-modal`, `aria-haspopup`, `aria-describedby` and `ref` set on the trigger and content elements. `<div role="listbox">` lost its role.
  - `Overlay` positions content once on open. It was measured before `position` was applied, which flipped the alignment and back.

## 2.9.2

No changes in this release.

## 2.9.1

No changes in this release.

## 2.9.0

### Patch Changes

- [#403](https://github.com/vitus-labs/ui-system/pull/403) [`a9ebec7`](https://github.com/vitus-labs/ui-system/commit/a9ebec75b5c3c07d58074f0f55aa7ab25f55201c) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Components and `css` created through `config` before `init()` (the default with ESM import hoisting) now expose `_sel`/`_styler` so they work as `${Comp}` selectors and can be extended, render without an extra component layer once resolved, and memoize the `css` thunk so a pre-init static template stays static.

- [#397](https://github.com/vitus-labs/ui-system/pull/397) [`6f76b9f`](https://github.com/vitus-labs/ui-system/commit/6f76b9f3aaaa6d225c984fd5fcfe277d5d98ba24) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Bump the `react-is` runtime dependency to `^19.3.1`.

## 2.8.0

### Patch Changes

- [#370](https://github.com/vitus-labs/ui-system/pull/370) [`08fa162`](https://github.com/vitus-labs/ui-system/commit/08fa162ff3f5abd303c14729b5c333ec56ab7f75) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Bump the `react-is` runtime dependency to `^19.3.0` to track React 19.3.

- [#372](https://github.com/vitus-labs/ui-system/pull/372) [`9606862`](https://github.com/vitus-labs/ui-system/commit/960686214dd5e5353dea900814e3af9c9505c4f6) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Correctness fixes: `isEqual` compares non-plain objects (Date/Map/Set/class instances) by reference instead of reporting distinct instances equal; rocketstyle `.theme()` keeps arrays and non-plain values intact and `.config({ inversed: false })` can now override `true`; rocketstories no longer re-prepends the prefix when chaining and `.config({ name })` takes effect.

- [#383](https://github.com/vitus-labs/ui-system/pull/383) [`85989d4`](https://github.com/vitus-labs/ui-system/commit/85989d425dc2904cee491306acbfc2aea1b125f2) Thanks [@vitbokisch](https://github.com/vitbokisch)! - - styler: without a `ThemeProvider`, interpolations still receive an empty `theme`, but `theme={}` is no longer forwarded to wrapped components.
  - styler: `on*` props are forwarded to DOM elements only when they are functions.
  - styler: a stray top-level `;` in global CSS is no longer inserted as a (throwing) rule.
  - core: `init()` only resets optional engine members (`keyframes`, `createGlobalStyle`, `useTheme`) when a full engine (`css` + `styled`) is supplied, so partial `init()` calls keep them.

- [#376](https://github.com/vitus-labs/ui-system/pull/376) [`1036122`](https://github.com/vitus-labs/ui-system/commit/1036122c6a0fd7c2574e9a59aa693ca456f27570) Thanks [@vitbokisch](https://github.com/vitbokisch)! - `render(0)` now renders `0` instead of nothing, and `init()` clears optional engine members (`keyframes`, `createGlobalStyle`, `useTheme`) that a newly supplied engine does not provide.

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

### Patch Changes

- [#285](https://github.com/vitus-labs/ui-system/pull/285) [`b9ae0ab`](https://github.com/vitus-labs/ui-system/commit/b9ae0abf8236cde48e8a4a6873e2353fa5c3d605) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Fix `Maximum call stack size exceeded` in `isEqual` when comparing objects that contain self-references or mutual references.

  Reproduced in the wild as a consumer-app crash:

  ```
  Uncaught RangeError: Maximum call stack size exceeded
      at isObjectEqual (index.js:156:23)
      at isEqual (index.js:170:9)
      at isObjectEqual …
  ```

  The recursion path is `isEqual → isObjectEqual → isEqual → …` with no termination. Root cause: `isEqual`'s docstring acknowledged it did not handle circular references, but `useStableValue` calls it on whatever props consumers pass — including props that may include React internals (fiber owners, refs), context-shaped objects with back-references, or any other graph that happens to cycle. Stack overflow.

  Fixed by threading a `WeakMap<object, object>` of "currently comparing" pairs through the recursion. When the same `(a, b)` pair is re-entered, the cycle returns `true` — the structural walk will still return `false` at any genuinely-differing leaf, so deep equality stays correct. Non-cyclic data is unaffected.

  Regression test coverage added:
  - Self-referential objects (`a.self = a`)
  - Mutually-referential object pairs (`a.other = b; b.other = a`)
  - Cyclic structures with a genuine difference (still returns false)
  - Self-referential arrays

## 2.7.0

### Patch Changes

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

### Minor Changes

- [#210](https://github.com/vitus-labs/ui-system/pull/210) [`04aaac3`](https://github.com/vitus-labs/ui-system/commit/04aaac3cdb95dab6a4040013e0937a6120a01e15) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Add augmentable `CSSEngineResult` interface — `css()`'s return type now follows whichever engine `init()`'d via TypeScript module declaration merging, replacing the previous engine-agnostic `any`. Connector packages declare their concrete result shape; consumer code automatically gets the right type without core depending on any specific engine package.

### Patch Changes

- [#208](https://github.com/vitus-labs/ui-system/pull/208) [`bb75613`](https://github.com/vitus-labs/ui-system/commit/bb75613ba75041ba405dbae1eb2f01ae66c7aa19) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Migrate internal `peerDependencies` to the `workspace:^` protocol. At publish time the protocol is rewritten to a real caret range (`^X.Y.Z`) — same end result for downstream consumers — but in-source declarations stay symbolic, so they don't need updating on every version bump. Deletes `scripts/sync-peer-deps.mjs` and the `version` lifecycle hooks that invoked it across 10 packages. Combined with the new `bumpVersionsWithWorkspaceProtocolOnly` and `onlyUpdatePeerDependentsWhenOutOfRange` Changesets options, minor bumps in any one package now correctly propagate as minor across the whole fixed group instead of cascading into a major bump.
