/**
 * StyleSheet manager. Handles CSS rule injection, hash-based deduplication,
 * SSR buffering, client-side hydration, bounded cache, and @layer support.
 *
 * Media queries (@media), @supports, and @container blocks nested inside
 * component CSS are automatically extracted into separate top-level rules.
 * This matches the approach used by styled-components and Emotion, avoiding
 * reliance on CSS Nesting for at-rules (which has CSSOM specification gaps
 * per W3C csswg-drafts#7850).
 */
import { evictMapByPercent } from './evict'
import { hash } from './hash'
import { clearNormCache } from './resolve'

const PREFIX = 'vl'
const ATTR = `data-${PREFIX}`
const DEFAULT_MAX_CACHE_SIZE = 10000
// Read once: `process.env` access is slow when not inlined by a bundler,
// and the insert miss path consults it per rule.
const IS_DEV = process.env.NODE_ENV !== 'production'

export interface StyleSheetOptions {
  /** Maximum number of cached rules before eviction (default: 10000). */
  maxCacheSize?: number
  /** CSS @layer name to wrap scoped rules in. */
  layer?: string
}

export class StyleSheet {
  private cache = new Map<string, string>()
  private insertCache = new Map<string, string>()
  private prepareCache = new Map<string, { className: string; rules: string }>()

  // Two-slot LRU in front of `prepareCache` — every dynamic SSR render hits
  // `prepare()` with the SAME (or alternating-pair-of-2) cssText. A reference
  // compare hits before the Map.get's hash. Same pattern as DynamicStyled's
  // useRef LRU-2, but engine-wide.
  private prepareHotA: {
    key: string
    value: { className: string; rules: string }
  } | null = null
  private prepareHotB: {
    key: string
    value: { className: string; rules: string }
  } | null = null

  // One-slot memo of getClassName's last miss (key → className), consumed
  // by insert()'s miss path — the dynamic client flow is always
  // getClassName (render) followed by insert (insertion effect).
  private missKey: string | null = null
  private missClass = ''

  private insertHotA: { key: string; value: string } | null = null
  private insertHotB: { key: string; value: string } | null = null
  private sheet: CSSStyleSheet | null = null
  private ssrBuffer: string[] = []
  // Server only: keyframes name → `@keyframes` rule. Keyframes are created
  // once at module load, so this survives `reset()` and lets `prepare()`
  // ship referenced keyframes inside the component's <style precedence>.
  private kf = new Map<string, string>()
  private isSSR: boolean
  private maxCacheSize: number
  private layer: string | undefined
  // Client: ref-counted global rule groups (key `g-<hash>`) owned by mounted
  // createGlobalStyle instances, with the CSSRule objects they inserted — or
  // the cssText when the rules came from the server.
  private globals = new Map<
    string,
    { n: number; rules: CSSRule[]; ssr?: string | undefined }
  >()

  constructor(options: StyleSheetOptions = {}) {
    this.maxCacheSize = options.maxCacheSize ?? DEFAULT_MAX_CACHE_SIZE
    this.layer = options.layer
    // Per-instance SSR check — tests toggle `globalThis.document` between
    // createSheet() calls to simulate SSR/client transitions, so we can't
    // freeze this at module load.
    this.isSSR = typeof document === 'undefined'
    if (!this.isSSR) this.mount()
  }

  private mount() {
    // Reuse existing <style> tag from SSR hydration
    const existing = document.querySelector(
      `style[${ATTR}]`,
    ) as HTMLStyleElement | null

    if (existing) {
      this.sheet = existing.sheet ?? null
      this.hydrateFromTag(existing)
    } else {
      const el = document.createElement('style')
      el.setAttribute(ATTR, '')
      document.head.appendChild(el)
      this.sheet = el.sheet ?? null
    }

    // Hydrate from React 19 `<style precedence data-href="…">` tags emitted
    // during SSR. The default SSR path is precedence-only, so without this
    // step the cache would miss on first client render and `insert()` would
    // duplicate every rule into the `data-vl` sheet — visible as doubled
    // styles in the DOM.
    this.hydrateFromPrecedenceTags()

    // Inject @layer declaration if configured
    if (this.layer && this.sheet) {
      try {
        this.sheet.insertRule(`@layer ${this.layer};`, 0)
      } catch {
        // skip if @layer not supported
      }
    }
  }

