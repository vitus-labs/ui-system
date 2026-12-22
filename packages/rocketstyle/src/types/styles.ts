import type { config } from '@vitus-labs/core'
import type { PseudoState } from './pseudo'
import type { TObj } from './utils'

// biome-ignore lint/suspicious/noEmptyInterface: this is an interface to be extended in consuming projects
export interface StylesDefault {}

// biome-ignore lint/correctness/noUnusedVariables: S kept for backward compatibility
export type Styles<S = unknown> = StylesDefault

export type Css = typeof config.css
export type Style = ReturnType<Css>
export type OptionStyles = ((css: Css) => ReturnType<Css>)[]

/**
 * The theme as `.styles()` sees it: `mode(light, dark)` values are already
 * resolved to one of the two, at any depth.
 */
export type ResolvedTheme<T> = {
  [K in keyof T]: T[K] extends (mode: 'light' | 'dark') => infer R
    ? R
    : T[K] extends Record<string, any>
      ? ResolvedTheme<T[K]>
      : T[K]
}

/**
 * Props available inside `.styles()` interpolation functions.
 *
 * - `$rocketstyle` — computed theme (inferred from `.theme()` chain)
 * - `$rocketstate` — active dimension values + pseudo state
 */
export type RocketStyleInterpolationProps<CSS extends TObj = TObj> = {
  $rocketstyle: ResolvedTheme<CSS>
  $rocketstate: Record<string, string | string[]> & {
    pseudo: Partial<PseudoState>
  }
} & Record<string, any>

/**
 * A tagged-template css function whose interpolation functions
 * receive typed props including `$rocketstyle` and `$rocketstate`.
 *
 * When used via `.styles()`, `CSS` is inferred from the chain's
 * accumulated `.theme()` calls, so both props are typed automatically.
 *
 * `Style` (= `ReturnType<typeof config.css>`) is included so that nested
 * css results — e.g. `${styles({ ... })}` from unistyle — interpolate
 * cleanly without casts.
 */
export type RocketCss<CSS extends TObj = TObj> = (
  strings: TemplateStringsArray,
  ...values: Array<
    | string
    | number
    | boolean
    | null
    | undefined
    | Style
    | ((props: RocketStyleInterpolationProps<CSS>) => any)
    | any[]
  >
) => any

export type StylesCb<CSS extends TObj = TObj> = (
  css: RocketCss<CSS>,
) => ReturnType<Css>
export type StylesCbArray = StylesCb[]
