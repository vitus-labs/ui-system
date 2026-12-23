'use client'

/**
 * styled() component factory. Creates React components that inject CSS
 * class names from tagged template literals.
 *
 * Supports:
 * - styled('div')`...` and styled(Component)`...`
 * - styled.div`...` (via Proxy)
 * - `as` prop for polymorphic rendering
 * - React 19 `ref` as regular prop (no forwardRef wrapper)
 * - $-prefixed transient props (not forwarded to DOM)
 * - Custom shouldForwardProp for per-component prop filtering
 * - Static path optimization (templates with no dynamic interpolations)
 * - Hybrid injection: useInsertionEffect on client (1 shared sheet),
 *   React 19 `<style precedence>` on SSR (FOUC-free, zero config)
 *
 * CSS nesting (`&` selectors) works natively — the resolver passes CSS
 * through without transformation, so `&:hover`, `&::before`, etc. work
 * as-is in browsers supporting CSS Nesting (all modern browsers).
 */
import {
  type ComponentType,
  type JSX,
  type ReactElement,
  useInsertionEffect,
  useRef,
} from 'react'
// React 19's `createElement` always copies props via for-in. `jsx`/`jsxs`
// from the JSX runtime skip the copy when no `key` is set on config —
// `buildProps` never writes `key`, so every styled render benefits.
// Saves ~30-80 ns per call relative to createElement.
import { Fragment, jsx, jsxs } from 'react/jsx-runtime'
import { buildProps, isDomProp } from './forward'
import {
  CSSResult,
  type Interpolation,
  normalizeCSS,
  resolve,
  withSelectors,
} from './resolve'
import { isDynamic } from './shared'
import { onSheetClear, sheet } from './sheet'
import { useTheme } from './ThemeProvider'

// SSR vs client detection — computed once at module load time.
// In Node.js (SSR): true. In browser/jsdom: false.
const IS_SERVER = typeof document === 'undefined'

type Tag = string | ComponentType<any>

// `useId` counts positions in the tree, so server and client must return the
// same shape: the element plus its <style> (server) or an empty slot (client).
// The element comes first: with an empty slot before it, React would build a
// Map of the children on every update.
const withStyle = (el: ReactElement, style: ReactElement | null) =>
  jsxs(Fragment, { children: [el, style] })

// What the interpolations of a dynamic template returned and what came of it.
interface Entry {
  results: Interpolation[]
  // Nothing in `results` still depends on props (unknown until needed)
  fixed: boolean | undefined
  className: string
  // Server: the <style> element
  el: ReactElement | null
  // Browser: adds the rule to the sheet
  insert: () => void
  deps: [string]
}

// Enough for the variants of a component; a longer search costs more than it
// saves (measured with 16).
const RECENT_SIZE = 8

const noInsert = () => undefined

// The same results give the same CSS, unless a function is left inside them:
// that one still has to see the props.
const isReusable = (entry: Entry, results: Interpolation[]): boolean => {
  const old = entry.results
  for (let i = 0; i < results.length; i++) {
    if (old[i] !== results[i]) return false
  }
  return (entry.fixed ??= results.every(isFixed))
}

const isFixed = (v: Interpolation): boolean =>
  typeof v !== 'object' || v === null || v instanceof CSSResult
    ? !isDynamic(v)
    : Array.isArray(v) && v.every(isFixed)

type GetEntry = (props: Record<string, any>, previous: Entry | null) => Entry

// Chosen once, at module load: the server renders each instance one time and
// has no sheet to insert into.
const useEntry = IS_SERVER
  ? (getEntry: GetEntry, props: Record<string, any>) => getEntry(props, null)
  : (getEntry: GetEntry, props: Record<string, any>) => {
      const ref = useRef<Entry | null>(null)
      const entry = getEntry(props, ref.current)
      ref.current = entry
      // Before paint, once per css text
      // biome-ignore lint/correctness/useExhaustiveDependencies: `deps` is `[cssText]`, kept on the entry to save an array per render
      useInsertionEffect(entry.insert, entry.deps)
      return entry
    }

