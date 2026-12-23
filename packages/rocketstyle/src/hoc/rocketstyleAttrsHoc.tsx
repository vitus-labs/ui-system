import { isEqual, render } from '@vitus-labs/core'
import { type ComponentType, type FC, useRef } from 'react'
import { jsx } from 'react/jsx-runtime'
import { useTheme } from '~/hooks'
import type { Configuration } from '~/types/configuration'
import { calculateChainOptions, removeUndefinedProps } from '~/utils/attrs'

export type RocketStyleHOC = ({
  inversed,
  attrs,
  priorityAttrs,
}: Pick<Configuration, 'inversed' | 'attrs' | 'priorityAttrs'>) => (
  WrappedComponent: ComponentType<any>,
) => FC<any>

// The last result with everything it was calculated from
type Memo = {
  ref: unknown
  props: Record<string, any>
  theme: unknown
  mode: unknown
  isDark: unknown
  finalProps: Record<string, any>
}

/**
 * HOC that resolves the `.attrs()` chain before the inner component renders.
 * Evaluates both regular and priority attrs callbacks with the current theme
 * and mode, then merges the results with explicit props (priority attrs are
 * applied first, regular attrs can be overridden by direct props).
 */
const rocketStyleHOC: RocketStyleHOC = ({ inversed, attrs, priorityAttrs }) => {
  const calculateAttrs = calculateChainOptions(attrs)
  const calculatePriorityAttrs = calculateChainOptions(priorityAttrs)
  const hasAttrs = (attrs?.length ?? 0) > 0
  const hasPriorityAttrs = (priorityAttrs?.length ?? 0) > 0

  // No chain (built with .theme()/dimensions only): nothing to calculate, so
  // nothing to cache either. Picked here so the hooks of a render are fixed.
  if (!hasAttrs && !hasPriorityAttrs) {
    return (WrappedComponent) =>
      ({ ref, ...props }: any) => {
        props.$rocketstyleRef = ref
        return jsx(WrappedComponent, props)
      }
  }

  const resolveProps = (
    ref: unknown,
    props: Record<string, any>,
    { theme, ...themeBag }: ReturnType<typeof useTheme>,
  ) => {
    const params = [theme, { render, ...themeBag }]
    const filteredProps = removeUndefinedProps(props)
    const prioritizedAttrs = hasPriorityAttrs
      ? calculatePriorityAttrs([filteredProps, ...params] as any)
      : null
    const finalAttrs = hasAttrs
      ? calculateAttrs([
          prioritizedAttrs
            ? { ...prioritizedAttrs, ...filteredProps }
            : filteredProps,
          ...params,
        ] as any)
      : null
    return {
      $rocketstyleRef: ref,
      ...prioritizedAttrs,
      ...finalAttrs,
      ...filteredProps,
    }
  }

  return (WrappedComponent) => {
    const HOC = ({ ref, ...props }: any) => {
      const context = useTheme({ inversed })
      const { theme, mode, isDark } = context
      const cache = useRef<Memo | null>(null)
      let memo = cache.current

      // Props are a new object on every render, so compare what is in them.
      // With equal props the wrapped component gets the very same object and
      // its `memo` skips the render.
      if (
        !memo ||
        memo.ref !== ref ||
        memo.theme !== theme ||
        memo.mode !== mode ||
        memo.isDark !== isDark ||
        !isEqual(memo.props, props)
      ) {
        const finalProps = resolveProps(ref, props, context)
        memo = { ref, props, theme, mode, isDark, finalProps }
        cache.current = memo
      }

      // `jsx` keeps the object, `<X {...finalProps} />` would copy it
      return jsx(WrappedComponent, memo.finalProps)
    }
    return HOC
  }
}

export default rocketStyleHOC
