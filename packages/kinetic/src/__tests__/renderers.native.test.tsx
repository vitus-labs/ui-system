/**
 * The renderers behind `.group()` / `.stagger()` on React Native. They had
 * drifted from the web ones: enter/leave callbacks were never passed on, a
 * re-added item did not animate and leaving items moved to the end.
 */
import { act, render } from '@testing-library/react'

// Mock TransitionItem so react-native isn't needed — capture its props instead
type Item = Record<string, any>
let items: Item[] = []
vi.mock('../kinetic/TransitionItem', () => ({
  default: (props: Item) => {
    items.push({ ...props, id: props.children.props.id })
    return null
  },
}))

import GroupRenderer from '../kinetic/GroupRenderer.native'
import StaggerRenderer from '../kinetic/StaggerRenderer.native'

const callbacks = {
  onEnter: vi.fn(),
  onAfterEnter: vi.fn(),
  onLeave: vi.fn(),
  onAfterLeave: vi.fn(),
}
const base = { htmlProps: {}, callbacks, forwardedRef: null }
const nodes = (ids: string[]) => ids.map((id) => <div key={id} id={id} />)
const last = (id: string): Item => {
  const item = items.findLast((i) => i.id === id)
  if (!item) throw new Error(`no item ${id}`)
  return item
}
const ids = () => items.map((i) => i.id)

beforeEach(() => {
  items = []
  vi.clearAllMocks()
})

describe('GroupRenderer.native', () => {
  const ui = (keys: string[]) => (
    <GroupRenderer {...base} config={{ tag: 'div', mode: 'group' } as any}>
      {nodes(keys)}
    </GroupRenderer>
  )

  it('passes every lifecycle callback on', () => {
    render(ui(['a']))
    const { onEnter, onAfterEnter, onLeave } = last('a')
    onEnter()
    onAfterEnter()
    onLeave()
    expect(callbacks.onEnter).toHaveBeenCalledTimes(1)
    expect(callbacks.onAfterEnter).toHaveBeenCalledTimes(1)
    expect(callbacks.onLeave).toHaveBeenCalledTimes(1)
  })

  it('keeps a leaving item in place and drops it once it has left', () => {
    const { rerender } = render(ui(['a', 'b', 'c']))
    items = []
    rerender(ui(['a', 'c']))
    expect(ids()).toEqual(['a', 'b', 'c'])
    expect(last('b').show).toBe(false)
    const { onAfterLeave } = last('b')
    items = []
    act(() => onAfterLeave())
    expect(ids()).toEqual(['a', 'c'])
    expect(callbacks.onAfterLeave).toHaveBeenCalledTimes(1)
  })

  it('animates an initial item that is removed and added again', () => {
    const { rerender } = render(ui(['a', 'b']))
    expect(last('b').appear).toBe(false)
    rerender(ui(['a']))
    act(() => last('b').onAfterLeave())
    rerender(ui(['a', 'b']))
    expect(last('b')).toMatchObject({ show: true, appear: true })
  })
})

describe('StaggerRenderer.native', () => {
  const ui = (show: boolean, keys: string[]) => (
    <StaggerRenderer
      {...base}
      show={show}
      reverseLeave
      config={{ tag: 'div', mode: 'stagger' } as any}
    >
      {nodes(keys)}
    </StaggerRenderer>
  )

  it('fires onAfterLeave once, after the last child has left', () => {
    const { rerender } = render(ui(true, ['a', 'b']))
    rerender(ui(false, ['a', 'b']))
    last('a').onLeave()
    last('b').onLeave()
    // With reverseLeave the first child is the last to finish
    last('a').onAfterLeave()
    expect(callbacks.onAfterLeave).not.toHaveBeenCalled()
    last('b').onAfterLeave()
    expect(callbacks.onAfterLeave).toHaveBeenCalledTimes(1)
    expect(callbacks.onLeave).toHaveBeenCalledTimes(2)
  })

  it('fires onAfterLeave when the remaining child is removed', () => {
    const { rerender } = render(ui(true, ['a', 'b']))
    rerender(ui(false, ['a', 'b']))
    last('a').onLeave()
    last('b').onLeave()
    last('b').onAfterLeave()
    rerender(ui(false, ['b']))
    expect(callbacks.onAfterLeave).toHaveBeenCalledTimes(1)
  })
})