export interface StyledOptions {
  /** Custom prop filter. Return true to forward the prop to the DOM element. */
  shouldForwardProp?: (prop: string) => boolean
  /**
   * Double the class selector (`.vl-abc.vl-abc`) to raise specificity
   * from (0,1,0) to (0,2,0). Ensures this component's styles override
   * inner library components regardless of CSS source order.
   */
  boost?: boolean
}

const getDisplayName = (tag: Tag): string =>
  typeof tag === 'string'
    ? tag
    : (tag as ComponentType).displayName ||
      (tag as ComponentType).name ||
      'Component'

// Component cache: same template literal + tag + no options → same component.
// WeakMap on `strings` (TemplateStringsArray is object-identity per source location).
//
// Value shape is union: `[tag, component]` tuple for the single-tag case
// (the ~95% common case — `styled.div\`...\`` is paired with exactly one tag),
// promoted to `Map<Tag, Component>` only when a SECOND tag arrives for the
// same strings. Skips the per-template Map allocation in csr-many-style
// workloads that mint distinct templates per tick.
type StaticEntry =
  readonly [Tag, ComponentType<any>] | Map<Tag, ComponentType<any>>
let staticComponentCache = new WeakMap<TemplateStringsArray, StaticEntry>()

// Single-entry hot cache — just 3 reference comparisons, no Map/WeakMap overhead.
// Covers the most common pattern: same styled component created repeatedly.
// Wrapped in an object so `sheet.clearAll()` can reset every field together
// (HMR scenario: stale references to old components must be purged).
const hotCache: {
  strings: TemplateStringsArray | null
  tag: Tag | null
  component: ComponentType<any> | null
} = { strings: null, tag: null, component: null }

// Subscribe to `sheet.clearAll()` so HMR reloads don't leak stale components.
onSheetClear(() => {
  staticComponentCache = new WeakMap()
  hotCache.strings = null
  hotCache.tag = null
  hotCache.component = null
})

/**
 * Creation metadata on every styled component (`_styler`), used to fold
 * `styled(StyledComp)` into a single component (styled-components v6
 * semantics): `cls` = static classes elements must carry so `${Base}`
 * selectors match extensions, `el` = server <style> element(s) for them.
 */
interface StylerMeta {
  // Owner. Wrappers that hoist statics (attrs, rocketstyle) copy `_styler`
  // too; `C !== wrapper` keeps `styled(Wrapper)` a wrapper.
  C: ComponentType<any>
  tag: Tag
  strings: TemplateStringsArray
  values: Interpolation[]
  options: StyledOptions | undefined
  cls: string
  el: ReactElement | null
}

// Compose options of a folded `styled(Base, b)` over Base's `a`. Nested
// semantics: b's filter decides what reaches Base, then Base's filter (or,
// for a DOM tag, the default HTML filter) decides what reaches the target.
const mergeOptions = (
  tag: Tag,
  a: StyledOptions | undefined,
  b: StyledOptions | undefined,
): StyledOptions | undefined => {
  if (!a && !b) return undefined
  const fa = a?.shouldForwardProp
  const fb = b?.shouldForwardProp
  return {
    boost: !!(a?.boost || b?.boost),
    shouldForwardProp:
      fa && fb
        ? (p) => fb(p) && fa(p)
        : fb && typeof tag === 'string'
          ? (p) => fb(p) && isDomProp(p)
          : fa || fb,
  }
}

// Cold path (creation time): `styled(StyledComp)` builds ONE component from
// the base's tag with the base's template followed by the extension's, so
// the extension's declarations deterministically win (same rule, later
// source position) and $-props reach the base's interpolations.
const fold = (
  base: ComponentType<any> & { _styler: StylerMeta },
  strings: TemplateStringsArray,
  values: Interpolation[],
  options?: StyledOptions,
) => {
  const m = base._styler
  const bs = m.strings
  // `\n;` separates a base that ends without `;` (normalizeCSS drops a
  // redundant one) — after the newline, so a trailing `// comment` can't
  // swallow it.
  const joined = bs
    .slice(0, -1)
    .concat(`${bs[bs.length - 1]}\n;${strings[0]}`, strings.slice(1))
  const C = createStyledComponent(
    m.tag,
    joined as unknown as TemplateStringsArray,
    m.values.concat(values),
    mergeOptions(m.tag, m.options, options),
    m,
  )
  C.displayName = `styled(${getDisplayName(base)})`
  return C
}