  /**
   * Populate the dedup cache from React 19's `<style data-precedence data-href>`
   * tags. The `data-href` is the same shape we'd compute client-side
   * (`vl-<hash>` for component styles, `g-<hash>` for globals), so a Map
   * pre-population is sufficient — no need to re-parse the cssText.
   */
  private hydrateFromPrecedenceTags() {
    const tags = document.querySelectorAll<HTMLStyleElement>(
      'style[data-precedence][data-href]',
    )
    tags.forEach((el) => {
      // React merges same-precedence <style> tags into one element whose
      // `data-href` is the space-separated list of every merged href
      // (`"vl-a vl-b g-c"`), so each token is its own cache key.
      const hrefs = (el.getAttribute('data-href') || '').split(' ')
      for (const href of hrefs) {
        if (href.startsWith(`${PREFIX}-`) || href.startsWith('g-')) {
          this.cache.set(href, href)
        }
      }
    })
  }

  /** Extract className from a selector like ".vl-abc" or ".vl-abc.vl-abc" → "vl-abc" */
  private extractClassName(selectorText: string): string | null {
    if (selectorText[0] !== '.') return null
    const dotIdx = selectorText.indexOf('.', 1)
    return dotIdx > 0 ? selectorText.slice(1, dotIdx) : selectorText.slice(1)
  }

  /** Parse existing rules from SSR-rendered <style> tag into cache. */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: SSR hydration walker — branches by CSSRule subtype
  private hydrateFromTag(el: HTMLStyleElement) {
    const sheet = el.sheet
    if (!sheet) return

    for (let i = 0; i < sheet.cssRules.length; i++) {
      const rule = sheet.cssRules[i]

      if (rule instanceof CSSStyleRule) {
        const className = this.extractClassName(rule.selectorText)
        if (className) this.cache.set(className, className)
      }

      // Handle split @media rules that wrap our selectors
      if (typeof CSSMediaRule !== 'undefined' && rule instanceof CSSMediaRule) {
        for (let j = 0; j < rule.cssRules.length; j++) {
          const inner = rule.cssRules[j]
          if (inner instanceof CSSStyleRule) {
            const className = this.extractClassName(inner.selectorText)
            if (className) this.cache.set(className, className)
          }
        }
      }
    }
  }

  /**
   * Evict oldest entries from the cssText-keyed lookup caches
   * (`insertCache`, `prepareCache`) when they exceed maxCacheSize.
   *
   * `cache` is deliberately NOT evicted: it is the set of rules that are
   * already in the DOM (className → marker). Evicting it made a later
   * insert of the same CSS re-append the rule — duplicating it, moving it
   * to the end of the cascade, and growing the DOM sheet without bound.
   * Its entries are tiny (short className key + marker value), and the
   * DOM sheet it mirrors is never pruned either.
   */
  private evictIfNeeded() {
    if (this.insertCache.size > this.maxCacheSize) {
      evictMapByPercent(this.insertCache, 0.1)
    }
    if (this.prepareCache.size > this.maxCacheSize) {
      evictMapByPercent(this.prepareCache, 0.1)
    }
  }

