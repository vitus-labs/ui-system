import {
  Children,
  createElement,
  type ForwardedRef,
  isValidElement,
  type ReactElement,
} from 'react'
import type { TransitionCallbacks } from '../types'
import { useLeaveTracker } from '../utils'
import TransitionItem from './TransitionItem'
import type { KineticConfig } from './types'

type StaggerRendererProps = {
  config: KineticConfig
  htmlProps: Record<string, unknown>
  show: boolean
  appear?: boolean
  timeout?: number
  interval?: number
  reverseLeave?: boolean
  callbacks: Partial<TransitionCallbacks>
  children: ReactElement<any>[]
  forwardedRef: ForwardedRef<unknown>
}

const StaggerRenderer = ({
  config,
  htmlProps,
  show,
  appear,
  timeout,
  interval,
  reverseLeave,
  callbacks,
  children,
  forwardedRef,
}: StaggerRendererProps) => {
  const effectiveAppear = appear ?? config.appear ?? false
  const effectiveTimeout = timeout ?? config.timeout ?? 5000
  const effectiveInterval = interval ?? config.interval ?? 50
  const effectiveReverseLeave = reverseLeave ?? config.reverseLeave ?? false

  const childArray = Children.toArray(children).filter(
    isValidElement,
  ) as ReactElement<any>[]
  const keyOf = (child: ReactElement, index: number) => child.key ?? index
  const track = useLeaveTracker(show, childArray.map(keyOf), callbacks)
  const count = childArray.length

  const staggeredChildren = childArray.map((child, index) => {
    const staggerIndex =
      !show && effectiveReverseLeave ? count - 1 - index : index
    const delay = staggerIndex * effectiveInterval

    return (
      <TransitionItem
        key={keyOf(child, index)}
        show={show}
        appear={effectiveAppear}
        timeout={effectiveTimeout + delay}
        delay={delay}
        enterStyle={config.enterStyle}
        enterToStyle={config.enterToStyle}
        enterTransition={config.enterTransition}
        leaveStyle={config.leaveStyle}
        leaveToStyle={config.leaveToStyle}
        leaveTransition={config.leaveTransition}
        onEnter={callbacks.onEnter}
        onAfterEnter={index === count - 1 ? callbacks.onAfterEnter : undefined}
        {...track(keyOf(child, index))}
      >
        {child}
      </TransitionItem>
    )
  })

  return createElement(
    config.tag,
    { ref: forwardedRef, ...htmlProps },
    ...staggeredChildren,
  )
}

export default StaggerRenderer
