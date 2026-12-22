import type { ReactElement } from 'react'
import Transition from './Transition'
import type {
  ClassTransitionProps,
  StyleTransitionProps,
  TransitionCallbacks,
} from './types'
import { useGroup } from './utils'

export type TransitionGroupProps = ClassTransitionProps &
  StyleTransitionProps &
  TransitionCallbacks & {
    appear?: boolean
    timeout?: number
    children: ReactElement<any>[]
  }

const TransitionGroup = ({
  children,
  appear = false,
  timeout,
  onAfterLeave: onGroupAfterLeave,
  ...transitionProps
}: TransitionGroupProps) =>
  useGroup(children, onGroupAfterLeave).map(
    ({ key, element, show, isInitial, onAfterLeave }) => (
      <Transition
        key={key}
        show={show}
        // New children (not in initial render) must appear with animation
        appear={isInitial ? appear : true}
        timeout={timeout}
        {...transitionProps}
        onAfterLeave={onAfterLeave}
      >
        {element}
      </Transition>
    ),
  )

export default TransitionGroup
