/**
 * Interpolation resolver: converts tagged template strings + values into a
 * final CSS string. Handles nested CSSResults, arrays, functions, and
 * primitive values.
 */

import type { CSSEngineResult } from '@vitus-labs/core'
import { evictMapByPercent } from './evict'
import type { DefaultTheme } from './ThemeProvider'

export type Interpolation =
  | string
  | number
  | boolean
  | null
  | undefined
  | CSSResult
  // Engine result from `@vitus-labs/core`. When connector-styler is in use,
  // it's augmented to extend CSSResult — but we list it explicitly so that
  // values flowing through from `config.css` (e.g. unistyle's `styles()`)
  // type-check at interpolation sites without casts.
  | CSSEngineResult
  | Interpolation[]
  // `theme` is always there: `{}` without a provider
  | ((props: {
      theme: DefaultTheme & Record<string, any>
      [key: string]: any
    }) => Interpolation)

/**
 * Lazy representation of a `css` tagged template. Stores the raw template
 * strings and interpolation values without resolving them. Resolution is
 * deferred until a styled component renders (or until explicitly resolved).
 */
export class CSSResult {
  /**
   * Memoized result of `isDynamic(this)`. Populated on first access from
   * `shared.ts#isDynamic` (or from `resolveValue` below on lazy populate).
   * Declared without an initializer — V8 sees `undefined` for unassigned
   * properties anyway, and skipping the `= undefined` write keeps the
   * constructor's hidden-class transition shorter (one fewer store).
   */
  // `null` = seen once by `resolveValue` but not yet classified (see there).
  _isDynamic: boolean | null | undefined

  /**
   * Memoized resolved CSS string for static CSSResults — populated by
   * `resolveValue` the first time a known-static nested CSSResult is
   * resolved. Safe because props don't affect the output when there are
   * no function interpolations. Skipped for dynamic CSSResults (the
   * resolved string depends on props each call).
   */
  _staticResolved: string | undefined

  constructor(
    readonly strings: TemplateStringsArray,
    readonly values: Interpolation[],
  ) {}

  /** Resolve with empty props — useful for static templates, testing, and debugging. */
  toString(): string {
    return resolve(this.strings, this.values, {})
  }
}

// Cold path, run once per template at creation: replaces styled components
// interpolated as selectors (`${Button}:hover &`) with their class selector,
// so `resolve` (per-render, V8-inlined) never has to check for them. Static
// components expose their stable class via `_sel`; dynamic ones have none.
// Also unwraps `@vitus-labs/core`'s pre-init `css` thunks (`_lazy` getter →
// the real CSSResult once the engine is configured) so a template built
// before `init()` stays static instead of becoming a per-render function.
export const withSelectors = (values: Interpolation[]): Interpolation[] => {
  for (let i = 0; i < values.length; i++) {
    const v = values[i] as unknown as ((p: unknown) => unknown) & {
      _sel?: string
      _lazy?: Interpolation
      displayName?: string
    }
    if (typeof v !== 'function') continue
    if (v._lazy !== undefined) {
      values[i] = v._lazy
      continue
    }
    if (v._sel === undefined) continue
    if (!v._sel)
      throw new Error(
        `[styler] ${v.displayName} cannot be a selector (needs a static template)`,
      )
    values[i] = v._sel
  }
  return values
}

/** Resolve a tagged template's strings + values into a final CSS string. */
export const resolve = (
  strings: TemplateStringsArray,
  values: Interpolation[],
  props: Record<string, any>,
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: hot-path interpolation resolver — type branches inlined for V8 JIT
): string => {
  // Tagged templates guarantee strings.length === values.length + 1,
  // so strings[0] and strings[i+1] are always defined — no ?? needed.
  // biome-ignore lint/style/noNonNullAssertion: tagged template guarantee — strings.length >= 1
  let result = strings[0]!
  for (let i = 0; i < values.length; i++) {
    const v = values[i]
    // biome-ignore lint/style/noNonNullAssertion: tagged template guarantee — strings.length === values.length + 1, so strings[i+1] exists
    const s = strings[i + 1]!
    // Inline the most common value types to avoid function call overhead.
    // Using if/else (no continue) for better V8 JIT optimization.
    if (typeof v === 'function') {
      const r = v(props as any)
      result +=
        (typeof r === 'string'
          ? r
          : r == null || r === false || r === true
            ? ''
            : resolveValue(r as Interpolation, props)) + s
    } else if (v == null || v === false || v === true) {
      result += s
    } else if (typeof v === 'string') {
      result += v + s
    } else if (typeof v === 'number') {
      result += v + s
    } else {
      result += resolveValue(v, props) + s
    }
  }
  return result
}

