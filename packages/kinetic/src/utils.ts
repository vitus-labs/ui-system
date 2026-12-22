import { useIsomorphicLayoutEffect, useReducedMotion } from '@vitus-labs/hooks'
import {
  Children,
  type CSSProperties,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useRef,
  useState,
} from 'react'
import type {
  ClassTransitionProps,
  StyleTransitionProps,
  TransitionCallbacks,
  TransitionStage,
} from './types'

// Bounded memoization of split class strings. Most consumers feed static
// preset strings (a handful of unique values), but a consumer composing
// className per render could grow this unbounded — match the project-wide
// `evictMapByPercent` pattern used in styler.
const SPLIT_CACHE_LIMIT = 256
const splitCache = new Map<string, string[]>()
const splitClasses = (classes: string): string[] => {
  let cached = splitCache.get(classes)
  if (!cached) {
    cached = classes.split(/\s+/).filter(Boolean)
    if (splitCache.size > SPLIT_CACHE_LIMIT) {
      // Evict oldest ~10% (Map iteration order is insertion order).
      const toDelete = Math.floor(splitCache.size * 0.1)
      let count = 0
      for (const key of splitCache.keys()) {
        if (count >= toDelete) break
        splitCache.delete(key)
        count++
      }
    }
    splitCache.set(classes, cached)
  }
  return cached
}

/** Adds space-separated CSS classes to an element. */
export const addClasses = (el: HTMLElement, classes: string | undefined) => {
  if (!classes) return
  const list = splitClasses(classes)
  if (list.length > 0) el.classList.add(...list)
}

/** Removes space-separated CSS classes from an element. */
export const removeClasses = (el: HTMLElement, classes: string | undefined) => {
  if (!classes) return
  const list = splitClasses(classes)
  if (list.length > 0) el.classList.remove(...list)
}

// Runs `callback` after two animation frames (double-rAF) so the current
// state paints first — required for CSS transitions to trigger. Returns a
// canceller that aborts BOTH frames (fast toggles, StrictMode).
export const nextFrame = (callback: () => void): (() => void) => {
  let cancelled = false
  const outerId = requestAnimationFrame(() => {
    if (cancelled) return
    requestAnimationFrame(() => {
      if (!cancelled) callback()
    })
  })
  return () => {
    cancelled = true
    cancelAnimationFrame(outerId)
  }
}

/** Merges two className strings, filtering undefined/empty. */
export const mergeClassNames = (
  existing: string | undefined,
  additional: string | undefined,
): string | undefined => {
  const parts = [existing, additional].filter(Boolean)
  return parts.length > 0 ? parts.join(' ') : undefined
}

/** Merges two CSSProperties objects, with `b` taking precedence. */
export const mergeStyles = (
  a: CSSProperties | undefined,
  b: CSSProperties | undefined,
): CSSProperties | undefined => {
  if (!a && !b) return undefined
  if (!a) return b
  if (!b) return a
  return { ...a, ...b }
}

export type TransitionConfig = ClassTransitionProps & StyleTransitionProps

type Phase = 'enter' | 'leave'
type Styles = Record<string, string>

// Inline values an in-flight phase overwrote; restored once it settles.
const saved = new WeakMap<HTMLElement, Styles>()

// Starts a phase: snapshots the inline values it will touch, clears the
// opposite phase's classes, applies the start state (skipped when reversing
// an in-flight phase — no flash), flips to "to" next frame. `delay` goes
// AFTER the `transition` shorthand, which resets transition-delay to 0.
const runPhase = (
  el: HTMLElement,
  c: TransitionConfig,
  p: Phase,
  delay?: number,
) => {
  const o = p === 'enter' ? 'leave' : 'enter'
  const s = el.style as unknown as Styles
  const mid = saved.get(el)
  const snap = mid ?? {}
  saved.set(el, snap)
  for (const k of [
    'transition',
    'transitionDelay',
    ...Object.keys({ ...c[`${p}Style`], ...c[`${p}ToStyle`] }),
  ])
    snap[k] ??= s[k] as string

  removeClasses(el, c[o])
  removeClasses(el, c[`${o}From`])
  removeClasses(el, c[`${o}To`])

  addClasses(el, c[p])
  if (!mid) {
    addClasses(el, c[`${p}From`])
    Object.assign(s, c[`${p}Style`])
  }
  if (c[`${p}Transition`]) s.transition = c[`${p}Transition`] as string
  if (delay !== undefined) s.transitionDelay = `${delay}ms`

  return nextFrame(() => {
    removeClasses(el, c[`${p}From`])
    addClasses(el, c[`${p}To`])
    Object.assign(s, c[`${p}ToStyle`])
  })
}

