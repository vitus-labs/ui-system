import { Children, isValidElement, type ReactElement } from 'react'
import Transition from './Transition'
import type { StaggerProps } from './types'
import { useLeaveTracker } from './utils'

const Stagger = ({
  show,
  interval = 50,
  reverseLeave = false,
  appear = false,
  timeout,
  children,
  onAfterEnter,
  onAfterLeave,
  ...transitionProps
}: StaggerProps) => {
  const childArray = Children.toArray(children).filter(
    isValidElement,
  ) as ReactElement<any>[]
  const keyOf = (child: ReactElement, index: number) => child.key ?? index
  const track = useLeaveTracker(show, childArray.map(keyOf), {
    onLeave: transitionProps.onLeave,
    onAfterLeave,
  })
  const count = childArray.length

  return (
    <>
      {childArray.map((child, index) => {
        const staggerIndex = !show && reverseLeave ? count - 1 - index : index
        const delay = staggerIndex * interval

        return (
          <Transition
            key={keyOf(child, index)}
            show={show}
            appear={appear}
            timeout={timeout}
            delay={delay}
            {...transitionProps}
            onAfterEnter={index === count - 1 ? onAfterEnter : undefined}
            {...track(keyOf(child, index))}
          >
            {child}
          </Transition>
        )
      })}
    </>
  )
}

export default Stagger
