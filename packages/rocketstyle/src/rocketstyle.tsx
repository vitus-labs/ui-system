import {
  compose,
  config,
  hoistNonReactStatics,
  mergeRefs,
  pick,
  render,
} from '@vitus-labs/core'
import { type FC, memo } from 'react'
import { jsx } from 'react/jsx-runtime'
import { createThemeResolver, OMIT, PSEUDO, STYLING, step } from '~/cache'
import { CONFIG_KEYS, STYLING_KEYS } from '~/constants'
import createLocalProvider from '~/context/createLocalProvider'
import { useLocalContext } from '~/context/localContext'
import { rocketstyleAttrsHoc } from '~/hoc'
import { useTheme } from '~/hooks'
import type {
  Configuration,
  ExtendedConfiguration,
} from '~/types/configuration'
import type { RocketComponent } from '~/types/rocketComponent'
import type {
  InnerComponentProps,
  RocketStyleComponent,
} from '~/types/rocketstyle'
import type { ThemeModeKeys } from '~/types/theme'
import type { ElementType, TObj } from '~/types/utils'
import { calculateChainOptions } from '~/utils/attrs'
import { chainOptions } from '~/utils/chaining'
import { calculateHocsFuncs } from '~/utils/compose'
import { getDimensionsMap } from '~/utils/dimensions'
import {
  createStaticsChainingEnhancers,
  createStaticsEnhancers,
} from '~/utils/statics'
import { calculateStyles } from '~/utils/styles'
import { getDimensionThemes } from '~/utils/theme'

/**
 * Core rocketstyle component factory. Creates a fully-featured React component
 * that integrates theme management (with light/dark mode support), multi-tier
 * WeakMap caching, dimension-based styling props, pseudo-state detection, and
 * chainable static methods (`.attrs()`, `.theme()`, `.styles()`, `.config()`, etc.).
 * @module rocketstyle
 */

const noParentState = (_consumer: unknown): undefined => undefined

// --------------------------------------------------------
// cloneAndEnhance
// helper function which allows function chaining
// always returns rocketComponent with static functions
// assigned
// --------------------------------------------------------
type CloneAndEnhance = (
  defaultOpts: Configuration,
  opts: Partial<ExtendedConfiguration>,
) => ReturnType<typeof rocketComponent>

// What `createStyledComponent` depends on
const STYLED_KEYS = ['component', 'styled', 'styles'] as const

/**
 * Clones the current configuration and merges new options, returning a fresh
 * rocketComponent.
 *
 * Component-swap reset: when `opts.component` is set AND differs from the
 * current `defaultOpts.component`, the prior `attrs`, `priorityAttrs`, and
 * `compose` chains are dropped — they were tailored to the previous
 * component's prop shape, and applying them to a different component
 * silently leaks invalid props through to the DOM (e.g. `disabled` on an
 * `<a>`). Callers who want to preserve them must re-chain explicitly:
 *
 *   const NewBtn = Button.config({ component: 'a' }).attrs(sharedAttrs)
 */
const cloneAndEnhance: CloneAndEnhance = (defaultOpts, opts) => {
  // Every call in a chain comes here, so only what `opts` brings is new. The
  // rest is shared with the previous step: options are never mutated.
  const result: Record<string, any> = { ...defaultOpts }

  if (opts.component != null && opts.component !== defaultOpts.component) {
    result.attrs = []
    result.priorityAttrs = []
    result.filterAttrs = []
    result.compose = {}
  }

  for (const key of CONFIG_KEYS) {
    if (opts[key] !== undefined) result[key] = opts[key]
  }
  for (const key in opts) {
    if (
      key === 'attrs' ||
      key === 'priorityAttrs' ||
      STYLING_KEYS.includes(key as (typeof STYLING_KEYS)[number]) ||
      defaultOpts.dimensionKeys.includes(key as never)
    )
      result[key] = chainOptions(opts[key], result[key])
  }
  if (opts.filterAttrs)
    result.filterAttrs = [...(result.filterAttrs ?? []), ...opts.filterAttrs]
  if (opts.statics) result.statics = { ...result.statics, ...opts.statics }
  if (opts.compose) result.compose = { ...result.compose, ...opts.compose }

  // Most steps change nothing about the styled component: keep it
  if (STYLED_KEYS.some((key) => result[key] !== defaultOpts[key]))
    result.styledComponent = undefined

  return rocketComponent(result as Parameters<typeof rocketComponent>[0])
}

// Static rules enter the sheet here, so their order is the order in which
// components are defined: styles defined later win over the ones they extend.
// `boost` doubles the class selector (.vl-abc.vl-abc), so these styles always
// override the ones of an inner library component.
const createStyledComponent = ({
  component,
  styled,
  styles,
}: Configuration & { component: any }): ElementType =>
  (component.IS_ROCKETSTYLE ?? styled !== true)
    ? component
    : config.styled(component, { boost: true })`
          ${calculateStyles(styles)};
        `