const createStyledComponent = (
  tag: Tag,
  strings: TemplateStringsArray,
  values: Interpolation[],
  options?: StyledOptions,
  inherit?: StylerMeta,
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: hot-path styled factory — static/dynamic split + hot cache + SSR/client branches inlined for perf
): ComponentType<any> => {
  if (typeof tag !== 'string') {
    // Transparent wrappers (core's pre-init lazy component) expose the
    // real component; extend that directly.
    tag = (tag as any)._real || tag
    if ((tag as any)._styler?.C === tag)
      return fold(tag as any, strings, values, options)
  }
  // `${Component}` selectors → class strings (must precede isDynamic checks)
  if (values.length > 0) withSelectors(values)
  // Static classes / server <style> elements inherited from a folded base.
  const xs = inherit ? inherit.cls : ''
  const xel = inherit ? inherit.el : null
  // Ultra-fast hot cache: 3 reference comparisons → return immediately
  if (values.length === 0 && !options) {
    if (strings === hotCache.strings && tag === hotCache.tag)
      // biome-ignore lint/style/noNonNullAssertion: invariant — when hotCache.strings/tag match, hotCache.component was assigned in the prior call
      return hotCache.component!

    // WeakMap fallback for alternating patterns. Single-tag entries are
    // stored as `[tag, component]` tuples (skips Map allocation); multi-tag
    // entries are stored as Map<Tag, Component>.
    const entry = staticComponentCache.get(strings)
    if (entry !== undefined) {
      let cached: ComponentType<any> | undefined
      if (entry instanceof Map) {
        cached = entry.get(tag)
      } else if (entry[0] === tag) {
        cached = entry[1]
      }
      if (cached) {
        hotCache.strings = strings
        hotCache.tag = tag
        hotCache.component = cached
        return cached
      }
    }
  }

  // Fast check: no values means no dynamic interpolations — avoids .some() scan
  const hasDynamicValues = values.length > 0 && values.some(isDynamic)
  const customFilter = options ? options.shouldForwardProp : undefined
  const boost = options ? (options.boost ?? false) : false

  // STATIC FAST PATH: no function interpolations → compute class once at creation time
  if (!hasDynamicValues) {
    // Inline resolve for the common no-values case (avoids function call overhead)
    // biome-ignore lint/style/noNonNullAssertion: tagged template guarantee — strings.length >= 1 (length === values.length + 1, and values.length === 0 here)
    const raw = values.length === 0 ? strings[0]! : resolve(strings, values, {})
    const cssText = normalizeCSS(raw)
    const hasCss = cssText.length > 0

    let staticClassName: string
    let cachedStyleEl: ReactElement | null = xel

    if (!hasCss) {
      staticClassName = ''
    } else if (IS_SERVER) {
      // SSR: emit a single <style precedence> element. We deliberately do NOT
      // call `sheet.insert()` here — that would push duplicate rules into the
      // ssrBuffer and, after the client hydrates from <style data-precedence>
      // tags, the same rule would also get re-inserted via insertRule() on
      // first render (cache miss → DOM duplication). React 19 collects and
      // dedupes <style precedence> emissions automatically.
      const prepared = sheet.prepare(cssText, boost)
      staticClassName = prepared.className
      const own = jsx('style', {
        href: staticClassName,
        precedence: 'medium',
        children: prepared.rules,
      })
      // Folded: the base's <style> first, so it never lands after ours.
      cachedStyleEl = xel ? jsxs(Fragment, { children: [xel, own] }) : own
    } else {
      // Client: insert() returns className and handles caching — skip prepare() entirely
      staticClassName = sheet.insert(cssText, boost)
    }

    // Own class + classes inherited from a folded base.
    const cls = xs
      ? staticClassName
        ? `${staticClassName} ${xs}`
        : xs
      : staticClassName

    // Tag is known at creation time — hoist the typeof check out of render.
    const tagIsDOM = typeof tag === 'string'

    // Pre-built ReactElement returned when the consumer passes no props
    // (the most common case: `<MyStyled />`). Saves the destructure +
    // buildProps + createElement chain per render. ReactElement values
    // are immutable so sharing across renders is safe — React treats it
    // as a fresh element by identity for reconciliation.
    const baselineMainEl = jsx(tag as any, {
      className: cls || undefined,
    })
    // No class = no css, own or inherited: never a <style>, on either side.
    const baselineFragmentEl = cls
      ? withStyle(baselineMainEl, cachedStyleEl)
      : baselineMainEl

    const StaticStyled = ({ ref, ...rawProps }: Record<string, any>) => {
      // Hot path: no props beyond ref → return the pre-cached element.
      // `for…in` over an empty object has zero iterations; the `break`
      // ensures we exit on the first key seen.
      let hasExtraProps = false
      for (const _k in rawProps) {
        hasExtraProps = true
        break
      }
      if (!hasExtraProps && ref == null) return baselineFragmentEl

      const finalTag = rawProps.as || tag
      const isDOM = finalTag === tag ? tagIsDOM : typeof finalTag === 'string'
      const finalProps = buildProps(rawProps, cls, ref, isDOM, customFilter)

      const mainEl = jsx(finalTag as any, finalProps)

      return cls ? withStyle(mainEl, cachedStyleEl) : mainEl
    }

    StaticStyled.displayName = `styled(${getDisplayName(tag)})`
    // Component-selector support: `${StaticStyled}` → `.vl-xxxx`.
    ;(StaticStyled as any)._sel = staticClassName ? `.${staticClassName}` : ''
    ;(StaticStyled as any)._styler = {
      C: StaticStyled,
      tag,
      strings,
      values,
      options,
      cls,
      el: cachedStyleEl,
    } satisfies StylerMeta

    // Store in component cache + hot cache for future reuse. Single-tag
    // stays as a tuple; second tag for the same strings promotes to a Map.
    if (!options && values.length === 0) {
      const existing = staticComponentCache.get(strings)
      if (existing === undefined) {
        staticComponentCache.set(strings, [tag, StaticStyled] as const)
      } else if (existing instanceof Map) {
        existing.set(tag, StaticStyled)
      } else {
        const map = new Map<Tag, ComponentType<any>>()
        map.set(existing[0], existing[1])
        map.set(tag, StaticStyled)
        staticComponentCache.set(strings, map)
      }
      hotCache.strings = strings
      hotCache.tag = tag
      hotCache.component = StaticStyled
    }

    return StaticStyled
  }

  // Hoist tagIsDOM out of the render — mirrors the static path. The check is
  // stable per-component, so paying typeof per render was waste.
  const tagIsDOM = typeof tag === 'string'
  // Inherited static classes, appended on className computation (miss path).
  const xsp = xs ? ` ${xs}` : ''

  // DYNAMIC PATH — interpolations run on every render, the rest only when
  // they return something new.
  // What other instances made: new ones skip the CSS work, on the server too.
  let recent: Entry[] | undefined
  let position = 0

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: hot path of every dynamic render — the search for a reusable entry is inlined
  const getEntry = (props: Record<string, any>, previous: Entry | null) => {
    const results: Interpolation[] = []
    for (const v of values)
      results.push(typeof v === 'function' ? v(props as any) : v)

    if (previous && isReusable(previous, results)) return previous
    if (recent) {
      for (const item of recent) if (isReusable(item, results)) return item
    }

    const entry = createEntry(resolve(strings, results, props))
    entry.results = results
    recent ??= []
    recent[position] = entry
    position = (position + 1) % RECENT_SIZE
    return entry
  }

  const createEntry = (raw: string): Entry => {
    const cssText = normalizeCSS(raw)
    const entry: Entry = {
      results: [],
      fixed: undefined,
      className: xs,
      el: xel,
      insert: noInsert,
      deps: [cssText],
    }
    if (cssText.length === 0) return entry

    if (IS_SERVER) {
      // SSR: emit a <style precedence> element. We deliberately do NOT call
      // sheet.insert() — that would push to ssrBuffer and, after hydration,
      // the same rule would re-insert via insertRule on first client render
      // (duplication). React 19 collects and dedupes <style precedence>
      // emissions automatically.
      const prepared = sheet.prepare(cssText, boost)
      const own = jsx('style', {
        href: prepared.className,
        precedence: 'medium',
        children: prepared.rules,
      })
      entry.className = prepared.className + xsp
      // Folded: the base's <style> first, as in the static path.
      entry.el = xel ? jsxs(Fragment, { children: [xel, own] }) : own
    } else {
      entry.className = sheet.getClassName(cssText, boost) + xsp
      entry.insert = () => {
        sheet.insert(cssText, boost)
      }
    }
    return entry
  }

  const DynamicStyled: ComponentType<any> = ({
    ref,
    ...rawProps
  }: Record<string, any>) => {
    const theme = useTheme()
    // Interpolations always see a theme; the injected context theme is
    // not forwarded to the target (matches the static path).
    const injected = rawProps.theme === undefined
    if (injected) rawProps.theme = theme

    const entry = useEntry(getEntry, rawProps)

    const finalTag = rawProps.as || tag
    const isDOM = finalTag === tag ? tagIsDOM : typeof finalTag === 'string'
    const finalProps = buildProps(
      rawProps,
      entry.className,
      ref,
      isDOM,
      customFilter,
    )
    // The injected context theme is the last key added (after the rest
    // spread), so this delete is V8's cheap map-transition rollback.
    if (injected && !isDOM) delete finalProps.theme

    // Always the pair: css can come and go between renders.
    return withStyle(jsx(finalTag as any, finalProps), entry.el)
  }

  DynamicStyled.displayName = `styled(${getDisplayName(tag)})`
  // Empty `_sel` = no stable class (resolve throws if used as a selector).
  ;(DynamicStyled as any)._sel = ''
  ;(DynamicStyled as any)._styler = {
    C: DynamicStyled,
    tag,
    strings,
    values,
    options,
    cls: xs,
    el: xel,
  } satisfies StylerMeta
  return DynamicStyled
}

