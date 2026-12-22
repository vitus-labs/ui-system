import { act, render } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'
import kinetic from '../kinetic'
import { MOVE_ID } from '../utils'

// jsdom has no layout: every child is 40px high and stacked by its index
const HEIGHT = 40
type Call = { id: string; frames: any; options: any }
let calls: Call[] = []
let shift = 0
let hidden: string[] = []
let translate = 'none'
let reduced = false

const rect = (el: Element) => {
  const top = Array.from(el.parentElement?.children ?? []).indexOf(el) * HEIGHT
  const size = hidden.includes(el.id) ? 0 : HEIGHT
  return {
    left: 0,
    top: top + shift,
    bottom: top + shift + size,
    width: size,
    height: size,
  } as DOMRect
}

beforeEach(() => {
  calls = []
  shift = 0
  hidden = []
  translate = 'none'
  reduced = false
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: Element) {
      return rect(this)
    },
  )
  Element.prototype.animate = function (
    this: Element,
    frames: any,
    options: any,
  ) {
    if (Number.isNaN(options.duration)) throw new TypeError('bad duration')
    calls.push({ id: this.id, frames, options })
    return {} as Animation
  }
  vi.spyOn(window, 'getComputedStyle').mockImplementation(
    () => ({ translate }) as unknown as CSSStyleDeclaration,
  )
  window.matchMedia = ((query: string) => ({
    matches: reduced && query.includes('reduce'),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as unknown as typeof window.matchMedia
})

afterEach(() => {
  vi.restoreAllMocks()
  delete (Element.prototype as { animate?: unknown }).animate
})

const rows = (keys: string[]): ReactElement[] =>
  keys.map((k) => <li key={k} id={k} />)

const moved = () =>
  Object.fromEntries(calls.map((c) => [c.id, c.frames.translate[0]]))

describe('.group() slides siblings', () => {
  const List = kinetic('ul').group()

  it('moves the ones below when a child is added', () => {
    const { rerender } = render(<List>{rows(['a', 'b'])}</List>)
    rerender(<List>{rows(['new', 'a', 'b'])}</List>)
    expect(moved()).toEqual({ a: '0px -40px', b: '0px -40px' })
    expect(calls[0]?.frames.translate[1]).toBe('0px 0px')
    expect(calls[0]?.options).toEqual({
      id: MOVE_ID,
      duration: 300,
      easing: 'cubic-bezier(0.2, 0, 0, 1)',
      composite: 'replace',
    })
  })

  it('moves them once a removed child is gone, not before', () => {
    vi.useFakeTimers()
    const Fast = kinetic('ul').group({ timeout: 100 })
    const { rerender } = render(<Fast>{rows(['a', 'b', 'c'])}</Fast>)
    rerender(<Fast>{rows(['b', 'c'])}</Fast>)
    expect(calls).toEqual([])
    act(() => {
      vi.advanceTimersByTime(150)
    })
    expect(document.getElementById('a')).toBeNull()
    expect(moved()).toEqual({ b: '0px 40px', c: '0px 40px' })
    vi.useRealTimers()
  })

  it('moves the ones that swap places, and only those', () => {
    const { rerender } = render(<List>{rows(['a', 'b', 'c'])}</List>)
    rerender(<List>{rows(['b', 'a', 'c'])}</List>)
    expect(moved()).toEqual({ a: '0px -40px', b: '0px 40px' })
  })

  it('adds to an unfinished slide or an own translate', () => {
    translate = '0px 12px'
    const { rerender } = render(<List>{rows(['a', 'b'])}</List>)
    rerender(<List>{rows(['b', 'a'])}</List>)
    expect(calls[0]?.options.composite).toBe('add')
  })

  it('does nothing when the order stays the same', () => {
    const { rerender } = render(<List>{rows(['a', 'b'])}</List>)
    shift = 500
    rerender(<List title="x">{rows(['a', 'b'])}</List>)
    expect(calls).toEqual([])
  })

  it('skips children that are off screen or were not laid out', () => {
    const { rerender } = render(<List>{rows(['a', 'b'])}</List>)
    shift = window.innerHeight + 1
    rerender(<List>{rows(['b', 'a'])}</List>)
    shift = -500
    rerender(<List>{rows(['a', 'b'])}</List>)
    expect(calls).toEqual([])
    shift = 0
    hidden = ['a']
    rerender(<List>{rows(['b', 'a'])}</List>)
    expect(moved()).toEqual({ b: '0px 40px' })
  })

  it('takes duration and easing from `move`', () => {
    const Slow = kinetic('ul').group({ move: '0.5s linear(0, 0.5, 1)' })
    const { rerender } = render(<Slow>{rows(['a', 'b'])}</Slow>)
    rerender(<Slow>{rows(['b', 'a'])}</Slow>)
    expect(calls[0]?.options).toMatchObject({
      duration: 500,
      easing: 'linear(0, 0.5, 1)',
    })
  })

  it('falls back to `ease` when `move` has no easing', () => {
    const Plain = kinetic('ul').group().config({ move: '200ms' })
    const { rerender } = render(<Plain>{rows(['a', 'b'])}</Plain>)
    rerender(<Plain>{rows(['b', 'a'])}</Plain>)
    expect(calls[0]?.options).toMatchObject({ duration: 200, easing: 'ease' })
  })

  it('lets children jump with `move: false` and under reduced motion', () => {
    const Off = kinetic('ul').group({ move: false })
    const off = render(<Off>{rows(['a', 'b'])}</Off>)
    off.rerender(<Off>{rows(['b', 'a'])}</Off>)
    off.unmount()
    reduced = true
    const { rerender } = render(<List>{rows(['a', 'b'])}</List>)
    rerender(<List>{rows(['b', 'a'])}</List>)
    expect(calls).toEqual([])
  })

  it('warns about an invalid `move` and leaves the list alone', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const Bad = kinetic('ul').group({ move: 'fast' })
    const { rerender } = render(<Bad>{rows(['a', 'b'])}</Bad>)
    rerender(<Bad>{rows(['b', 'a'])}</Bad>)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"fast"'))
    expect(document.querySelector('ul')?.children).toHaveLength(2)
  })

  it('works where elements have no `animate`, and passes the ref on', () => {
    delete (Element.prototype as { animate?: unknown }).animate
    const ref = { current: null as HTMLUListElement | null }
    const { rerender } = render(<List ref={ref}>{rows(['a', 'b'])}</List>)
    rerender(<List ref={ref}>{rows(['b', 'a'])}</List>)
    expect(ref.current?.tagName).toBe('UL')
    expect(ref.current?.firstElementChild?.id).toBe('b')
  })

  it('ignores a tag that has no element', () => {
    const Bare = kinetic(({ children }: { children?: ReactNode }) => (
      <ul>{children}</ul>
    )).group()
    const { rerender } = render(<Bare>{rows(['a', 'b'])}</Bare>)
    rerender(<Bare>{rows(['b', 'a'])}</Bare>)
    expect(calls).toEqual([])
  })
})
