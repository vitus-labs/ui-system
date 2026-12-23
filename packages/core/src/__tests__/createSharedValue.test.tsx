import { renderHook } from '@testing-library/react'
import { createSharedValue } from '../index'

describe('createSharedValue', () => {
  it('gives instances with equal keys the same value', () => {
    const create = vi.fn(({ a, b }) => ({ sum: a + b }))
    const useSum = createSharedValue(create)
    const first = renderHook(() => useSum({ a: 1, b: 2 }))
    const second = renderHook(() => useSum({ a: 1, b: 2 }))
    const other = renderHook(() => useSum({ a: 2, b: 2 }))
    expect(second.result.current).toBe(first.result.current)
    expect(other.result.current).toEqual({ sum: 4 })
    expect(create).toHaveBeenCalledTimes(2)
  })

  it('follows a changed key and compares values by identity', () => {
    const useValue = createSharedValue(({ css }: { css: unknown }) => ({ css }))
    const { result, rerender } = renderHook((css) => useValue({ css }), {
      initialProps: {} as object,
    })
    const first = result.current
    const css = {}
    rerender(css)
    expect(result.current).not.toBe(first)
    expect(result.current.css).toBe(css)
    rerender(css)
    expect(result.current.css).toBe(css)
  })

  it('keeps the value of an instance when others push it out', () => {
    const create = vi.fn(({ n }: { n: number }) => ({ n }))
    const useValue = createSharedValue(create, { size: 2 })
    const mine = renderHook(() => useValue({ n: 0 }))
    const before = mine.result.current
    for (let n = 1; n < 6; n++) renderHook(() => useValue({ n }))
    mine.rerender()
    expect(mine.result.current).toBe(before)
    expect(create).toHaveBeenCalledTimes(6)
    // out of the recent ones: a new instance makes its own
    expect(renderHook(() => useValue({ n: 0 })).result.current).not.toBe(before)
  })

  it('keeps a key that can not be shared with its instance', () => {
    const useValue = createSharedValue(({ n }: { n: number }) => ({ n }), {
      canShare: ({ n }) => n > 0,
    })
    const first = renderHook(() => useValue({ n: 0 }))
    const before = first.result.current
    first.rerender()
    expect(first.result.current).toBe(before)
    expect(renderHook(() => useValue({ n: 0 })).result.current).not.toBe(before)
  })
})
