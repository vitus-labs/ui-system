import { throttle } from '../utils'

describe('throttle ordering', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(0)
  })
  afterEach(() => vi.useRealTimers())

  it('never delivers older arguments after newer ones', () => {
    const seen: number[] = []
    const fn = throttle((n: number) => seen.push(n), 200)
    fn(1)
    vi.setSystemTime(50)
    fn(2) // trailing, due at 200
    // The main thread was busy: a new event is handled before the late timer
    vi.setSystemTime(205)
    fn(3)
    vi.runAllTimers()
    expect(seen).toEqual([1, 3])
  })

  it('keeps a call made by the trailing invocation itself', () => {
    const seen: number[] = []
    const fn = throttle((n: number) => {
      seen.push(n)
      if (n === 2) fn(3)
    }, 100)
    fn(1)
    fn(2)
    vi.advanceTimersByTime(100)
    expect(seen).toEqual([1, 2])
    vi.advanceTimersByTime(100)
    expect(seen).toEqual([1, 2, 3])
  })

  it('keeps working when the system clock is set back', () => {
    const seen: number[] = []
    vi.setSystemTime(1_000_000)
    const fn = throttle((n: number) => seen.push(n), 100)
    fn(1)
    vi.setSystemTime(0)
    fn(2)
    expect(seen).toEqual([1, 2])
  })
})
