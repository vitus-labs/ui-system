import { render } from '@testing-library/react'
import { mergeRefs } from '../index'

describe('mergeRefs', () => {
  // Rendered through React, which decides when refs attach and detach
  const Probe = (props: { tag?: 'div' | 'button'; own?: any; hoc?: any }) => {
    const Tag = props.tag ?? 'div'
    return <Tag ref={mergeRefs(props.own, props.hoc) as any} />
  }

  it('delivers the node to both refs, also after a remount', () => {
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

  it('does not detach on a render that changes nothing', () => {
    const hoc = vi.fn()
    const own = { current: null }
    const { rerender } = render(<Probe own={own} hoc={hoc} />)
    rerender(<Probe own={own} hoc={hoc} />)
    expect(hoc).toHaveBeenCalledTimes(1)
    expect(mergeRefs(own, hoc)).toBe(mergeRefs(own, hoc))
  })

  it.each([
    ['alone', undefined],
    ['next to another ref', { current: null }],
  ])('runs the cleanup of a React 19 ref callback %s', (_, hoc) => {
    const cleanup = vi.fn()
    const own = vi.fn(() => cleanup)
    const { unmount } = render(<Probe own={own} hoc={hoc} />)
    expect(own).toHaveBeenCalledTimes(1)
    unmount()
    expect(cleanup).toHaveBeenCalledTimes(1)
    expect(own).toHaveBeenCalledTimes(1)
  })

  it('keeps instances with the same pair of refs apart', () => {
    const cleanups = [vi.fn(), vi.fn()]
    const own = vi
      .fn()
      .mockReturnValueOnce(cleanups[0])
      .mockReturnValueOnce(cleanups[1])
    const hoc = vi.fn()
    const first = render(<Probe own={own} hoc={hoc} />)
    const second = render(<Probe own={own} hoc={hoc} />)
    second.unmount()
    expect(cleanups[0]).not.toHaveBeenCalled()
    expect(cleanups[1]).toHaveBeenCalledTimes(1)
    first.unmount()
    expect(cleanups[0]).toHaveBeenCalledTimes(1)
  })

  it('passes a single ref through without wrapping it', () => {
    const own = vi.fn()
    expect(mergeRefs(own, undefined)).toBe(own)
    expect(mergeRefs(null, own)).toBe(own)
    expect(mergeRefs(undefined, null)).toBeUndefined()
  })
})