// Cleans up once a stage settles: restores what the phase overwrote.
const applySettled = (el: HTMLElement, c: TransitionConfig, stage: string) => {
  if (stage === 'entered') removeClasses(el, c.enter)
  if (stage === 'entered' || stage === 'hidden') {
    removeClasses(el, c.enterFrom)
    removeClasses(el, c.leaveFrom)
    Object.assign(el.style, saved.get(el))
    saved.delete(el)
  }
}

// Drives the DOM side of a transition stage (layout effect body). Under
// reduced motion a phase completes at once — also when it flips mid-phase.
export const runStage = (
  el: HTMLElement,
  stage: string,
  c: TransitionConfig,
  cb: Partial<TransitionCallbacks>,
  complete: () => void,
  reduced: boolean,
  delay?: number,
) => {
  const p =
    stage === 'entering' ? 'enter' : stage === 'leaving' ? 'leave' : null
  if (p) {
    const P = p === 'enter' ? 'Enter' : 'Leave'
    // reduced motion flipped on mid-phase: on${P} already fired
    if (!reduced || !saved.has(el)) cb[`on${P}`]?.()
    if (!reduced) return runPhase(el, c, p, delay)
    cb[`onAfter${P}`]?.()
    complete()
  }
  applySettled(el, c, stage)
}

// Start-state props for the first (SSR/hydration) render of `appear`.
export const appearProps = (p: Record<string, any>, c: TransitionConfig) => ({
  className: mergeClassNames(
    p.className,
    mergeClassNames(c.enter, c.enterFrom),
  ),
  style: mergeStyles(p.style, c.enterStyle),
})

/** `id` of the animations that slide `.group()` children (see Move). */
export const MOVE_ID = 'kinetic-move'

const inFlight = (s: string) => s === 'entering' || s === 'leaving'

// Collapse height effect body. A reversal (in-flight `prev` stage) starts
// from the current rendered height instead of jumping to 0 / full.
export const runCollapse = (
  w: HTMLElement,
  c: HTMLElement,
  stage: string,
  prev: string,
  t: string,
  cb: Partial<TransitionCallbacks>,
  reduced: boolean,
  settle: (s: TransitionStage) => void,
) => {
  if (!inFlight(stage)) return
  const enter = stage === 'entering'
  const s = w.style
  const P = enter ? 'Enter' : 'Leave'
  if (prev !== stage) cb[`on${P}`]?.()
  if (reduced) {
    s.height = enter ? 'auto' : '0px'
    s.overflow = enter ? '' : 'hidden'
    cb[`onAfter${P}`]?.()
    settle(enter ? 'entered' : 'hidden')
    return
  }
  const full = `${c.scrollHeight}px`
  // Read before touching `transition` (which would cancel the running one)
  const from = inFlight(prev)
    ? `${w.getBoundingClientRect().height}px`
    : enter
      ? '0px'
      : full
  s.transition = 'none'
  s.height = from
  s.overflow = 'hidden'
  void w.offsetHeight // reflow so the start height registers
  s.transition = t
  s.height = enter ? full : '0px'
}

type KeyedEntry<E> = { key: string | number; element: E }

// Inserts leaving entries at their previous position (after the nearest
// surviving predecessor) — moving a leaving node would cancel its exit.
export const mergeLeaving = <E>(
  current: KeyedEntry<E>[],
  leaving: Map<string | number, E>,
  prevOrder: (string | number)[],
): KeyedEntry<E>[] => {
  if (!leaving.size) return current
  const live = new Set(current.map((r) => r.key))
  // anchor key (null = head) -> leaving entries placed right after it
  const after = new Map<string | number | null, KeyedEntry<E>[]>()
  let at: string | number | null = null
  for (const key of prevOrder) {
    if (live.has(key)) at = key
    else if (leaving.has(key)) {
      const list = after.get(at) ?? []
      after.set(at, list)
      list.push({ key, element: leaving.get(key) as E })
    }
  }
  const result = after.get(null) ?? []
  for (const r of current) result.push(r, ...(after.get(r.key) ?? []))
  return result
}

