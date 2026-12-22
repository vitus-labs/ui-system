import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { describe, expect, it, vi } from 'vitest'

// Mock Transition so we don't pull in React Native — capture the props the
// native TransitionGroup passes to each child instead. We read the test key
// off the child element's own props since React doesn't expose `key` to
// component props directly.
const transitionInvocations: Array<{
  key: string | number | null | undefined
  onAfterLeave: unknown
}> = []

vi.mock('../Transition', () => ({
  default: (props: any) => {
    const childKey = props.children?.props?.['data-test-key'] ?? null
    transitionInvocations.push({
      key: childKey,
      onAfterLeave: props.onAfterLeave,
    })
    return null
  },
}))

import TransitionGroup from '../TransitionGroup.native'

describe('TransitionGroup.native', () => {
  const child = (k: string): ReactElement<any> => (
    <div key={k} data-test-key={k}>
      {k}
    </div>
  )

  it('keeps a removed child rendered until its onAfterLeave fires', () => {
    transitionInvocations.length = 0
    const onAfterLeave = vi.fn()

    const { rerender } = render(
      <TransitionGroup onAfterLeave={onAfterLeave}>
        {[child('a'), child('b')]}
      </TransitionGroup>,
    )
    expect(transitionInvocations.length).toBe(2)

    // Remove "b" — it should still be rendered until its
    // onAfterLeave callback fires.
    rerender(
      <TransitionGroup onAfterLeave={onAfterLeave}>
        {[child('a')]}
      </TransitionGroup>,
    )

    // Find b's onAfterLeave from the most recent batch and invoke it.
    const last = transitionInvocations.slice(-2)
    const bEntry = last.find((i) => i.key === 'b')
    if (!bEntry) throw new Error('expected a leaving entry for key "b"')
    expect(typeof bEntry.onAfterLeave).toBe('function')

    ;(bEntry.onAfterLeave as () => void)()
    expect(onAfterLeave).toHaveBeenCalledTimes(1)
  })
})