  /**
   * Extract nested at-rules (@media, @supports, @container) from CSS text
   * and wrap their content in the given selector as separate top-level rules.
   *
   * This converts:
   *   "color:red; @media (min-width:600px){font-size:2rem;}"
   * Into:
   *   { base: "color:red;", atRules: ["@media (min-width:600px){.vl-abc{font-size:2rem;}}"] }
   *
   * Non-at-rule brace blocks (like &:hover{...}) are preserved in the base CSS.
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: single-pass at-rule scanner — depth tracking + position bookkeeping is essential
  private splitAtRules(
    cssText: string,
    selector: string,
  ): { base: string; atRules: string[] } {
    // Fast path: no at-rules to split
    if (cssText.indexOf('@') === -1) return { base: cssText, atRules: [] }

    const atRules: string[] = []
    const baseParts: string[] = []
    const len = cssText.length
    let depth = 0
    let atStart = -1
    let lastBase = 0
    // Start of the current top-level statement (declaration or nested rule)
    let start = 0
    // An extracted at-rule had nested rules of its own. Nested rules written
    // after it must stay after it: they can have the same specificity, and
    // then the later one wins (as in native CSS and styled-components). Plain
    // declarations always go to the base rule, like stylis does.
    let ordered = false
    let tail = -1

    // charCodeAt access avoids the per-iteration 1-char string allocation
    // that `cssText[i]` triggers in V8. Material in long stylesheets.
    for (let i = 0; i < len; i++) {
      const ch = cssText.charCodeAt(i)

      // Skip quoted spans — braces and '@' inside strings (content: "{",
      // content: "@media") must not affect depth tracking or extraction.
      if (ch === 34 /* " */ || ch === 39 /* ' */) {
        i++
        while (i < len) {
          const q = cssText.charCodeAt(i)
          if (q === 92 /* \ */) {
            i += 2
            continue
          }
          if (q === ch) break
          i++
        }
        continue
      }

      if (ch === 123 /* { */) {
        if (++depth === 2 && atStart >= 0) ordered = true
      } else if (ch === 59 /* ; */) {
        if (depth === 0) start = i + 1
      } else if (ch === 125 /* } */) {
        depth--
        if (depth > 0) continue
        if (atStart < 0) {
          if (ordered) {
            const baseBefore = cssText.slice(lastBase, start).trim()
            if (baseBefore) baseParts.push(baseBefore)
            const rule = cssText.slice(start, i + 1).trim()
            // Consecutive nested rules share one wrapper
            if (tail === atRules.length - 1)
              atRules[tail] = `${atRules[tail]?.slice(0, -1)}${rule}}`
            else tail = atRules.push(`${selector}{${rule}}`) - 1
            lastBase = i + 1
          }
        } else {
          // End of a tracked at-rule block — extract and wrap with selector
          const openBrace = cssText.indexOf('{', atStart)
          const atPrefix = cssText.slice(atStart, openBrace).trim()
          const innerCSS = cssText.slice(openBrace + 1, i).trim()
          if (innerCSS) {
            atRules.push(`${atPrefix}{${selector}{${innerCSS}}}`)
          }
          atStart = -1
          lastBase = i + 1
        }
        start = i + 1
      } else if (depth === 0 && ch === 64 /* @ */ && atStart < 0) {
        // Dispatch on 2nd char to avoid slicing a fresh 20-char string per
        // '@' just to regex-match it. startsWith is a V8 intrinsic — no
        // allocation, no regex compile.
        const c1 = cssText.charCodeAt(i + 1)
        if (
          (c1 === 109 /* m */ && cssText.startsWith('@media', i)) ||
          (c1 === 115 /* s */ && cssText.startsWith('@supports', i)) ||
          (c1 === 99 /* c */ && cssText.startsWith('@container', i))
        ) {
          const baseBefore = cssText.slice(lastBase, i).trim()
          if (baseBefore) baseParts.push(baseBefore)
          atStart = i
        }
      }
    }

    // Collect remaining base CSS after the last at-rule
    if (lastBase < cssText.length && atStart < 0) {
      const remaining = cssText.slice(lastBase).trim()
      if (remaining) baseParts.push(remaining)
    }

    // If no at-rules were found, return original unchanged
    if (atRules.length === 0) return { base: cssText, atRules: [] }

    return { base: baseParts.join(' '), atRules }
  }

  /**
   * Compute a className from CSS text without injecting (pure function for render phase).
   * Used with useInsertionEffect pattern: compute class during render, inject in effect.
   */
  getClassName(cssText: string, boost = false): string {
    const key = boost ? `${cssText}\0` : cssText
    // Hot cache: the same cssText that `useInsertionEffect`'s `insert()`
    // populated 1 µs ago is asked for here on the next render. Reference
    // compare beats Map.get's hash + bucket walk on every dynamic client
    // render in steady state. Same 2-slot LRU as `insert()`, keyed on
    // the same key `insert()` uses (boosted keys carry a `\0` marker).
    const hotA = this.insertHotA
    if (hotA !== null) {
      if (hotA.key === key) return hotA.value
      const hotB = this.insertHotB
      if (hotB !== null && hotB.key === key) {
        this.insertHotB = hotA
        this.insertHotA = hotB
        return hotB.value
      }
    }
    const cached = this.insertCache.get(key)
    if (cached) {
      this.insertHotB = hotA
      this.insertHotA = { key, value: cached }
      return cached
    }
    // Miss: remember the hash so the `insert()` that follows from
    // useInsertionEffect doesn't hash the same cssText a second time.
    this.missKey = key
    this.missClass = `${PREFIX}-${hash(key)}`
    return this.missClass
  }

  /**
   * Insert CSS rules for a component. Returns the class name (deterministic, hash-based).
   * Deduplicates: same CSS text always produces the same class name and
   * the rules are only injected once.
   *
   * Nested @media/@supports/@container blocks are automatically extracted
   * into separate top-level rules (matching styled-components/Emotion behavior).
   *
   * When `boost` is true, the selector is doubled (`.vl-abc.vl-abc`)
   * to raise specificity from (0,1,0) to (0,2,0). This ensures the
   * rule wins over single-class selectors regardless of source order.
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: hot-path CSS rule insertion — cache check + hash + split + SSR vs client + @layer wrapping inlined for perf
  insert(cssText: string, boost = false): string {
    // Fast path: skip hash computation on repeated insertions of same CSS text
    const icKey = boost ? `${cssText}\0` : cssText

    // Hot cache: reference compare before Map.get's hash. Common pattern is
    // every render hitting the same cssText (or 2 alternating values).
    // Nested so the cold-start path (no entries populated yet) is a single
    // null check, not 4 — the bench's csr-many scenario hits cold every call.
    const hotA = this.insertHotA
    if (hotA !== null) {
      if (hotA.key === icKey) return hotA.value
      const hotB = this.insertHotB
      if (hotB !== null && hotB.key === icKey) {
        this.insertHotB = hotA
        this.insertHotA = hotB
        return hotB.value
      }
    }

    const icHit = this.insertCache.get(icKey)
    if (icHit) {
      this.insertHotB = hotA
      this.insertHotA = { key: icKey, value: icHit }
      return icHit
    }

    // Boost is part of the hash input (via icKey) so boosted/unboosted
    // identical CSS get distinct classes. Reuse getClassName's hash when
    // this insert follows its miss for the same key.
    const className =
      icKey === this.missKey ? this.missClass : `${PREFIX}-${hash(icKey)}`

    // Cache-hit on the className. We additionally verify the cssText
    // matches what produced this className the first time — a 32-bit
    // FNV-1a hash has ~1-in-4-billion theoretical collision odds on
    // distinct CSS strings. Silent dedup (apply the FIRST cssText to
    // the colliding second component) would be incorrect; this dev
    // warning surfaces the rare case so the user can rename a token,
    // tweak the rule, or add a structural workaround.
    const existing = this.cache.get(className)
    if (existing !== undefined) {
      // `existing !== className` excludes the legacy reservation pattern
      // used by SSR hydration / globalStyle / keyframes (those store the
      // className itself as the value because they don't carry the
      // original cssText through the API).
      if (
        process.env.NODE_ENV !== 'production' &&
        existing !== className &&
        existing !== cssText
      ) {
        // biome-ignore lint/suspicious/noConsole: dev-only diagnostic for an undetected silent-collision class
        console.warn(
          `[@vitus-labs/styler] hash collision on class ${className} — different CSS strings produced the same hash. First inserted: ${existing.slice(0, 80)}… / now: ${cssText.slice(0, 80)}…`,
        )
      }
      this.insertCache.set(icKey, className)
      this.insertHotB = this.insertHotA
      this.insertHotA = { key: icKey, value: className }
      return className
    }

    this.evictIfNeeded()
    // Dev keeps the cssText for the collision diagnostic above; production
    // stores a marker so the never-evicted `cache` doesn't retain every
    // cssText string.
    this.cache.set(className, IS_DEV ? cssText : className)

    const selector = boost ? `.${className}.${className}` : `.${className}`
    const layer = this.layer

    // Fast path: no @-rules + no @layer wrap → emit a single rule, skip
    // splitAtRules (regex + linear scan + two intermediate arrays + map +
    // spread). Hits on ~95% of styled CSS.
    if (cssText.indexOf('@') === -1 && !layer) {
      if (cssText.length > 0) {
        const rule = `${selector}{${cssText}}`
        if (this.isSSR) {
          this.ssrBuffer.push(rule)
        } else if (this.sheet) {
          try {
            this.sheet.insertRule(rule, this.sheet.cssRules.length)
          } catch (e) {
            if (process.env.NODE_ENV !== 'production') {
              // biome-ignore lint/suspicious/noConsole: dev-mode diagnostic — silent in production
              console.warn(
                `[styler] Failed to insert CSS rule for .${className}:`,
                (e as Error).message,
                '\nCSS:',
                rule.slice(0, 200),
              )
            }
          }
        }
      }
      this.insertCache.set(icKey, className)
      this.insertHotB = this.insertHotA
      this.insertHotA = { key: icKey, value: className }
      return className
    }

    // Slow path: split nested at-rules + wrap with @layer if configured.
    const { base, atRules } = this.splitAtRules(cssText, selector)

    const emit = (rule: string) => {
      if (this.isSSR) {
        this.ssrBuffer.push(rule)
      } else if (this.sheet) {
        try {
          this.sheet.insertRule(rule, this.sheet.cssRules.length)
        } catch (e) {
          if (process.env.NODE_ENV !== 'production') {
            // biome-ignore lint/suspicious/noConsole: dev-mode diagnostic — silent in production
            console.warn(
              `[styler] Failed to insert CSS rule for .${className}:`,
              (e as Error).message,
              '\nCSS:',
              rule.slice(0, 200),
            )
          }
        }
      }
    }

    if (base) {
      emit(
        layer
          ? `@layer ${layer}{${selector}{${base}}}`
          : `${selector}{${base}}`,
      )
    }
    for (let i = 0; i < atRules.length; i++) {
      const r = atRules[i] as string
      emit(layer ? `@layer ${layer}{${r}}` : r)
    }

    this.insertCache.set(icKey, className)
    this.insertHotB = this.insertHotA
    this.insertHotA = { key: icKey, value: className }
    return className
  }

  /** Insert a @keyframes rule. Deduplicates by animation name. */
  insertKeyframes(name: string, body: string): void {
    if (this.cache.has(name)) return

    this.evictIfNeeded()
    this.cache.set(name, name)

    const rule = `@keyframes ${name}{${body}}`

    if (this.isSSR) {
      this.kf.set(name, rule)
      this.ssrBuffer.push(rule)
    } else if (this.sheet) {
      try {
        this.sheet.insertRule(rule, this.sheet.cssRules.length)
      } catch (e) {
        if (process.env.NODE_ENV !== 'production') {
          // biome-ignore lint/suspicious/noConsole: dev-mode diagnostic — silent in production
          console.warn(
            `[styler] Failed to insert @keyframes "${name}":`,
            (e as Error).message,
          )
        }
      }
    }
  }

  /**
   * Split CSS text into individual top-level rules.
   * CSSStyleSheet.insertRule() only accepts one rule at a time,
   * so multi-rule CSS must be split before injection.
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: single-pass rule splitter — quote-skipping + depth tracking inlined
  private splitRules(cssText: string): string[] {
    const rules: string[] = []
    const len = cssText.length
    let depth = 0
    let parens = 0
    let start = 0

    for (let i = 0; i < len; i++) {
      const ch = cssText.charCodeAt(i)
      // Skip quoted spans — braces inside strings must not affect depth.
      if (ch === 34 /* " */ || ch === 39 /* ' */) {
        i++
        while (i < len) {
          const q = cssText.charCodeAt(i)
          if (q === 92 /* \ */) {
            i += 2
            continue
          }
          if (q === ch) break
          i++
        }
        continue
      }
      if (ch === 40 /* ( */) parens++
      else if (ch === 41 /* ) */) parens--
      else if (ch === 59 /* ; */ && depth === 0 && parens <= 0) {
        // Top-level statement at-rule (@import / @charset / @namespace).
        // A lone `;` (e.g. after `}`) is not a rule — insertRule would throw.
        const rule = cssText.slice(start, i + 1).trim()
        if (rule !== ';') rules.push(rule)
        start = i + 1
      } else if (ch === 123 /* { */) depth++
      else if (ch === 125 /* } */) {
        depth--
        if (depth === 0) {
          const rule = cssText.slice(start, i + 1).trim()
          if (rule) rules.push(rule)
          start = i + 1
        }
      }
    }

    return rules
  }

  /**
   * Server: the `@keyframes` rules referenced by `cssText` (empty when none).
   * Keyframes are registered at module load, outside any render, so without
   * this they never reach the SSR HTML.
   */
  keyframesFor(cssText: string): string {
    let out = ''
    if (this.kf.size > 0 && cssText.indexOf('vl-kf-') !== -1) {
      for (const [name, rule] of this.kf) {
        if (cssText.indexOf(name) !== -1) out += rule
      }
    }
    return out
  }

  /** Insert pre-split global rules, keeping @import/@charset ahead of everything else. */
  private insertGlobalRules(
    sheet: CSSStyleSheet,
    rules: string[],
    out?: CSSRule[],
  ): void {
    let imports = 0
    for (const rule of rules) {
      try {
        const head = /^@(import|charset)\b/i.test(rule)
        const i = sheet.insertRule(
          rule,
          head ? imports++ : sheet.cssRules.length,
        )
        if (out) out.push(sheet.cssRules[i] as CSSRule)
      } catch (e) {
        if (process.env.NODE_ENV !== 'production') {
          // biome-ignore lint/suspicious/noConsole: dev-mode diagnostic — silent in production
          console.warn(
            '[styler] Failed to insert global CSS rule:',
            (e as Error).message,
            '\nCSS:',
            rule.slice(0, 200),
          )
        }
      }
    }
  }

  /** Insert global CSS rules (no wrapper selector). Deduplicates by hash. */
  insertGlobal(cssText: string): void {
    const h = hash(cssText)
    // Cache key matches the `data-href` shape emitted by createGlobalStyle's
    // <style precedence> tag, so SSR hydration via `hydrateFromPrecedenceTags`
    // can populate this same key and prevent duplicate insertion on the client.
    const key = `g-${h}`

    if (this.cache.has(key)) return

    this.evictIfNeeded()
    this.cache.set(key, key)

    if (this.isSSR) {
      this.ssrBuffer.push(cssText)
    } else if (this.sheet) {
      // Global CSS often contains multiple top-level rules.
      // CSSStyleSheet.insertRule() only accepts one rule at a time,
      // so we split and insert each rule individually.
      this.insertGlobalRules(this.sheet, this.splitRules(cssText))
    }
  }

  /**
   * Mount-scoped global CSS (used by createGlobalStyle on the client).
   * Ref-counted per cssText: the first acquire inserts the rules, the last
   * `releaseGlobal` removes them again — so unmounting a global style, or a
   * dynamic one changing value (A → B → A), never leaves stale rules in
   * effect. Rules already present from SSR are not inserted again.
   * Returns the key to pass to `releaseGlobal`.
   */
  acquireGlobal(cssText: string, key = `g-${hash(cssText)}`): string {
    const g = this.globals.get(key)
    if (g) {
      g.n++
      return key
    }
    const rules: CSSRule[] = []
    const ssr = this.cache.has(key) ? cssText : undefined
    this.globals.set(key, { n: 1, rules, ssr })
    if (ssr === undefined) {
      this.cache.set(key, key)
      if (this.sheet)
        this.insertGlobalRules(this.sheet, this.splitRules(cssText), rules)
    }
    return key
  }

  /** Release a global acquired via `acquireGlobal`; removes its rules at zero. */
  releaseGlobal(key: string): void {
    const g = this.globals.get(key)
    if (!g || --g.n > 0) return
    this.globals.delete(key)
    const rules = g.ssr ? this.findSsrRules(key, g.ssr) : g.rules
    // Nothing to remove (no sheet, or `insertGlobal` owns it): keep the cache
    // entry so a remount doesn't duplicate the rules.
    if (rules.length === 0) return
    this.cache.delete(key)
    for (const rule of rules) {
      const owner = rule.parentStyleSheet as CSSStyleSheet
      const i = Array.prototype.indexOf.call(owner.cssRules, rule)
      if (i !== -1) owner.deleteRule(i)
    }
  }

  /**
   * The CSSRules of a server-rendered global. React merges all styles of one
   * precedence into a single tag, so they are found by comparing text, parsed
   * once more to get the browser's serialization.
   */
  private findSsrRules(key: string, cssText: string): CSSRule[] {
    const host = document.querySelector<HTMLStyleElement>(
      `style[data-precedence][data-href~="${key}"]`,
    )?.sheet
    if (!host) return []
    const candidates = [...host.cssRules]
    try {
      const parsed = new CSSStyleSheet()
      parsed.replaceSync(cssText)
      return [...parsed.cssRules].flatMap((rule) => {
        const i = candidates.findIndex((c) => c.cssText === rule.cssText)
        return i === -1 ? [] : candidates.splice(i, 1)
      })
    } catch {
      // Safari < 16.4: no constructable stylesheets — the rules stay.
      return []
    }
  }

  /**
   * Returns collected CSS for SSR as a complete `<style>` tag string.
   *
   * NOTE: With the default React 19 `<style precedence>` SSR path, this
   * buffer is **empty** — components emit their own precedence tags inline,
   * which React collects and dedupes automatically. This API is retained as
   * an opt-in "manual mode" for callers that explicitly push rules into the
   * buffer (e.g. legacy SSR pipelines via direct `sheet.insert(cssText)`
   * calls outside of render).
   */
  getStyleTag(): string {
    const css = this.ssrBuffer.join('').replace(/<\/style/gi, '<\\/style')
    return `<style ${ATTR}="">${css}</style>`
  }

  /**
   * Returns collected CSS rules as a raw string (useful for streaming SSR).
   * See `getStyleTag` for caveats — empty unless rules were pushed manually.
   */
  getStyles(): string {
    return this.ssrBuffer.join('')
  }

  /** Invalidate the 2-slot LRU hot caches in front of insert/prepare. */
  private clearHotSlots(): void {
    this.insertHotA = null
    this.insertHotB = null
    this.prepareHotA = null
    this.prepareHotB = null
  }

  /** Reset SSR buffer and cache (call between server requests). */
  reset(): void {
    this.ssrBuffer = []
    this.cache.clear()
    this.insertCache.clear()
    this.prepareCache.clear()
    this.clearHotSlots()
  }

  /** Clear the dedup cache. Useful for HMR / dev-time reloads. */
  clearCache(): void {
    this.cache.clear()
    this.insertCache.clear()
    this.prepareCache.clear()
    this.clearHotSlots()
    clearNormCache()
  }

  /**
   * Full cleanup: clear cache and remove all CSS rules from the DOM.
   * Intended for HMR / dev-time reloads where stale styles must be purged.
   * Also fires every callback registered via `onClear` so other modules
   * (e.g. styled.ts's static-component cache) can purge their own state.
   *
   *   if (import.meta.hot) {
   *     import.meta.hot.accept(() => sheet.clearAll())
   *   }
   */
  clearAll(): void {
    this.cache.clear()
    this.insertCache.clear()
    this.prepareCache.clear()
    this.clearHotSlots()
    clearNormCache()
    this.ssrBuffer = []
    this.globals.clear()
    if (this.sheet) {
      while (this.sheet.cssRules.length > 0) {
        this.sheet.deleteRule(0)
      }
    }
    for (const cb of clearCallbacks) cb()
  }

  /**
   * Compute className and full CSS rule text without injecting.
   * Used with React 19's `<style precedence>` for component-level injection.
   * Result is cached so repeated calls (per render until cssText changes) skip
   * the hash + splitAtRules + join work.
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: hot-path — 2-slot LRU + no-@ fast path + @layer wrapping inlined for SSR perf
  prepare(
    cssText: string,
    boost = false,
  ): { className: string; rules: string } {
    const prepKey = boost ? `${cssText}\0` : cssText

    // Hot cache: reference compare before Map.get's hash + bucket walk.
    // SSR commonly renders the same component (same cssText) 100s of times
    // per request; client renders frequently alternate between 2 values.
    // Nested so the cold-start path is a single null check.
    const hotA = this.prepareHotA
    if (hotA !== null) {
      if (hotA.key === prepKey) return hotA.value
      const hotB = this.prepareHotB
      if (hotB !== null && hotB.key === prepKey) {
        // Promote B → A so the next call hits the first slot.
        this.prepareHotB = hotA
        this.prepareHotA = hotB
        return hotB.value
      }
    }

    const cached = this.prepareCache.get(prepKey)
    if (cached) {
      this.prepareHotB = hotA
      this.prepareHotA = { key: prepKey, value: cached }
      return cached
    }

    // Boost is part of the hash input so boosted/unboosted identical CSS get
    // distinct classes.
    const h = hash(boost ? `${cssText}\0` : cssText)
    const className = `${PREFIX}-${h}`
    const selector = boost ? `.${className}.${className}` : `.${className}`

    // Fast path: no @-rules to split + no @layer wrapping → build directly.
    // 95% of styled CSS hits this. Skips splitAtRules (regex + scan +
    // two intermediate arrays + .join).
    let rules: string
    if (cssText.indexOf('@') === -1 && !this.layer) {
      rules = cssText.length > 0 ? `${selector}{${cssText}}` : ''
    } else {
      const { base, atRules } = this.splitAtRules(cssText, selector)
      const layer = this.layer
      if (base) {
        rules = layer
          ? `@layer ${layer}{${selector}{${base}}}`
          : `${selector}{${base}}`
      } else {
        rules = ''
      }
      for (let i = 0; i < atRules.length; i++) {
        const r = atRules[i] as string
        rules += layer ? `@layer ${layer}{${r}}` : r
      }
    }

    // Server: ship referenced @keyframes with the component's rules (React
    // dedupes the <style precedence> by href; duplicates across components
    // are harmless — same name, same body).
    if (this.kf.size > 0) rules = this.keyframesFor(cssText) + rules

    const result = { className, rules }
    this.prepareCache.set(prepKey, result)
    this.prepareHotB = hotA
    this.prepareHotA = { key: prepKey, value: result }
    return result
  }

  /** Check if a className is already in the cache. O(1) Map lookup. */
  has(className: string): boolean {
    return this.cache.has(className)
  }

  /** Current number of cached rules. */
  get cacheSize(): number {
    return this.cache.size
  }
}

/**
 * Subscribers fired by `clearAll()`. Other modules (e.g. styled.ts's
 * static-component caches) register here so a single `sheet.clearAll()`
 * resets every layer of state — useful for HMR.
 */
const clearCallbacks: Array<() => void> = []

/** Register a callback to be invoked on `sheet.clearAll()`. */
export const onSheetClear = (cb: () => void): void => {
  clearCallbacks.push(cb)
}

/** Default singleton sheet for client-side use. */
export const sheet = new StyleSheet()

/**
 * Factory for standalone StyleSheet instances, driven manually via
 * `insert()` / `getStyleTag()`. styled(), createGlobalStyle, keyframes and
 * useCSS always write to the shared `sheet` above, never to an instance
 * created here (SSR needs none: components emit `<style precedence>`).
 *
 *   const manual = createSheet({ layer: 'components' })
 *   manual.insert('color: red;')
 *   const html = manual.getStyleTag()
 *   manual.reset()
 */
export const createSheet = (options?: StyleSheetOptions): StyleSheet =>
  new StyleSheet(options)
