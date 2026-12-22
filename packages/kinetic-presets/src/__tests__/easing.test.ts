import {
  createScale,
  fadeUp,
  slideUp,
  spring,
  springIn,
  withDuration,
  withEasing,
  withSpring,
} from '../index'

const points = (easing: string) =>
  easing.slice('linear('.length, -1).split(', ').map(Number)

describe('spring', () => {
  it('runs from 0 to 1 and overshoots on the way', () => {
    const p = points(spring().easing)
    expect(p[0]).toBe(0)
    expect(p.at(-1)).toBe(1)
    expect(p.every(Number.isFinite)).toBe(true)
    // damping 0.7: the overshoot of a damped spring is e^(-πζ/√(1-ζ²)) = 4.6%
    expect(Math.max(...p)).toBeCloseTo(1.046, 2)
  })

  it('follows the exact solution of the spring equation', () => {
    const { duration, easing } = spring({ duration: 400, bounce: 0.5 })
    const p = points(easing)
    // Integrate x'' = w²(1 - x) - 2ζw x' numerically and compare
    const w = (2 * Math.PI) / 400
    const dt = 0.01
    let x = 0
    let v = 0
    let next = 0
    let worst = 0
    for (let t = 0; t <= duration; t += dt) {
      if (t >= (duration * next) / (p.length - 1)) {
        worst = Math.max(worst, Math.abs((p[next] as number) - x))
        next++
      }
      v += (w * w * (1 - x) - 2 * 0.5 * w * v) * dt
      x += v * dt
    }
    expect(next).toBeGreaterThan(p.length - 2)
    expect(worst).toBeLessThan(0.002)
  })

  it('never overshoots without bounce', () => {
    const p = points(spring({ bounce: 0 }).easing)
    expect(Math.max(...p)).toBeLessThanOrEqual(1)
    expect([...p].sort((a, b) => a - b)).toEqual(p)
  })

  it('has settled when it ends', () => {
    for (const bounce of [0, 0.3, 0.6, 0.9]) {
      const p = points(spring({ bounce }).easing)
      expect(Math.abs((p.at(-2) as number) - 1)).toBeLessThan(0.005)
    }
  })

  it('limits the bounce, so that it ends before the 5s safety timeout', () => {
    expect(spring({ bounce: 5 })).toEqual(spring({ bounce: 0.9 }))
    expect(spring({ bounce: 0.9 }).duration).toBeLessThan(5000)
    expect(points(spring({ bounce: 0.9 }).easing)).toHaveLength(101)
  })

  it('fits the factories', () => {
    const { duration, easing } = spring({ bounce: 0.5 })
    expect(
      createScale({ from: 0.5, ...spring({ bounce: 0.5 }) }).enterTransition,
    ).toBe(`all ${duration}ms ${easing}`)
  })

  describe('without linear() support', () => {
    beforeEach(() => vi.stubGlobal('CSS', { supports: () => false }))
    afterEach(() => vi.unstubAllGlobals())

    it('uses the closest cubic-bezier()', () => {
      expect(spring().easing).toBe('cubic-bezier(0.34, 1.56, 0.64, 1)')
      expect(spring({ bounce: 0 }).easing).toBe('cubic-bezier(0.25, 1, 0.5, 1)')
    })
  })

  it('uses linear() when the browser knows it', () => {
    vi.stubGlobal('CSS', { supports: () => true })
    expect(spring().easing).toMatch(/^linear\(/)
    vi.stubGlobal('CSS', {})
    expect(spring().easing).toMatch(/^linear\(/)
    vi.unstubAllGlobals()
  })
})

describe('withSpring', () => {
  it('springs in, fades quickly and leaves as before', () => {
    const p = withSpring(fadeUp, { bounce: 0.5 })
    const { duration, easing } = spring({ bounce: 0.5 })
    expect(p).toEqual({
      ...fadeUp,
      enterTransition: `all ${duration}ms ${easing}, opacity 200ms ease-out`,
    })
  })
})

describe('utilities on spring transitions', () => {
  it('withEasing replaces linear(...)', () => {
    expect(withEasing(springIn, 'ease').enterTransition).toMatch(
      /^all \d+ms ease, opacity 200ms ease$/,
    )
    expect(
      withEasing({ enterTransition: 'all 1s linear(0, 0.5, 1)' }, 'ease')
        .enterTransition,
    ).toBe('all 1s ease')
  })

  it('withDuration keeps the curve', () => {
    const { enterTransition } = withDuration(springIn, 500)
    expect(enterTransition).toMatch(
      /^all 500ms linear\([^)]+\), opacity 500ms ease-out$/,
    )
  })
})

it('slides are other names for the directional fades', () => {
  expect(slideUp).toBe(fadeUp)
})
