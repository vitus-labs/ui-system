import type { CSSProperties } from 'react'
import { type Animated, Easing } from 'react-native'
import {
  getPrimaryTransitionConfig,
  parseTransformString,
  TRANSFORM_IDENTITY,
} from './nativeParsers'

export { parseTransformString } from './nativeParsers'

// ─── Easing mapping ─────────────────────────────────────────────────

const EASING_MAP: Record<string, (t: number) => number> = {
  linear: Easing.linear,
  ease: Easing.ease,
  'ease-in': Easing.in(Easing.ease),
  'ease-out': Easing.out(Easing.ease),
  'ease-in-out': Easing.inOut(Easing.ease),
}

// `linear(0, 0.4, …, 1)`: evenly spaced points, as `spring()` writes them
const throughPoints =
  (points: number[]) =>
  (t: number): number => {
    const at = Math.min(Math.max(t, 0), 1) * (points.length - 1)
    const i = Math.floor(at)
    const from = points[i] as number
    return from + ((points[i + 1] ?? from) - from) * (at - i)
  }

const toEasing = (name: string): ((t: number) => number) => {
  const [fn, args] = name.split('(')
  if (args) {
    const numbers = args.split(',').map((n) => Number.parseFloat(n))
    return fn === 'linear'
      ? throughPoints(numbers)
      : Easing.bezier(...(numbers as [number, number, number, number]))
  }
  // The `?? Easing.ease` fallback is unreachable in practice: the only
  // caller is `getPrimaryTransition`, and `getPrimaryTransitionConfig`
  // only ever yields an `easingName` from the recognised set (or the
  // 'ease' default) — all of which are keys of EASING_MAP. Kept as a
  // defensive guard for direct/future callers.
  /* v8 ignore next */
  return EASING_MAP[name] ?? Easing.ease
}

/**
 * Extracts the primary duration/easing from a transition string,
 * returning a resolved RN Easing function.
 */
export const getPrimaryTransition = (
  transition: string | undefined,
): { duration: number; easing: (t: number) => number } => {
  const { duration, easingName } = getPrimaryTransitionConfig(transition)
  return { duration, easing: toEasing(easingName) }
}

// ─── Animated style building ─────────────────────────────────────────

type AnimatableStyle = {
  opacity?: number
  transform?: string
  [key: string]: string | number | undefined
}

/**
 * Builds an animated style object that interpolates between `from` and `to`
 * styles based on a single progress `Animated.Value` (0→1).
 */
export const buildAnimatedStyle = (
  progress: Animated.Value,
  from: AnimatableStyle | undefined,
  to: AnimatableStyle | undefined,
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: handles 4 input shape combinations × transform vs. regular style branches — splitting just shifts complexity to a dispatcher
): Record<string, any> => {
  if (!from && !to) return {}

  const style: Record<string, any> = {}
  const fromStyle = from || {}
  const toStyle = to || {}

  const keys = new Set([...Object.keys(fromStyle), ...Object.keys(toStyle)])
  const transforms: Record<string, any>[] = []

  for (const key of keys) {
    if (key === 'transform') {
      const fromTransforms = parseTransformString(
        (fromStyle.transform as string) || '',
      )
      const toTransforms = parseTransformString(
        (toStyle.transform as string) || '',
      )

      // Index by type once (O(n)) so the per-type loop below is O(1)
      // lookups instead of O(n·m) repeated `.find()` scans. `.find()`
      // returns the FIRST match, so we keep the first occurrence per
      // type (skip if already set) to preserve exact prior semantics
      // when a transform string repeats a type.
      const fromByType = new Map<string, number>()
      for (const t of fromTransforms)
        if (!fromByType.has(t.type)) fromByType.set(t.type, t.value)
      const toByType = new Map<string, number>()
      for (const t of toTransforms)
        if (!toByType.has(t.type)) toByType.set(t.type, t.value)

      const types = new Set([...fromByType.keys(), ...toByType.keys()])

      for (const type of types) {
        const fromVal = fromByType.get(type) ?? TRANSFORM_IDENTITY[type] ?? 0
        const toVal = toByType.get(type) ?? TRANSFORM_IDENTITY[type] ?? 0

        if (fromVal === toVal) {
          transforms.push({ [type]: fromVal })
        } else {
          transforms.push({
            [type]: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [fromVal, toVal],
            }),
          })
        }
      }
      continue
    }

    const fromVal = fromStyle[key]
    const toVal = toStyle[key]

    if (typeof fromVal === 'number' && typeof toVal === 'number') {
      if (fromVal === toVal) {
        style[key] = fromVal
      } else {
        style[key] = progress.interpolate({
          inputRange: [0, 1],
          outputRange: [fromVal, toVal],
        })
      }
    } else if (fromVal !== undefined) {
      style[key] = fromVal
    } else if (toVal !== undefined) {
      style[key] = toVal
    }
  }

  if (transforms.length > 0) {
    style.transform = transforms
  }

  return style
}

/** No-op replacements for web-only utilities */
export const mergeStyles = (
  a: CSSProperties | undefined,
  b: CSSProperties | undefined,
): CSSProperties | undefined => {
  if (!a && !b) return undefined
  if (!a) return b
  if (!b) return a
  return { ...a, ...b }
}