/**
 * Normalize resolved CSS text for strict `insertRule` compatibility.
 *
 * Single-pass scanner that handles all cleanup in one traversal:
 * - Strips block comments and line comments (preserves :// in URLs)
 * - Collapses whitespace to single spaces
 * - Removes redundant semicolons
 * - Trims leading/trailing whitespace
 */
const normCache = new Map<string, string>()
// 2-slot LRU in front of normCache — every dynamic SSR render hits
// normalizeCSS with the same (or alternating-pair-of-2) css text.
// Reference compare beats the Map.get hash + bucket walk on a 500-call
// SSR loop.
let normHotKeyA: string | null = null
let normHotValA = ''
let normHotKeyB: string | null = null
let normHotValB = ''

/** Clear the normalizeCSS cache (called during HMR cleanup). */
export const clearNormCache = () => {
  normCache.clear()
  normHotKeyA = null
  normHotValA = ''
  normHotKeyB = null
  normHotValB = ''
}

// The scanner lives in its own function so `normalizeCSS` itself stays
// SMALL: V8 only inlines callees under a bytecode-size budget, and the
// per-render call sites (DynamicStyled) hit the hot-cache path at the top —
// keeping that path inlineable is worth far more than saving one call on
// the cold (cache-miss) path. Growing the scanner inside normalizeCSS
// measurably regressed CSR throughput by breaking that inlining.
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: single-pass CSS normalizer — comment/whitespace/semicolon/string/url handling inlined for perf
const scanNormalize = (css: string): string => {
  const len = css.length
  let out = ''
  let space = false // pending space to emit before next non-whitespace char
  let last = 0 // charCode of last char written to output (0 = nothing yet)
  let quote = 0 // 0 = not in string; else the opening quote's charCode
  let inUrl = false // inside an unquoted url(...) — preserve verbatim
  let custom = false // in a custom property (`--x: …`)
  let block = 0 // depth inside a custom property's `{…}` value

  for (let i = 0; i < len; i++) {
    const c = css.charCodeAt(i)

    // Inside a quoted string — preserve verbatim (whitespace, //, ;, all of
    // it). `content: "//"` and `content: "a  b"` must survive untouched.
    if (quote !== 0) {
      out += css[i]
      if (c === 92 /* \ */ && i + 1 < len) {
        // escape — emit the next char unconditionally
        i++
        out += css[i]
        last = css.charCodeAt(i)
        continue
      }
      if (c === quote) quote = 0
      last = c
      continue
    }

    // Inside unquoted url(...) — preserve verbatim so protocol-relative
    // and path double-slashes (`url(//cdn...)`, `/a//b.png`) survive.
    if (inUrl) {
      if (c === 34 /* " */ || c === 39 /* ' */) {
        quote = c
        out += css[i]
        last = c
        continue
      }
      out += css[i]
      if (c === 41 /* ) */) inUrl = false
      last = c
      continue
    }

    // /* block comment */
    if (c === 47 /* / */ && css.charCodeAt(i + 1) === 42 /* * */) {
      const end = css.indexOf('*/', i + 2)
      i = end === -1 ? len : end + 1
      space = true
      continue
    }

    // // line comment (but not :// in URLs)
    if (
      c === 47 /* / */ &&
      css.charCodeAt(i + 1) === 47 /* / */ &&
      last !== 58 /* : */
    ) {
      const nl = css.indexOf('\n', i + 2)
      i = nl === -1 ? len : nl
      space = true
      continue
    }

    // Whitespace → collapse
    if (c === 32 || c === 9 || c === 10 || c === 13 || c === 12) {
      space = true
      continue
    }

    // Semicolon → skip if redundant (after start, {, }, or another ;)
    if (c === 59 /* ; */) {
      if (
        last === 0 ||
        last === 123 /* { */ ||
        last === 125 /* } */ ||
        last === 59 /* ; */
      ) {
        continue
      }
      space = custom = false
      out += ';'
      last = 59
      continue
    }

    // Regular char — emit pending space (but not at start of output)
    if (space && last !== 0) out += ' '
    space = false

    // A statement that starts with `--`
    if (
      c === 45 /* - */ &&
      css.charCodeAt(i + 1) === 45 &&
      (last === 0 || last === 59 || last === 123 || last === 125)
    ) {
      custom = true
    }

    out += css[i]
    last = c

    if (c === 34 /* " */ || c === 39 /* ' */) {
      quote = c
    } else if (c === 123 /* { */) {
      if (custom || block > 0) block++
    } else if (c === 125 /* } */) {
      // `--x: {…};` is a declaration: without its `;` the next one becomes
      // part of the value, so this `}` must not count as the end of a rule.
      if (block === 0) custom = false
      else if (--block === 0) last = 1
    } else if (c === 40 /* ( */) {
      // Entering url( ? — check the 3 chars before '(' case-insensitively,
      // and require a non-ident char (or start) before them so `curl(`
      // doesn't match.
      const e = out.length - 1
      if (
        e >= 3 &&
        (out.charCodeAt(e - 3) | 32) === 117 /* u */ &&
        (out.charCodeAt(e - 2) | 32) === 114 /* r */ &&
        (out.charCodeAt(e - 1) | 32) === 108 /* l */
      ) {
        const before = e >= 4 ? out.charCodeAt(e - 4) | 32 : 0
        const isIdent =
          (before >= 97 && before <= 122) ||
          (before >= 48 && before <= 57) ||
          before === 45 /* - */ ||
          before === 95 /* _ */
        if (!isIdent) inUrl = true
      }
    }
  }

  return out
}

