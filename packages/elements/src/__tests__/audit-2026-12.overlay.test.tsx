import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from '@testing-library/react'
// Both packages lock / trap the same document, so they are tested together
import {
  useFocusTrap as useHooksFocusTrap,
  useScrollLock as useHooksScrollLock,
} from '@vitus-labs/hooks'
import { breakpoints, Provider } from '@vitus-labs/unistyle'
import { type ReactNode, useRef } from 'react'
import OverlayComponent from '../Overlay/component'
import useOverlayFocusTrap from '../Overlay/useFocusTrap'
import useOverlayScrollLock from '../Overlay/useScrollLock'

const wrapper = ({ children }: { children: ReactNode }) => (
  <Provider theme={breakpoints}>{children}</Provider>
)

describe('scroll lock shared by hooks and Overlay', () => {
  const both = () =>
    renderHook(
      ({ drawer, modal }) => {
        useHooksScrollLock(drawer)
        useOverlayScrollLock(modal)
      },
      { initialProps: { drawer: false, modal: false } },
    )

  it('stays locked while either is open and is restored at the end', () => {
    document.body.style.overflow = 'auto'
    const { rerender } = both()
    rerender({ drawer: true, modal: false })
    rerender({ drawer: true, modal: true })
    rerender({ drawer: false, modal: true })
    expect(document.body.style.overflow).toBe('hidden')
    rerender({ drawer: false, modal: false })
    expect(document.body.style.overflow).toBe('auto')
    document.body.style.overflow = ''
  })
})

describe('focus traps shared by hooks and Overlay', () => {
  const Trap = ({
    id,
    on,
    use,
  }: {
    id: string
    on: boolean
    use: typeof useOverlayFocusTrap
  }) => {
    const ref = useRef<HTMLDivElement>(null)
    use(ref, on)
    return (
      <div ref={ref}>
        <button type="button">{`${id}-first`}</button>
        <button type="button">{`${id}-last`}</button>
      </div>
    )
  }

  it.each([
    [
      'hooks trap outside, Overlay modal inside',
      useHooksFocusTrap,
      useOverlayFocusTrap,
    ],
    [
      'Overlay modal outside, hooks trap inside',
      useOverlayFocusTrap,
      useHooksFocusTrap,
    ],
    ['two Overlay modals', useOverlayFocusTrap, useOverlayFocusTrap],
  ])('%s', (_, outerTrap, innerTrap) => {
    const Both = ({ outer, inner }: { outer: boolean; inner: boolean }) => (
      <>
        <button type="button">opener</button>
        <Trap id="outer" on={outer} use={outerTrap} />
        <Trap id="inner" on={inner} use={innerTrap} />
      </>
    )
    const { rerender } = render(<Both outer={false} inner={false} />)
    screen.getByText('opener').focus()
    rerender(<Both outer inner={false} />)
    rerender(<Both outer inner />)
    fireEvent.keyDown(document.activeElement as Element, {
      key: 'Tab',
      shiftKey: true,
    })
    expect(screen.getByText('inner-last')).toHaveFocus()
    rerender(<Both outer={false} inner />)
    expect(screen.getByText('inner-last')).toHaveFocus()
    rerender(<Both outer={false} inner={false} />)
    expect(screen.getByText('opener')).toHaveFocus()
  })
})

describe('hover overlay when the pointer leaves before React commits', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  const hover = (props = {}) =>
    render(
      <OverlayComponent
        openOn="hover"
        closeOn="hover"
        trigger={<button type="button">trigger</button>}
        {...props}
      >
        <div data-testid="content" />
      </OverlayComponent>,
      { wrapper },
    )

  it('does not stay open', () => {
    hover()
    const trigger = screen.getByText('trigger')
    act(() => {
      trigger.dispatchEvent(new MouseEvent('mouseenter'))
      trigger.dispatchEvent(new MouseEvent('mouseleave'))
    })
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.queryByTestId('content')).not.toBeInTheDocument()
  })

  it('leaves an overlay that was opened by isOpen alone', () => {
    hover({ isOpen: true })
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.getByTestId('content')).toBeInTheDocument()
  })
})

describe('Overlay alignment on open', () => {
  afterEach(() => vi.restoreAllMocks())

  it('measures the content once it is out of the flow', () => {
    // In the flow a block is as wide as its container; positioned, it shrinks
    // to its content. jsdom has no layout, so the rects are given here.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        if (this.dataset.testid === 'content') {
          return new DOMRect(0, 0, this.style.position ? 100 : 1000, 50)
        }
        return new DOMRect(300, 200, 40, 40)
      },
    )
    const aligns: string[] = []
    const Content = ({ alignX, ref }: any) => {
      aligns.push(alignX)
      return <div ref={ref} data-testid="content" />
    }
    render(
      <OverlayComponent trigger={<button type="button">trigger</button>}>
        {Content}
      </OverlayComponent>,
      { wrapper },
    )
    fireEvent.click(screen.getByText('trigger'))
    expect(screen.getByTestId('content').style.position).toBe('fixed')
    expect(new Set(aligns)).toEqual(new Set(['left']))
  })
})
