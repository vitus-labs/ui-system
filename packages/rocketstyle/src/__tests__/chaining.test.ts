import { chainOptions } from '../utils/chaining'

describe('chainOptions', () => {
  it('appends function to defaults', () => {
    const fn1 = () => ({ a: 1 })
    const fn2 = () => ({ b: 2 })
    const result = chainOptions(fn2, [fn1])
    expect(result).toHaveLength(2)
    expect(result[0]).toBe(fn1)
    expect(result[1]).toBe(fn2)
  })

  it('wraps object in function and appends', () => {
    const obj = { a: 1 }
    const result = chainOptions(obj, [])
    expect(result).toHaveLength(1)
    expect(result[0]?.()).toEqual({ a: 1 })
  })

  it('returns defaults when opts is undefined', () => {
    const fn1 = () => ({ a: 1 })
    const result = chainOptions(undefined, [fn1])
    expect(result).toEqual([fn1])
  })

  it('handles empty defaults', () => {
    const fn = () => ({ a: 1 })
    const result = chainOptions(fn, [])
    expect(result).toHaveLength(1)
  })

  it('defaults to empty array when defaultOpts missing', () => {
    const fn = () => ({ a: 1 })
    // @ts-expect-error testing with undefined defaults
    const result = chainOptions(fn, undefined)
    expect(result).toHaveLength(1)
  })
})
