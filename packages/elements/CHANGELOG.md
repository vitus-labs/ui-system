# @vitus-labs/elements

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

### Patch Changes

- [#451](https://github.com/vitus-labs/ui-system/pull/451) [`6a9c1ce`](https://github.com/vitus-labs/ui-system/commit/6a9c1cea707b03ce74e1837f09f2bafc47aef1e4) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Fix the focus trap in Safari (`useFocusTrap` and modal `Overlay`). Safari skips buttons and links on Tab by default, so every second Tab left the dialog. Now Tab and Shift+Tab reach every element, and a radio group counts as one stop, as in other browsers.

## 2.9.3

### Patch Changes

- [#447](https://github.com/vitus-labs/ui-system/pull/447) [`fe336a9`](https://github.com/vitus-labs/ui-system/commit/fe336a95bb71d8d0bf248b9b0e172322bd471b58) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Faster rendering: the responsive cache key is encoded directly instead of through `JSON.stringify` with a callback per property, the theme is no longer copied on every element render, and `Element` skips two redundant prop copies.

- [#446](https://github.com/vitus-labs/ui-system/pull/446) [`b1c11cd`](https://github.com/vitus-labs/ui-system/commit/b1c11cd7a3e5965e12d0a5534368e82ab198f35e) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Remove the `react-is` dependency: no published package has a third-party runtime dependency anymore. `render()` now also accepts `<Activity>`, which `react-is` does not recognize. Core exports the `PlatformConfig` type, so `export const { css, styled } = config` works with declaration output under TypeScript 7.1.

- [#447](https://github.com/vitus-labs/ui-system/pull/447) [`fe336a9`](https://github.com/vitus-labs/ui-system/commit/fe336a95bb71d8d0bf248b9b0e172322bd471b58) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Run the cleanup function that a React 19 ref callback may return. `Element` and every `attrs` / `rocketstyle` component dropped it, so observers set up in a ref were never disconnected.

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

### Patch Changes

- [#428](https://github.com/vitus-labs/ui-system/pull/428) [`a6b2d5e`](https://github.com/vitus-labs/ui-system/commit/a6b2d5e0d27ab889a9643e0396240b8eea13d5d4) Thanks [@vitbokisch](https://github.com/vitbokisch)! - `Element`'s `alignX` / `alignY` (and the `content*` / `beforeContent*` / `afterContent*` variants) now accept `'spaceEvenly'` in their types. It already rendered `space-evenly` at runtime since 2.9.1, but TypeScript rejected it.

## 2.9.1

No changes in this release.

## 2.9.0

### Patch Changes

- [#397](https://github.com/vitus-labs/ui-system/pull/397) [`6f76b9f`](https://github.com/vitus-labs/ui-system/commit/6f76b9f3aaaa6d225c984fd5fcfe277d5d98ba24) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Bump the `react-is` runtime dependency to `^19.3.1`.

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

- [#370](https://github.com/vitus-labs/ui-system/pull/370) [`08fa162`](https://github.com/vitus-labs/ui-system/commit/08fa162ff3f5abd303c14729b5c333ec56ab7f75) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Bump the `react-is` runtime dependency to `^19.3.0` to track React 19.3.

- [#384](https://github.com/vitus-labs/ui-system/pull/384) [`d78cef3`](https://github.com/vitus-labs/ui-system/commit/d78cef3f6a9068eea213b88cef234832b05a9a1a) Thanks [@vitbokisch](https://github.com/vitbokisch)! - - kinetic: removing a `Stagger` sibling no longer restarts the remaining items' in-flight enter/leave (the recomputed delay is read via a ref and applied only when a phase starts).
  - kinetic-presets: README documents the corrected `reverse()` semantics (visible end state preserved; motion direction reversed).
  - elements: a hover overlay no longer closes when its trigger blurs while the pointer is still over it.
  - elements: `Iterator` fallback keys for unkeyed children are `.${index}`, so they can't collide with a user key like `"1"`.

- [#385](https://github.com/vitus-labs/ui-system/pull/385) [`4ac9254`](https://github.com/vitus-labs/ui-system/commit/4ac9254ded0f5b48fecccbda228d5a5d6b1071d7) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Overlay: a dropdown/popover dismissed by clicking outside no longer moves focus back to its trigger. Previously this happened in Safari (which doesn't focus clicked buttons), e.g. when opening a different overlay.

- [#375](https://github.com/vitus-labs/ui-system/pull/375) [`1c6919f`](https://github.com/vitus-labs/ui-system/commit/1c6919f7685245f8646c5b5866d7f3f9168e825a) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Overlay/Iterator/Element correctness fixes: `onClose` fires once per close and nested overlays no longer close their parents; only the topmost overlay closes on Escape; focus returns to the trigger for dropdowns/popovers; hover overlays react to focus/blur; tooltip/popover ARIA roles; modal focus trap keeps Tab inside when nothing is focusable; parent container overflow is restored; Portal cleanup is safe and mounts before paint; Iterator preserves user keys and supports single-child fragments; `equalBeforeAfter` can shrink; Element re-attaches swapped refs; Overlay no longer injects component props into DOM element children; Text memoizes its `$text` prop.

- [#386](https://github.com/vitus-labs/ui-system/pull/386) [`ddcbc69`](https://github.com/vitus-labs/ui-system/commit/ddcbc69f9c73cbbefb50e7f4b574312cd170a8eb) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Rebuild on `@vitus-labs/tools-*` 2.8.0.

  Build toolchain update only — the emitted JS and `.d.ts` are byte-identical
  to the 2.7.1 build for all 15 packages. No source or public API changes.

## 2.7.4

### Patch Changes

- [#348](https://github.com/vitus-labs/ui-system/pull/348) [`5129bb8`](https://github.com/vitus-labs/ui-system/commit/5129bb8d88d7404b52d1b55c9cee7e492aa10649) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Rebuild on `@vitus-labs/tools-*` 2.7.1.

  Patch bump of the build toolchain — rolldown and rolldown-plugin-dts are
  unchanged from 2.7.0, so the emitted bundles are equivalent and every
  size budget still passes. No source or public API changes.

- [#350](https://github.com/vitus-labs/ui-system/pull/350) [`c0d9ddf`](https://github.com/vitus-labs/ui-system/commit/c0d9ddfb7b7125241176bbd7bd235feefa2f1d58) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Drop a redundant `useMemo` in Element's axis resolution.

  The memo returned `{ wrapperDirection, wrapperAlignX, wrapperAlignY }`, which
  is destructured immediately into three primitives passed straight to Wrapper —
  nothing downstream depends on the object's identity. Memoizing therefore cost a
  7-element dependency array plus 7 comparisons per render to avoid three
  branches. The logic moves to a pure `resolveWrapperAxes()` in `utils.ts`.

  Behaviour is identical (`if (x) v = x` is `x || v` for these inputs). This is a
  simplification, not a measured speed-up: see the PR for why the local harness
  cannot resolve a change this size.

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

### Minor Changes

- [#274](https://github.com/vitus-labs/ui-system/pull/274) [`b4bba44`](https://github.com/vitus-labs/ui-system/commit/b4bba443b1cfb24dc350f99bba4fd2b2ca1818cd) Thanks [@vitbokisch](https://github.com/vitbokisch)! - - `elements`: `Overlay` (modal) auto-traps focus and locks page scroll while open. Focus selector widened to include `contenteditable`, `video[controls]`, `audio[controls]`, `summary`. Hooks inlined — no `@vitus-labs/hooks` peer.
  - `hooks`: add `useLocalStorage`, `useEventListener`, `useCopyToClipboard`, `useResizeObserver`.
  - `unistyle`: add `between(breakpoints, minKey, maxKey)` for closed-range media queries; dev warning for unknown theme keys; CI-enforced `ITheme` ↔ `propertyMap` parity test.
  - `styler`: hash-collision dev warning in `sheet`.
  - `kinetic`: fix `Stagger.native` dropping per-child `delay`; `Transition.native` honors `useReducedMotion`.
  - `connector-emotion` + `connector-styled-components`: per-connector smoke tests; broken `useCSS` shims removed (now styler-only).

### Patch Changes

- [#278](https://github.com/vitus-labs/ui-system/pull/278) [`34e4994`](https://github.com/vitus-labs/ui-system/commit/34e499472d94c9b081be5af54a496d200b1fc6e4) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Performance and correctness pass on `@vitus-labs/elements`:
  - `Element` and `Wrapper` are now wrapped in `memo()` — parent re-renders no longer re-execute the full body when props are referentially stable. VL statics (`displayName`/`pkgName`/`VITUS_LABS__COMPONENT`) attach to the memoized wrapper so rocketstyle/attrs detection still works.
  - `Element` `WRAPPER_PROPS` literal removed — keys inlined into the JSX so the build-then-spread copy pass disappears. `Wrapper` `COMMON_PROPS` literal removed the same way.
  - `Wrapper`'s three separate `useMemo` calls (`normalElement`/`parentFixElement`/`childFixElement`) collapsed into one — each render previously paid the dep-array compare cost for all three even though only one shape is used.
  - `Element` `mergedRef` is now ref-stable. The previous `useCallback` listed `externalRef` in its deps, so an inline parent ref-callback caused React to detach/attach the DOM ref every render.
  - `useOverlay`: `onOpen`/`onClose` ref-captured. The previous dep array re-ran the lifecycle effect on every parent render and fired spurious `onClose`/`setUnblocked` cleanup callbacks while the overlay was still open.
  - `useOverlay`: `isNodeOrChild` curry replaced with two stable predicates allocated once. The old shape allocated two fresh closures per click event.
  - `useOverlay`: click listener uses `document` instead of `window` (one fewer propagation hop, matches `useFocusTrap`'s convention).
  - `useFocusTrap`: `for…of` over `NodeList` swapped for an index loop (no iterator-protocol allocation). MutationObserver refreshes coalesced via `requestAnimationFrame` so a burst of child mounts doesn't re-run `querySelectorAll` per mutation.
  - `Element/equalize`: skip the style write when both sides are already equal AND non-zero. Breaks a potential `ResizeObserver` loop in real browsers without affecting jsdom (where sizes always read 0).
  - `Overlay/component`: dropped two `useMemo` calls over primitive results (`passHandlers`, `ariaHasPopup`) where memo bookkeeping exceeded the recomputation cost. Replaced `...(cond ? { … } : {})` ternaries with conditional property assignment — no per-render `{}` allocation.
  - `Util/component`: dropped `useMemo` over a one-shot string `join(' ')`.
  - `positionMath`: hoisted `['dropdown', 'tooltip', 'popover'].includes(type)` into a module-level `Set` lookup. The array literal allocated per `computePosition` call (throttled scroll/resize hot path).
  - `Content/styled`: deduped identical `equalColsCSS` and `typeContentCSS` literals into one `FLEX_1` constant.

  Dead code removed:
  - `types.ts`: drop `SimpleHoc`, `CssCallback`, `isEmpty`, `Ref`, `ExtractProps`, `VLForwardedComponent` — zero monorepo consumers; `SimpleHoc`/`ExtractProps` were also drift hazards (different shapes in attrs/rocketstyle).
  - `Element/constants.ts`: drop `RESERVED_PROPS` (unused; `Iterator` has its own); drop `keygen` from `EMPTY_ELEMENTS` (removed from HTML5 spec in 2017).
  - `helpers/Wrapper/types.ts`: drop `Reference = unknown` (unused).

- [#276](https://github.com/vitus-labs/ui-system/pull/276) [`d25e339`](https://github.com/vitus-labs/ui-system/commit/d25e3393a7af48c2367986a6e77f70b2812235c0) Thanks [@vitbokisch](https://github.com/vitbokisch)! - - `elements/Overlay`: strip `body.overflow` management from `useScrollReposition`. `useScrollLock` is now the sole owner, gated on `isContentLoaded`. Fixes a silent permanent scroll-lock on async-mount modals.
  - `elements/Overlay/useOverlay`: remove `prevFocusRef` (set, never read) and its dead effect.
  - `kinetic`: `Transition.tsx` honors the `delay` prop (was advertised, ignored on web).
  - `hooks`: drop `useFocus` and `useHover` from the native re-exports — they return DOM-only handler names that no RN component fires.
  - `coolgrid`: delete `Container/utils.ts:getContainerWidth` — exported but only consumed by its own tests.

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

### Patch Changes

- [#244](https://github.com/vitus-labs/ui-system/pull/244) [`804dd0e`](https://github.com/vitus-labs/ui-system/commit/804dd0e2bd9709c61766abeb3b9f4519a0d949f1) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Three small structural cleanups in `elements`. No public API or behavioural changes.

  **Changes**
  1. **Iterator: fuse `filterValidItems` + `detectKind` into one scan** (`helpers/Iterator/component.tsx`). The previous code allocated an intermediate filtered array, then iterated it again to detect whether the surviving items were uniformly simple (string/number) or complex (objects). The new `filterAndDetectKind` builds the filtered array and detects kind in a single pass, then early-exits on mixed shape. Saves one full array allocation + traversal per data-driven Iterator render. The 48 existing Iterator tests cover the behaviour; all still pass.

  2. **Text: drop the per-render `renderContent` closure** (`Text/component.tsx`). The component was creating a wrapper function inside its render body and immediately calling it. Inlined the JSX directly — same output shape, one fewer function allocation per render.

  3. **Overlay: hoist the `closeOn` click-kinds array** (`Overlay/useOverlay.tsx`). The click-listener `useEffect` was allocating a fresh `['click', 'clickOnTrigger', 'clickOutsideContent']` array on every re-run for an `Array.includes` check. Replaced with a module-scoped `ReadonlySet` checked via `Set.has`. Same semantics, one fewer allocation per effect re-run.

  **Verification**
  - 271 elements tests pass (no new tests added — the existing suite covers all three changes)
  - 2694 monorepo tests pass
  - `bun run lint`, `bun run typecheck`, `bun run pkgs:build` all green

  **Honest framing**

  These are structural/allocation cleanups, not headline perf bumps. The package has no microbench in-tree, so I am not claiming a measurable delta — the wins are theoretical (fewer allocations per Iterator render, per Overlay effect re-run, per Text render). They compound at scale (long lists, frequent overlay state changes, large text-heavy trees) but are below the noise floor of any single-component scenario.

## 2.6.1

## 2.6.0

### Minor Changes

- [#229](https://github.com/vitus-labs/ui-system/pull/229) [`e2117c6`](https://github.com/vitus-labs/ui-system/commit/e2117c6fece6e0c70e1095c9b2c0897c0070343f) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Add a `LooseProps` fallback overload to `IteratorComponent` and `ListComponent`.

  **What changed**

  Iterator and List previously declared three call signatures (Simple, Object, Children). After 2.5.0 fixed the iterator-prop types for forwarding, one residual remained: `(typeof Wrapper)['$$types']['data']` — derived via rocketstyle's 4-overload-aware `ExtractProps` — is a wide union of every overload's `data`. Passing it back into `<List data={…}>` had no overload to bind to:
  - Simple wants `SimpleValue[]` — union too wide.
  - Object wants `ObjectValue[]` — union too wide.
  - Children doesn't take `data` and requires `children` — fails.

  A fourth `(props: LooseProps & extras) => ReactNode` overload gives the wide union a binding home. The narrow overloads still drive per-mode T-inference for direct callers; the loose fallback only matches when nothing narrower does.

  **Result**

  ```ts
  type Props = { list?: (typeof MyList)["$$types"]["data"] };
  const Component = ({ list }: Props) => <List data={list} component={Item} />;
  //                                            ^^^^^^^^^^
  // Pre-fix: no overload matches the wide union.
  // Post-fix: binds to LooseProps overload, compiles cleanly.
  ```

  **Trade-off**

  Heterogeneous arrays like `(string | User)[]` now compile (was rejected). Runtime handles per-item dispatch — the type-side fallback exists so forwarding round-trips work. If you want to reject mixed arrays, narrow your `data` type before passing it.

  **Why Option B (overload addition) over Option A (`children?` on ChildrenProps)**

  Option A would have made `<List />` (no data, no component, no children) type-allowed — that's a meaningful loss of "you must do something" enforcement. The added overload preserves Children's `children: ReactNode` requirement and only widens for legitimately-wide inputs.

## 2.5.0

### Minor Changes

- [#227](https://github.com/vitus-labs/ui-system/pull/227) [`4114383`](https://github.com/vitus-labs/ui-system/commit/4114383abde75ce242fe38e2f08a67f17e567733) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Relax `Iterator` / `List` iterator-prop types to support prop-forwarding patterns.

  **What changed**

  The per-mode discriminators on `SimpleProps` / `ObjectProps` / `ChildrenProps` previously used `?: never` markers to mutually exclude props across branches (PR [#199](https://github.com/vitus-labs/ui-system/issues/199)). Those markers broke any pattern that derives a `Props` type from a wrapper and forwards back to JSX:

  ```ts
  type Props = Partial<(typeof MyList)["$$types"]>;
  const Component: FC<Props> = (props) => <MyList {...props} data={contacts} />;
  //                                              ^^^^^^^^^^
  // TS errors: spread's `valueName: string | undefined` doesn't fit
  // ObjectProps's `valueName?: never` slot, because `Partial<union>`
  // merges branches' values and the `string` from SimpleProps leaks
  // through into the spread.
  ```

  The `?: never` markers are dropped. `valueName`, `children`, `data`, `component`, `itemKey`, `itemProps`, `wrapProps` now share compatible signatures across all three branches:
  - `valueName?: string` on every branch (was: `?: never` on Object/Children).
  - `children?: ReactNode` on Simple/Object (was: `?: never`).
  - `data?: Array<…>`, `component?: ElementType` on Children (was: `?: never`).
  - `itemKey` / `itemProps` / `wrapProps` unify on a loose `LooseItem = SimpleValue | ObjectValue | Record<string, SimpleValue>` callback param. Object branch keeps `keyof T` narrowing on `itemKey` for direct callers.

  **Trade-off (what's lost)**

  Direct call-site discrimination:
  - `<List data={users} valueName="x" />` no longer errors (was: rejected because `valueName` is meaningless on object iteration). Runtime still ignores valueName for object arrays; the call is type-safe but semantically a no-op.
  - `<List data={users}>{kids}</List>` no longer errors (was: rejected because data + children mode-mix). Runtime still picks data-iteration.
  - Per-`T` narrowing inside `itemProps` / `wrapProps` callbacks goes away (item is `LooseItem`, not `User`). Direct callers add an explicit annotation if they need concrete-T access: `itemProps={(item: User) => …}`.

  What's kept:
  - Discrimination via `data`'s element type (Simple vs Object) still applies — overload resolution picks the right branch.
  - ChildrenProps's `children: ReactNode` (required) still differentiates the children mode at call sites that provide it.
  - `keyof T` narrowing on `itemKey` for the Object branch (direct callers benefit from key-completion against concrete T).

  **Why**

  The forwarding pattern is broadly used (every parent component that exposes a wrapped iterator's surface). The discrimination caught a small class of no-op mistakes (`valueName` on object arrays). The cost / benefit favors forwarding.

## 2.4.0

## 2.3.0

## 2.2.1

### Patch Changes

- [#217](https://github.com/vitus-labs/ui-system/pull/217) [`29aaed2`](https://github.com/vitus-labs/ui-system/commit/29aaed20c73c6cd466e0ac2ffb1512d4c519883a) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Fix publishing of internal `peerDependencies` — 2.2.0 shipped with the literal string `"workspace:^"` in published `peerDependencies`, which Bun (correctly) refuses to install. `npm publish` rewrites the workspace protocol in `dependencies` but **not** in `peerDependencies`, and `changeset publish` invokes `npm publish` under the hood. We now rewrite `workspace:^` (and `workspace:~`, `workspace:*`) to concrete caret ranges in a pre-publish step. The published artifact for `@vitus-labs/core` peer dep, for example, is now `"^2.2.1"` instead of `"workspace:^"`. Source declarations stay symbolic (`workspace:^`) so day-to-day workspace resolution is unchanged.

## 2.2.0

### Minor Changes

- [#210](https://github.com/vitus-labs/ui-system/pull/210) [`04aaac3`](https://github.com/vitus-labs/ui-system/commit/04aaac3cdb95dab6a4040013e0937a6120a01e15) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Generic `Props<T>` on `Iterator` and `List` with discriminated branches — `T` is inferred at the JSX call site from the `data` array. Primitive arrays get `SimpleProps<T>` (`valueName` required), object arrays get `ObjectProps<T>` (`valueName` forbidden, `itemKey` typed against `keyof T`), no-data calls get `ChildrenProps`, and unparameterized callers fall back to the previous loose shape (`LooseProps`) for back-compat. Existing code keeps type-checking; new code gains stricter inference automatically.

### Patch Changes

- [#208](https://github.com/vitus-labs/ui-system/pull/208) [`bb75613`](https://github.com/vitus-labs/ui-system/commit/bb75613ba75041ba405dbae1eb2f01ae66c7aa19) Thanks [@vitbokisch](https://github.com/vitbokisch)! - Migrate internal `peerDependencies` to the `workspace:^` protocol. At publish time the protocol is rewritten to a real caret range (`^X.Y.Z`) — same end result for downstream consumers — but in-source declarations stay symbolic, so they don't need updating on every version bump. Deletes `scripts/sync-peer-deps.mjs` and the `version` lifecycle hooks that invoked it across 10 packages. Combined with the new `bumpVersionsWithWorkspaceProtocolOnly` and `onlyUpdatePeerDependentsWhenOutOfRange` Changesets options, minor bumps in any one package now correctly propagate as minor across the whole fixed group instead of cascading into a major bump.
