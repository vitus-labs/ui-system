import { isEqual } from '@vitus-labs/core'
import { type ComponentType, type FC, useRef } from 'react'
import { jsx } from 'react/jsx-runtime'
import type { Configuration } from '~/types/configuration'
import { calculateChainOptions, removeUndefinedProps } from '~/utils/attrs'

export type AttrsStyleHOC = (
  { attrs, priorityAttrs }: Pick<Configuration, 'attrs' | 'priorityAttrs'>,
  /** Last step on the calculated props. */
  finish?: (props: any) => Record<string, any>,
) => (WrappedComponent: ComponentType<any>) => FC<any>

// The last result with everything it was calculated from
type Memo = {
  ref: unknown
  props: Record<string, any>
  finalProps: Record<string, any>
}

/**
 * Creates the core HOC that computes default props from the `.attrs()` chain.
 *
 * This is always the outermost HOC in the compose chain, so it runs first.
 * It resolves both priority and normal attrs callbacks, then merges them
 * with the consumer's explicit props following this precedence:
 *
 *   priorityAttrs < normalAttrs < explicit props  (last wins)
 *
 * The consumer's `ref` is forwarded as `$attrsRef` through the rest of the
 * HOC chain, since intermediate HOCs may need their own `ref`.
 */
const createAttrsHOC: AttrsStyleHOC = (
  { attrs, priorityAttrs },
  finish = (props) => props,
) => {
  // Pre-build the chain reducers once (not per render).
  const calculateAttrs = calculateChainOptions(attrs)
  const calculatePriorityAttrs = calculateChainOptions(priorityAttrs)
  // Most components never call .attrs() — short-circuit the merge work below.
  const hasAttrs = (attrs?.length ?? 0) > 0
  const hasPriorityAttrs = (priorityAttrs?.length ?? 0) > 0

  const resolveProps = (ref: unknown, props: Record<string, any>) => {
    const filteredProps = removeUndefinedProps(props)
    // 1. Resolve priority attrs (lowest precedence defaults).
    const prioritizedAttrs = hasPriorityAttrs
      ? calculatePriorityAttrs([filteredProps])
      : null
    // 2. Resolve normal attrs — these see priority + explicit props as input.
    const finalAttrs = hasAttrs
      ? calculateAttrs([
          prioritizedAttrs
            ? { ...prioritizedAttrs, ...filteredProps }
            : filteredProps,
        ])
      : null
    // 3. Merge: priority < normal attrs < explicit props (last wins).
    return finish({
      $attrsRef: ref,
      ...prioritizedAttrs,
      ...finalAttrs,
      ...filteredProps,
    })
  }

  const attrsHoc = (WrappedComponent: ComponentType<any>) => {
    const HOC = ({ ref, ...props }: any) => {
      const cache = useRef<Memo | null>(null)
      let memo = cache.current

      // Props are a new object on every render, so compare what is in them.
      // With equal props the wrapped component gets the very same object, and
      // React skips its render.
      if (!memo || memo.ref !== ref || !isEqual(memo.props, props)) {
        memo = { ref, props, finalProps: resolveProps(ref, props) }
        cache.current = memo
      }

      // `jsx` keeps the object, `<X {...finalProps} />` would copy it
      return jsx(WrappedComponent, memo.finalProps)
    }
    return HOC
  }

  return attrsHoc
}

export default createAttrsHOC