/** Factory function: styled(tag) returns a tagged template function. */
const styledFactory = (tag: Tag, options?: StyledOptions) => {
  const templateFn = (
    strings: TemplateStringsArray,
    ...values: Interpolation[]
  ) => createStyledComponent(tag, strings, values, options)

  return templateFn
}

/**
 * Main styled export. Supports both calling conventions:
 * - `styled('div')` or `styled(Component)` → returns tagged template function
 * - `styled('div', { shouldForwardProp })` → with custom prop filtering
 * - `styled.div` → shorthand via Proxy (no options)
 */
// Cache template functions per tag to avoid closure allocation on every Proxy
// get. null-proto plain object: V8 inlines `proxyCache[prop]` as monomorphic
// dict-mode access on a known-shape object; `Map.get` goes through a polymorphic
// IC shared with every Map in the runtime.
const proxyCache: Record<string, Function> = Object.create(null)

type TagTemplate = (
  strings: TemplateStringsArray,
  ...values: Interpolation[]
) => any

// The known tags by name: they autocomplete, and `noUncheckedIndexedAccess`
// doesn't make `styled.div` possibly undefined. The record keeps the rest
// (custom elements) working.
export const styled: typeof styledFactory & {
  [K in keyof JSX.IntrinsicElements]: TagTemplate
} & Record<string, TagTemplate> = new Proxy(styledFactory as any, {
  get(_target: unknown, prop: string) {
    if (prop === 'prototype' || prop === '$$typeof') return undefined
    // styled.div`...`, styled.span`...`, etc.
    let fn = proxyCache[prop]
    if (!fn) {
      fn = (strings: TemplateStringsArray, ...values: Interpolation[]) =>
        createStyledComponent(prop, strings, values)
      proxyCache[prop] = fn
    }
    return fn
  },
})
