/**
 * What must stay the same while Element and Overlay share work between
 * instances and skip hooks (2026-12 performance work).
 */
import { act, render, screen } from '@testing-library/react'
import {
  createRef,
  type RefObject,
  Suspense,
  startTransition,
  use,
  useLayoutEffect,
  useState,
} from 'react'
import { renderToString } from 'react-dom/server'
import Element from '../Element'
import Overlay from '../Overlay'
import Text from '../Text'

describe('Element', () => {
  it('shows a 0 in an otherwise empty slot', () => {
    const text = (props: any) =>
      render(<Element {...props}>Label</Element>).container.textContent
    expect(text({ afterContent: 0 })).toBe('Label0')
    expect(text({ beforeContent: 0 })).toBe('0Label')
    expect(text({ beforeContent: '', afterContent: null })).toBe('Label')
  })

  it('keeps the ref attached when a slot comes and goes', () => {
    const calls: unknown[] = []
    const callback = (node: unknown) => {
      calls.push(node && 'node')
    }
    const seen: unknown[] = []
    const Child = ({ on, of }: { on: boolean; of: RefObject<any> }) => {
      // biome-ignore lint/correctness/useExhaustiveDependencies: runs in the commit that toggles
      useLayoutEffect(() => {
        seen.push(of.current && 'node')
      }, [on, of])
      return null
    }
    const object = createRef<HTMLElement>()
    const App = ({ on }: { on: boolean }) => (
      <>
        {[callback, object].map((ref, i) => (
          <Element
            key={['callback', 'object'][i]}
            ref={ref}
            equalBeforeAfter
            beforeContent={<b>b</b>}
            afterContent={on ? <b>a</b> : undefined}
          >
            x
          </Element>
        ))}
        <Child on={on} of={object} />
      </>
    )
    const { rerender } = render(<App on={false} />)
    rerender(<App on />)
    rerender(<App on={false} />)
    expect(calls).toEqual(['node'])
    expect(seen).toEqual(['node', 'node', 'node'])
  })

  // A callback can read more than its arguments, e.g. the tenant of a request
  it.each([
    ['css', Element, (css: any) => ({ css })],
    [
      'contentCss',
      Element,
      (contentCss: any) => ({ contentCss, beforeContent: 'b' }),
    ],
    ['css of Text', Text, (css: any) => ({ css })],
  ])('runs a %s callback for every element', (_, Component: any, props) => {
    let color = 'red'
    const callback = (css: any) => css`color: ${color};`
    const html = () =>
      renderToString(<Component {...props(callback)}>x</Component>)
    const colorOf = (markup: string) => {
      const el = document.createElement('div')
      el.innerHTML = markup
      document.body.append(el)
      const colors = [...el.querySelectorAll('*')].map(
        (node) => getComputedStyle(node).color,
      )
      el.remove()
      return colors
    }
    render(<Component {...props(callback)}>x</Component>)
    expect(colorOf(html())).toContain('rgb(255, 0, 0)')
    color = 'blue'
    render(<Component {...props(callback)}>x</Component>)
    expect(colorOf(html())).toContain('rgb(0, 0, 255)')
  })
})

describe('Overlay', () => {
  let triggerTop = 0

  beforeEach(() => {
    triggerTop = 100
    vi.spyOn(
      window.Element.prototype,
      'getBoundingClientRect',
    ).mockImplementation(function (this: HTMLElement) {
      return (
        this.id === 'trigger'
          ? {
              left: 10,
              right: 60,
              top: triggerTop,
              bottom: triggerTop + 20,
              width: 50,
              height: 20,
            }
          : { left: 0, right: 100, top: 0, bottom: 50, width: 100, height: 50 }
      ) as DOMRect
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  const Example = (props: any) => (
    <Overlay
      isOpen
      {...props}
      trigger={
        <button type="button" id="trigger">
          t
        </button>
      }
    >
      <div data-testid="content">c</div>
    </Overlay>
  )
  const top = () => screen.getByTestId('content').style.top

  it('ignores a render that React has thrown away', async () => {
    triggerTop = 300
    const frames: FrameRequestCallback[] = []
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((frame) =>
      frames.push(frame),
    )
    const never = new Promise<string>(() => undefined)
    const Wait = ({ on }: { on: boolean }) => (on ? use(never) : null)
    let flip: () => void = () => undefined
    const App = () => {
      const [align, setAlign] = useState('bottom')
      flip = () => startTransition(() => setAlign('top'))
      return (
        <Suspense>
          <Example align={align} />
          <Wait on={align === 'top'} />
        </Suspense>
      )
    }
    await act(async () => {
      render(<App />)
    })
    expect(top()).toBe('20rem')
    await act(async () => flip())
    act(() => {
      for (const frame of frames.splice(0)) frame(0)
    })
    expect(top()).toBe('20rem')
  })

  it.each([
    ['closeOn', () => ({ closeOn: 'clickOnTrigger' })],
    [
      'parentContainer',
      () => ({ parentContainer: document.createElement('div') }),
    ],
  ])('still follows a scroll when %s changes', (_, change) => {
    vi.useFakeTimers()
    const { rerender } = render(<Example />)
    act(() => {
      vi.advanceTimersByTime(50)
    })
    const scroll = () =>
      act(() => void window.dispatchEvent(new Event('scroll')))
    scroll()
    triggerTop = 300
    scroll()
    rerender(<Example {...change()} />)
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(top()).toBe('20rem')
  })

  it('drops a waiting scroll when it closes', () => {
    vi.useFakeTimers()
    const { unmount } = render(<Example />)
    act(() => void window.dispatchEvent(new Event('scroll')))
    act(() => void window.dispatchEvent(new Event('scroll')))
    const before = vi.getTimerCount()
    unmount()
    expect(vi.getTimerCount()).toBeLessThan(before)
  })
})
