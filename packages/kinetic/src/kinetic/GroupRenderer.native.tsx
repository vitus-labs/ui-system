import type { ForwardedRef, ReactElement } from 'react'
import { createElement } from 'react'
import type { TransitionCallbacks } from '../types'
import { useGroup } from '../utils'
import TransitionItem from './TransitionItem'
import type { KineticConfig } from './types'

type GroupRendererProps = {
  config: KineticConfig
  htmlProps: Record<string, unknown>
  appear?: boolean
  timeout?: number
  callbacks: Partial<TransitionCallbacks>
  children: ReactElement<any>[]
  forwardedRef: ForwardedRef<unknown>
}

const GroupRenderer = ({
  config,
  htmlProps,
  appear = config.appear ?? false,
  timeout = config.timeout ?? 5000,
  callbacks,
  children,
  forwardedRef,
}: GroupRendererProps) => {
  const entries = useGroup(children, callbacks.onAfterLeave)

  return createElement(
    config.tag,
    { ref: forwardedRef, ...htmlProps },
    ...entries.map(({ key, element, show, isInitial, onAfterLeave }) => (
      <TransitionItem
        key={key}
        show={show}
        appear={isInitial ? appear : true}
        timeout={timeout}
        enterStyle={config.enterStyle}
        enterToStyle={config.enterToStyle}
        enterTransition={config.enterTransition}
        leaveStyle={config.leaveStyle}
        leaveToStyle={config.leaveToStyle}
        leaveTransition={config.leaveTransition}
        onEnter={callbacks.onEnter}
        onAfterEnter={callbacks.onAfterEnter}
        onLeave={callbacks.onLeave}
        onAfterLeave={onAfterLeave}
      >
        {element}
      </TransitionItem>
    )),
  )
}

export default GroupRenderer
