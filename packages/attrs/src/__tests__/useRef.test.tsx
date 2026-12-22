import { render, renderHook } from '@testing-library/react'
import useAttrsStyleRef from '../hooks/useRef'
import { attrs } from '../index'

describe('useAttrsStyleRef', () => {
  // Rendered through React, which decides when refs attach and detach
  const Probe = (props: { tag?: 'div' | 'button'; own?: any; hoc?: any }) => {
    const ref = useAttrsStyleRef({ $attrsRef: props.own, ref: props.hoc })
    const Tag = props.tag ?? 'div'
    return <Tag ref={ref as any} />
  }

  it('delivers the node to both forwarded refs, also after a remount', () => {
    const own = { current: null as Element | null }
    const hoc = vi.fn()
    const { container, rerender, unmount } = render(
      <Probe own={own} hoc={hoc} />,
    )
    expect(own.current).toBe(container.firstChild)
    expect(hoc).toHaveBeenLastCalledWith(container.firstChild)
    rerender(<Probe tag="button" own={own} hoc={hoc} />)
    expect(own.current?.tagName).toBe('BUTTON')
    expect(hoc).toHaveBeenLastCalledWith(container.firstChild)
    unmount()
    expect(own.current).toBeNull()
    expect(hoc).toHaveBeenLastCalledWith(null)
  })

  it.each([
    ['alone', undefined],
    ['next to a ref from a composed HOC', { current: null }],
  ])('runs the cleanup of a React 19 ref callback %s', (_, hoc) => {
    const cleanup = vi.fn()
    const own = vi.fn(() => cleanup)
    const { unmount } = render(<Probe own={own} hoc={hoc} />)
    expect(own).toHaveBeenCalledTimes(1)
    unmount()
    expect(cleanup).toHaveBeenCalledTimes(1)
    expect(own).toHaveBeenCalledTimes(1)
  })

  it('passes a single ref through without wrapping it', () => {
    const own = vi.fn()
    const { result } = renderHook(() =>
      useAttrsStyleRef({ $attrsRef: own, ref: undefined }),
    )
    expect(result.current).toBe(own)
  })
})

it('attrs components run the cleanup of a ref callback', () => {
  const Button = attrs({ name: 'Button', component: 'button' as any })
  const cleanup = vi.fn()
  const { unmount } = render(<Button ref={(() => cleanup) as any} />)
  unmount()
  expect(cleanup).toHaveBeenCalledTimes(1)
})
