// What a component derives from its chain options, computed once and shared by
// every instance: the themes per app theme + mode, and the finished theme per
// combination of styling props (`state="primary" size="md"`). Rendering then
// only looks things up. Sharing also keeps `$rocketstyle` the same object for
// equal combinations, which is what the responsive engine's cache is keyed by.
import { PSEUDO_KEYS, PSEUDO_META_KEYS } from '~/constants'
import type { Configuration } from '~/types/configuration'
import { calculateStylingAttrs, pickStyledAttrs } from '~/utils/attrs'
import { getDimensionsMap } from '~/utils/dimensions'
import {
  getDimensionThemes,
  getTheme,
  getThemeByMode,
  getThemeFromChain,
} from '~/utils/theme'

type Obj = Record<string, any>
type Mode = 'light' | 'dark'

// What to do with a prop, by name. Props without flags are passed on.
// Not passed to the rendered component.
export const OMIT = 1
// Selects a dimension value (`state`, `primary`, …).
export const STYLING = 2
// Part of the pseudo state (`hover`, `disabled`, …).
export const PSEUDO = 4

// Values come from props, so a component can meet any number of them.
const MAX_NODES = 1000
const ARRAY = Symbol('array')

type State = {
  // Finished theme (`$rocketstyle`).
  rocketstyle: Obj
  // Active dimension values.
  rocketstate: Obj
  // `$rocketstate` for the common case: no pseudo state.
  plain: Obj
}

type Node = { next: Map<string, Map<unknown, Node>>; state: State | null }

export type ThemeEntry = {
  dimensions: Obj
  keywords: Obj
  flags: Map<string, number>
  root: Node
  size: number
  baseTheme: Obj
  themes: Obj
}

const createNode = (): Node => ({ next: new Map(), state: null })

const child = (entry: ThemeEntry, node: Node, key: string, value: unknown) => {
  let byValue = node.next.get(key)
  if (!byValue) node.next.set(key, (byValue = new Map()))
  let next = byValue.get(value)
  if (!next) {
    byValue.set(value, (next = createNode()))
    if (++entry.size > MAX_NODES) {
      entry.root = createNode()
      entry.size = 0
    }
  }
  return next
}

// Follows one styling prop towards the state it selects.
export const step = (
  entry: ThemeEntry,
  node: Node,
  key: string,
  value: unknown,
): Node => {
  const type = typeof value
  if (type === 'string' || type === 'number')
    return child(entry, node, key, value)
  if (!Array.isArray(value)) return child(entry, node, key, true)
  let next = child(entry, node, key, ARRAY)
  for (const item of value) next = child(entry, next, key, item)
  return next
}

const createThemeResolver = (options: Configuration) => {
  const {
    passProps = [],
    filterAttrs = [],
    transformKeys,
    useBooleans,
  } = options
  const getStylingAttrs = calculateStylingAttrs({
    multiKeys: options.multiKeys,
    useBooleans,
  })

  // Same for both modes
  const createShared = (theme: Obj) => {
    const themes = getDimensionThemes(theme, options)
    const { keysMap, keywords } = getDimensionsMap({ themes, useBooleans })

    const flags = new Map<string, number>()
    const add = (keys: readonly string[], flag: number) => {
      for (const key of keys) flags.set(key, (flags.get(key) ?? 0) | flag)
    }
    add(Object.keys(keywords), OMIT | STYLING)
    add(PSEUDO_KEYS, OMIT | PSEUDO)
    add(PSEUDO_META_KEYS, PSEUDO)
    add(filterAttrs, OMIT)
    for (const key of passProps) flags.set(key, (flags.get(key) ?? 0) & ~OMIT)
    // handled by the component itself
    for (const key of ['ref', '$rocketstyleRef', 'pseudo']) flags.set(key, OMIT)

    return {
      baseTheme: getThemeFromChain(options.theme, theme),
      themes,
      dimensions: keysMap,
      keywords,
      flags,
    }
  }

  const shared = new WeakMap<object, ReturnType<typeof createShared>>()
  const entries = {
    light: new WeakMap<object, ThemeEntry>(),
    dark: new WeakMap<object, ThemeEntry>(),
  }

  const getEntry = (theme: Obj, mode: Mode): ThemeEntry => {
    let entry = entries[mode].get(theme)
    if (entry) return entry
    let base = shared.get(theme)
    if (!base) shared.set(theme, (base = createShared(theme)))
    entry = {
      ...base,
      baseTheme: getThemeByMode(base.baseTheme, mode),
      themes: getThemeByMode(base.themes, mode),
      root: createNode(),
      size: 0,
    }
    entries[mode].set(theme, entry)
    return entry
  }

  // The state for `props`, whose styling props led to `node`.
  const getState = (
    entry: ThemeEntry,
    node: Node,
    props: Obj,
    theme: Obj,
    mode: Mode,
  ): State => {
    if (node.state) return node.state
    const rocketstate = getStylingAttrs({
      props: pickStyledAttrs(props, entry.keywords),
      dimensions: entry.dimensions,
    })
    // The state is shared, a list in the props belongs to the consumer
    for (const key in rocketstate) {
      const value = rocketstate[key]
      if (Array.isArray(value)) rocketstate[key] = [...value]
    }
    node.state = {
      rocketstate,
      plain: { ...rocketstate, pseudo: {} },
      rocketstyle: getTheme({
        rocketstate,
        themes: entry.themes,
        baseTheme: entry.baseTheme,
        transformKeys,
        appTheme: theme,
        mode,
      }),
    }
    return node.state
  }

  return { getEntry, getState }
}

export default createThemeResolver