// --------------------------------------------------------
// styleComponent
// helper function which allows function chaining
// always returns a valid React component with static functions
// assigned, so it can be even rendered as a valid component
// or styles can be extended via its statics
// --------------------------------------------------------
/**
 * Builds what a component renders: theme lookups and HOCs around the styled
 * component. Runs on the first render, not when the component is defined: every
 * call in a chain defines a component, and only the last one is ever rendered.
 */
const createImplementation = (
  options: Configuration,
  componentName: string,
): FC<any> => {
  // --------------------------------------------------------
  // COMPONENT - Final component to be rendered
  // --------------------------------------------------------
  const RenderComponent: ElementType = options.provider
    ? createLocalProvider(options.styledComponent)
    : options.styledComponent

  // --------------------------------------------------------
  // THEME - calculated once per theme, mode and combination of styling props
  // --------------------------------------------------------
  const { getEntry, getState } = createThemeResolver(options)

  // Without a consumer the parent's pseudo state is not used, so don't
  // subscribe to it: every hover would re-render the component. Fixed per
  // component, the order of hooks never changes.
  const useParentState = options.consumer ? useLocalContext : noParentState

  // --------------------------------------------------------
  // COMPOSE - high-order components
  // --------------------------------------------------------
  const hocsFuncs = [
    rocketstyleAttrsHoc(options),
    ...calculateHocsFuncs(options.compose),
  ]

  // --------------------------------------------------------
  // ENHANCED COMPONENT (returned component)
  // --------------------------------------------------------
  // .attrs() chaining option is calculated in HOC and passed as props already
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: hot path — one walk over the props instead of one per step
  const EnhancedComponent = (allProps: InnerComponentProps) => {
    // --------------------------------------------------
    // handle refs
    // (1) one is passed from inner HOC - $rocketstyleRef
    // (2) second one is used to be used directly (e.g. inside hocs)
    // --------------------------------------------------
    const ref = mergeRefs(allProps.$rocketstyleRef, allProps.ref)

    // --------------------------------------------------
    // hover - focus - pressed state passed via context from parent component
    // --------------------------------------------------
    const parentState = useParentState(options.consumer)

    // --------------------------------------------------
    // general theme and theme mode dark / light passed in context
    // --------------------------------------------------
    const { theme, mode } = useTheme(options)
    const entry = getEntry(theme, mode)

    // --------------------------------------------------
    // One walk over the props (merged styling from context first, then what is
    // passed to the component, `.attrs()` included). It
    // (1) passes on everything but styling props,
    // (2) collects the pseudo state (never from context: it has its own), and
    // (3) finds the state the styling props select.
    // --------------------------------------------------
    const props: Record<string, any> = parentState
      ? { ...parentState, ...allProps }
      : allProps
    const finalProps: Record<string, any> = {}
    let pseudo: Record<string, any> | undefined = props.pseudo
    let ownPseudo: Record<string, any> | undefined
    let node = entry.root

    for (const key in props) {
      const value = props[key]
      const flags = entry.flags.get(key)
      if (flags === undefined) {
        finalProps[key] = value
        continue
      }
      if (flags & STYLING && value) node = step(entry, node, key, value)
      if (flags & PSEUDO && (!parentState || Object.hasOwn(allProps, key))) {
        ownPseudo ??= {}
        ownPseudo[key] = value
      }
      if (!(flags & OMIT)) finalProps[key] = value
    }
    if (ownPseudo) pseudo = { ...pseudo, ...ownPseudo }

    const { rocketstyle, rocketstate, plain } = getState(
      entry,
      node,
      props,
      theme,
      mode,
    )

    // --------------------------------------------------
    // state props passed to styled component only, therefore the `$` symbol
    // --------------------------------------------------
    const finalRocketstate = pseudo ? { ...rocketstate, pseudo } : plain
    if (ref) finalProps.ref = ref
    finalProps.$rocketstyle = rocketstyle
    finalProps.$rocketstate = finalRocketstate

    // all the development stuff injected
    if (process.env.NODE_ENV !== 'production') {
      finalProps['data-rocketstyle'] = componentName

      if (options.DEBUG) {
        const debugPayload = {
          component: componentName,
          rocketstate: finalRocketstate,
          rocketstyle,
          dimensions: entry.dimensions,
          mode,
          reservedPropNames: Object.keys(entry.keywords),
          filteredAttrs: options.filterAttrs,
        }

        // biome-ignore lint/suspicious/noConsole: debug logging controlled by DEBUG option
        console.debug(`[rocketstyle] ${componentName} render:`, debugPayload)
      }
    }

    // `jsx` takes the object as it is, `<X {...finalProps} />` would copy it
    return jsx(RenderComponent as ElementType, finalProps)
  }

  // Memoized: the attrs HOC passes the same props object on as long as they are
  // equal, so nothing below it renders again.
  return compose(...hocsFuncs)(
    memo(EnhancedComponent) as unknown as typeof EnhancedComponent,
  )
}

