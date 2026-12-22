import { useMergedRef, useReducedMotion } from '@vitus-labs/hooks'
import type { ForwardedRef, ReactElement } from 'react'
import { createElement, useRef } from 'react'
import type { TransitionCallbacks } from '../types'
import { useGroup } from '../utils'
import Move from './Move'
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

const DEFAULT_MOVE = '300ms cubic-bezier(0.2, 0, 0, 1)'

/**
 * Renders children with key-based enter/exit animation (no `show` prop).
 * Children that appear (new key) animate in. Children that disappear
 * (removed key) stay in DOM during leave animation, then unmount.
 * config.tag wraps all children as a container element. The remaining
 * children slide to their new place (config.move).
 */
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

  const reducedMotion = useReducedMotion()
  const box = useRef<HTMLElement>(null)
  const ref = useMergedRef(box, forwardedRef)

  const group = createElement(
    config.tag,
    { ref, ...htmlProps },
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
        enter={config.enter}
        enterFrom={config.enterFrom}
        enterTo={config.enterTo}
        leave={config.leave}
        leaveFrom={config.leaveFrom}
        leaveTo={config.leaveTo}
        onEnter={callbacks.onEnter}
        onAfterEnter={callbacks.onAfterEnter}
        onLeave={callbacks.onLeave}
        onAfterLeave={onAfterLeave}
      >
        {element}
      </TransitionItem>
    )),
  )

  return (
    <Move
      box={box}
      order={entries.map((e) => e.key).join()}
      move={!reducedMotion && (config.move ?? DEFAULT_MOVE)}
    >
      {group}
    </Move>
  )
}

export default GroupRenderer
