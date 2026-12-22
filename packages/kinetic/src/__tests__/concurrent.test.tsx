import { act, fireEvent, render, screen } from '@testing-library/react'
import { Suspense, startTransition, use, useState } from 'react'
import { kinetic } from '../index'

// React may throw a render away (a suspended or interrupted transition). A
// component must not have changed its refs in that render. The traces come
// from TLA+ models of useLeaveTracker / GroupRenderer.

const never = new Promise<void>(() => {})
const Suspend = () => {
  use(never)
  return null
}

const preset = {
  enterStyle: { opacity: 0 },
  enterToStyle: { opacity: 1 },
  enterTransition: 'opacity 300ms',
  leaveStyle: { opacity: 1 },
  leaveToStyle: { opacity: 0 },
  leaveTransition: 'opacity 200ms',
}
const List = kinetic('ul').preset(preset).stagger({ interval: 10 })
const Group = kinetic('ul').preset(preset).group()

const end = (id: string) =>
  act(async () => {
    fireEvent.transitionEnd(screen.getByTestId(id))
  })

describe('stagger onAfterLeave', () => {
  const setup = (onAfterLeave: () => void) => {
    let api: {
      setShow: (v: boolean) => void
      suspend: (v: boolean) => void
      setItems: (v: string[]) => void
    }
    const App = () => {
      const [show, setShow] = useState(true)
      const [suspended, suspend] = useState(false)
      const [items, setItems] = useState(['a', 'b'])
      api = { setShow, suspend, setItems }
      return (
        <Suspense fallback="loading">
          <List show={show} onAfterLeave={onAfterLeave}>
            {items.map((id) => (
              <li key={id} data-testid={id} />
            ))}
          </List>
          {suspended && <Suspend />}
        </Suspense>
      )
    }
    render(<App />)
    return api!
  }

  it('is not fired early by a discarded show render', async () => {
    const onAfterLeave = vi.fn()
    const api = setup(onAfterLeave)
    await act(async () => api.setShow(false))
    // Rendered with show=true, suspended, never committed
    await act(async () => {
      startTransition(() => {
        api.setShow(true)
        api.suspend(true)
      })
    })
    await end('a')
    expect(screen.queryByTestId('b')).toBeInTheDocument()
    expect(onAfterLeave).not.toHaveBeenCalled()
    await end('b')
    expect(onAfterLeave).toHaveBeenCalledTimes(1)
  })

  it('fires when the last leaving child is removed from the data', async () => {
    const onAfterLeave = vi.fn()
    const api = setup(onAfterLeave)
    await act(async () => api.setShow(false))
    await end('a')
    await act(async () => api.setItems(['a']))
    expect(onAfterLeave).toHaveBeenCalledTimes(1)
  })

  it('fires once when a removed child was not the last one', async () => {
    const onAfterLeave = vi.fn()
    const api = setup(onAfterLeave)
    await act(async () => api.setShow(false))
    await act(async () => api.setItems(['a']))
    expect(onAfterLeave).not.toHaveBeenCalled()
    await end('a')
    expect(onAfterLeave).toHaveBeenCalledTimes(1)
  })
})

describe('group with discarded renders', () => {
  // Keys of the committed children. A DOM node can point at the fiber of a
  // discarded render, so start from the root's current tree.
  const keysOf = (el: Element): (string | null)[] => {
    const own = Object.keys(el).find((k) => k.startsWith('__reactFiber$'))
    let root = (el as any)[own as string]
    while (root.return) root = root.return
    const find = (fiber: any): any => {
      for (let f = fiber; f; f = f.sibling) {
        if (f.stateNode === el) return f
        const hit = find(f.child)
        if (hit) return hit
      }
    }
    const keys: (string | null)[] = []
    let child = find(root.stateNode.current).child
    for (; child; child = child.sibling) keys.push(child.key)
    return keys
  }

  const setup = () => {
    let api: {
      setItems: (v: string[]) => void
      suspend: (v: boolean) => void
      rerender: () => void
    }
    const App = () => {
      const [items, setItems] = useState(['a', 'b', 'c'])
      const [suspended, suspend] = useState(false)
      const [, tick] = useState(0)
      api = { setItems, suspend, rerender: () => tick((n) => n + 1) }
      return (
        <Suspense fallback="loading">
          <Group data-testid="group">
            {items.map((id) => (
              <li key={id} data-testid={id} />
            ))}
          </Group>
          {suspended && <Suspend />}
        </Suspense>
      )
    }
    render(<App />)
    return api!
  }

  it('does not keep entries that were never committed', async () => {
    const api = setup()
    for (const ghost of ['x', 'y', 'z']) {
      await act(async () => {
        startTransition(() => {
          api.setItems(['a', 'b', 'c', ghost])
          api.suspend(true)
        })
      })
      await act(async () => api.rerender())
    }
    expect(keysOf(screen.getByTestId('group'))).toEqual(['a', 'b', 'c'])
  })

  it('keeps a leaving child in its committed position', async () => {
    const api = setup()
    await act(async () => {
      startTransition(() => {
        api.setItems(['c', 'b', 'a'])
        api.suspend(true)
      })
    })
    await act(async () => {
      api.suspend(false)
      api.setItems(['a', 'c'])
    })
    const order = [...screen.getByTestId('group').children].map(
      (n) => (n as HTMLElement).dataset.testid,
    )
    expect(order).toEqual(['a', 'b', 'c'])
  })
})