export const normalizeCSS = (css: string): string => {
  // Hot cache: nested so the cold-start path is a single null check.
  // The csr-many bench (50 distinct components per tick) hits cold every
  // call; the SSR bench hits the same key 500x in a row.
  if (normHotKeyA !== null) {
    if (normHotKeyA === css) return normHotValA
    if (normHotKeyB !== null && normHotKeyB === css) {
      // Promote B → A
      const tk = normHotKeyA
      const tv = normHotValA
      normHotKeyA = normHotKeyB
      normHotValA = normHotValB
      normHotKeyB = tk
      normHotValB = tv
      return normHotValA
    }
  }
  const cached = normCache.get(css)
  if (cached !== undefined) {
    normHotKeyB = normHotKeyA
    normHotValB = normHotValA
    normHotKeyA = css
    normHotValA = cached
    return cached
  }

  const out = scanNormalize(css)

  // Evict oldest ~10% to prevent memory leaks without cliff-edge drop
  if (normCache.size > 2000) {
    evictMapByPercent(normCache, 0.1)
  }
  normCache.set(css, out)
  normHotKeyB = normHotKeyA
  normHotValB = normHotValA
  normHotKeyA = css
  normHotValA = out

  return out
}

export const resolveValue = (
  value: Interpolation,
  props: Record<string, any>,
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: type dispatch + lazy CSSResult classification inlined (cold helper split out)
): string => {
  // null, undefined, false, true → empty (enables conditional: ${cond && css`...`})
  if (value == null || value === false || value === true) return ''

  // function interpolation → call with props/theme context, resolve result
  if (typeof value === 'function')
    return resolveValue(value(props as any) as Interpolation, props)

  // nested CSSResult → recursively resolve, with static-result memoization.
  // When `_isDynamic === false` (populated by shared.ts#isDynamic at styled
  // component creation time), the resolved string is independent of props
  // and can be cached on the instance — saves re-walking strings/values for
  // every consumer of a shared static snippet.
  //
  // CSSResults reached only through a function interpolation
  // (`${p => p.on && activeCss}`) are never classified at creation time, so
  // classify lazily: the first encounter just marks the instance (`null`) —
  // per-render `css\`\`` results are seen once and pay nothing more — and
  // the second encounter (a long-lived snippet) runs the one-off scan.
  if (value instanceof CSSResult) {
    const d = value._isDynamic
    if (d === false) {
      if (value._staticResolved === undefined) {
        value._staticResolved = resolve(value.strings, value.values, {})
      }
      return value._staticResolved
    }
    if (d === undefined) value._isDynamic = null
    else if (d === null) return classifyAndResolve(value, props)
    return resolve(value.strings, value.values, props)
  }

  // array of results (e.g. from makeItResponsive's breakpoints.map())
  // Uses loop instead of .map().join() to avoid intermediate array allocation
  if (Array.isArray(value)) {
    let arrayResult = ''
    for (let i = 0; i < value.length; i++) {
      arrayResult += resolveValue(value[i], props)
    }
    return arrayResult
  }

  return String(value)
}

/** Check if an interpolation value is dynamic (contains functions or nested dynamic CSSResults). */
export const isDynamic = (v: Interpolation): boolean => {
  if (typeof v === 'function') return true
  if (Array.isArray(v)) return v.some(isDynamic)
  if (v instanceof CSSResult) {
    // Memoize per-instance — CSSResults are created once at module level
    // (one per `css\`...\`` literal) and reused across many `styled()` /
    // `useCSS()` / nested-interpolation checks. Avoids rescanning whole
    // sub-trees on every consumer.
    const cached = v._isDynamic
    if (cached != null) return cached
    const r = v.values.some(isDynamic)
    v._isDynamic = r
    return r
  }
  return false
}

// Cold path for `resolveValue`: second encounter of an unclassified CSSResult.
const classifyAndResolve = (v: CSSResult, props: Record<string, any>) => {
  isDynamic(v)
  return resolveValue(v, props)
}