/**
 * Group state: the keyed children plus the removed ones that still animate
 * out. React may discard a render (interrupted or suspended transition), so
 * rendering only reads `c`; the layout effect updates it from what was
 * committed. The effect merges instead of copying the render's `leaving`: an
 * exit that finished between render and commit must not come back.
 */
export const useGroup = (
  children: ReactNode,
  onAfterLeave: (() => void) | undefined,
) => {
  type Key = string | number
  const [, rerender] = useState(0)
  const keyed: KeyedEntry<ReactElement<any>>[] = []
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return
    if (child.key != null) keyed.push({ key: child.key, element: child })
    else warnMissingKey()
  })
  const live = new Map(keyed.map((e) => [e.key, e.element] as const))
  const [c] = useState(() => ({
    live: new Map<Key, ReactElement<any>>(),
    leaving: new Map<Key, ReactElement<any>>(),
    order: [] as Key[],
    // Keys of the first render; the only ones `appear` applies to
    initial: new Set<Key>(live.keys()),
  }))

  const leaving = new Map(c.leaving)
  for (const [key, el] of c.live) if (!live.has(key)) leaving.set(key, el)
  for (const key of live.keys()) leaving.delete(key)
  const entries = mergeLeaving(keyed, leaving, c.order)

  useIsomorphicLayoutEffect(() => {
    for (const [key, el] of c.live)
      if (!live.has(key)) {
        c.leaving.set(key, el)
        // Once removed, a later re-add is a brand-new mount and must animate
        c.initial.delete(key)
      }
    for (const key of live.keys()) c.leaving.delete(key)
    c.live = live
    c.order = entries.map((e) => e.key)
  })

  return entries.map(({ key, element }) => ({
    key,
    element,
    show: live.has(key),
    isInitial: c.initial.has(key),
    onAfterLeave: () => {
      c.leaving.delete(key)
      onAfterLeave?.()
      rerender((n) => n + 1)
    },
  }))
}

// Stagger: `onAfterLeave` fires once every child that actually started
// leaving has finished or was removed (a child added mid-leave never leaves).
// Under reduced motion each child's leave + after-leave run back to back in
// one commit, so the set would empty after the FIRST child: there the check is
// held (`b`) until a microtask after that commit, when every sibling has
// registered. Reset and pruning run in a layout effect: a discarded render
// (see useGroup) must not touch the set.
export const useLeaveTracker = (
  show: boolean,
  keys: unknown[],
  cb: Partial<TransitionCallbacks>,
) => {
  const reduced = useReducedMotion()
  const t = useRef<{ s: Set<unknown>; f?: boolean; b?: object }>({
    s: new Set(),
  }).current
  const done = () => {
    if (!t.s.size && !t.f && !t.b) {
      t.f = true
      cb.onAfterLeave?.()
    }
  }
  useIsomorphicLayoutEffect(() => {
    if (show) {
      t.s.clear()
      t.f = t.b = undefined
    } else if (t.s.size) {
      const live = new Set(keys)
      for (const k of t.s) if (!live.has(k) && t.s.delete(k)) done()
    }
  })
  return (k: unknown) => ({
    onLeave: () => {
      t.s.add(k)
      if (reduced && !t.b) {
        const b = (t.b = {})
        queueMicrotask(() => {
          if (t.b === b) {
            t.b = undefined
            done()
          }
        })
      }
      cb.onLeave?.()
    },
    onAfterLeave: () => {
      t.s.delete(k)
      done()
    },
  })
}

/** Dev-only console warning (stripped from production builds). */
export const devWarn = (msg: string) => {
  if (process.env.NODE_ENV === 'production') return
  // biome-ignore lint/suspicious/noConsole: dev-mode warning
  console.warn(`[kinetic] ${msg}`)
}

let warnedMissingKey = false

/** Dev-only: warns (once) about group children rendered without a `key`. */
export const warnMissingKey = () => {
  if (warnedMissingKey) return
  warnedMissingKey = true
  devWarn('TransitionGroup children need a unique `key`; others are ignored.')
}