/**
 * Builds the component users get: renders the implementation above and carries
 * the chainable static methods.
 */
// @ts-expect-error — `RocketComponent` is mutually recursive with the chain
// methods built up by `cloneAndEnhance`. The impl returns the right runtime
// shape but TS can't prove the structural equality of the recursive generics.
const rocketComponent: RocketComponent = (opts) => {
  const options: Configuration<any> = opts.styledComponent
    ? opts
    : { ...opts, styledComponent: createStyledComponent(opts) }
  const componentName =
    options.name ?? options.component.displayName ?? options.component.name

  // The outermost HOC is a plain function component, so it can be called
  // directly: no layer in between, and its hooks never change.
  let Implementation: FC<any> | undefined
  const RocketComponent = ((props: Record<string, any>) => {
    Implementation ??= createImplementation(options, componentName)
    return Implementation(props)
  }) as unknown as RocketStyleComponent

  RocketComponent.IS_ROCKETSTYLE = true
  RocketComponent.displayName = componentName

  hoistNonReactStatics(RocketComponent as any, options.component)

  // ------------------------------------------------------
  // enhance for chaining methods
  // ------------------------------------------------------
  createStaticsChainingEnhancers({
    context: RocketComponent,
    dimensionKeys: options.dimensionKeys,
    func: cloneAndEnhance,
    options,
  })

  RocketComponent.meta = {}

  // ------------------------------------------------------
  // enhance for statics
  // ------------------------------------------------------
  createStaticsEnhancers({
    context: RocketComponent.meta,
    options: options.statics,
  })

  // Object.assign bypasses strict property-level type checking — the chain
  // method implementations can't express the interface's conditional generic
  // return types at the implementation level. The per-parameter input types,
  // however, can be precise — they mirror the public `RocketStyleComponent`
  // interface and forward through `cloneAndEnhance` unchanged.
  Object.assign(RocketComponent, {
    attrs: (
      attrs: ExtendedConfiguration['attrs'],
      { priority, filter }: { priority?: boolean; filter?: string[] } = {},
    ) => {
      const result: Partial<ExtendedConfiguration> = {}

      if (filter) {
        result.filterAttrs = filter
      }

      if (priority) {
        result.priorityAttrs = attrs

        return cloneAndEnhance(options, result)
      }

      result.attrs = attrs

      return cloneAndEnhance(options, result)
    },

    config: (
      opts: Partial<{
        name: string
        component: ElementType
        provider: boolean
        DEBUG: boolean
        inversed: boolean
        passProps: string[]
      }> = {},
    ) => {
      const result = pick(opts, CONFIG_KEYS) as Partial<ExtendedConfiguration>

      return cloneAndEnhance(options, result)
    },

    // .theme(), .styles(), .compose() are attached dynamically by
    // createStaticsChainingEnhancers above (driven by STATIC_KEYS) — don't
    // duplicate them here or they'd shadow the dynamically-attached ones.

    statics: (opts: TObj) => cloneAndEnhance(options, { statics: opts }),

    getStaticDimensions: (theme: TObj) => {
      const themes = getDimensionThemes(theme, options)

      const { keysMap, keywords } = getDimensionsMap({
        themes,
        useBooleans: options.useBooleans,
      })

      return {
        dimensions: keysMap,
        keywords,
        useBooleans: options.useBooleans,
        multiKeys: options.multiKeys,
      }
    },

    // Mirrors the HOC merge order: priorityAttrs < attrs (attrs callbacks see
    // the priority attrs merged under the passed props).
    getDefaultAttrs: (props: TObj, theme: TObj, mode: ThemeModeKeys) => {
      const themeBag = {
        render,
        mode,
        isDark: mode === 'dark',
        isLight: mode === 'light',
      }
      if (!options.priorityAttrs?.length) {
        return calculateChainOptions(options.attrs)([props, theme, themeBag])
      }
      const prioritized = calculateChainOptions(options.priorityAttrs)([
        props,
        theme,
        themeBag,
      ])
      return {
        ...prioritized,
        ...calculateChainOptions(options.attrs)([
          { ...prioritized, ...props },
          theme,
          themeBag,
        ]),
      }
    },
  })

  return RocketComponent
}

export default rocketComponent
