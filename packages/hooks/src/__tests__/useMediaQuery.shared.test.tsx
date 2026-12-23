import { act, render } from '@testing-library/react'
import { StrictMode } from 'react'
import useMediaQuery from '../useMediaQuery'

const QUERY = '(prefers-reduced-motion: reduce)'

const mockMatchMedia = (initial = false) => {
  const lists: { matches: boolean; handlers: Set<() => void> }[] = []
  const matchMedia = vi.fn(() => {
    const list = {
      matches: initial,
      handlers: new Set<() => void>(),
      addEventListener: (_: string, fn: () => void) => list.handlers.add(fn),
      removeEventListener: (_: string, fn: () => void) =>
        list.handlers.delete(fn),
    }
    lists.push(list)
    return list
  })
  vi.stubGlobal('matchMedia', matchMedia)
  const change = (matches: boolean) =>
    act(() => {
      for (const list of lists) list.matches = matches
      for (const list of lists) for (const fn of [...list.handlers]) fn()
    })
  const listeners = () => lists.reduce((n, l) => n + l.handlers.size, 0)
  return { matchMedia, change, listeners }
}

const Item = ({ query = QUERY }: { query?: string }) => (
  <i>{useMediaQuery(query) ? 'yes' : 'no'}</i>
)

const items = (count: number) =>
  Array.from({ length: count }, (_, i) => `item ${i}`).map((id) => (
    <Item key={id} />
  ))

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useMediaQuery shares its lists', () => {
  it('asks the browser once per query, with one listener', () => {
    const { matchMedia, change, listeners } = mockMatchMedia()
    const { container } = render(items(50))

    expect(matchMedia).toHaveBeenCalledTimes(1)
    expect(listeners()).toBe(1)

    change(true)
    expect(container.textContent).toBe('yes'.repeat(50))
    change(false)
    expect(container.textContent).toBe('no'.repeat(50))
  })

  it('keeps listening until the last component leaves', () => {
    const { change, listeners } = mockMatchMedia()
    const { container, rerender, unmount } = render(items(3))

    rerender(items(1))
    expect(listeners()).toBe(1)
    change(true)
    expect(container.textContent).toBe('yes')

    unmount()
    expect(listeners()).toBe(0)
  })

  it('follows a component to another query', () => {
    const { listeners } = mockMatchMedia()
    const { rerender } = render(<Item />)
    rerender(<Item query="(min-width: 1px)" />)
    expect(listeners()).toBe(1)
    rerender(<Item />)
    expect(listeners()).toBe(1)
  })

  it('listens again after StrictMode unsubscribed it', () => {
    const { matchMedia, change, listeners } = mockMatchMedia()
    const { container, rerender } = render(<Item />, { wrapper: StrictMode })
    expect(listeners()).toBe(1)
    const lists = matchMedia.mock.calls.length

    rerender(items(2))
    expect(matchMedia).toHaveBeenCalledTimes(lists)
    expect(listeners()).toBe(1)
    change(true)
    expect(container.textContent).toBe('yesyes')
  })

  it('uses a replaced matchMedia', () => {
    mockMatchMedia(false)
    const { container, rerender } = render(items(1))
    expect(container.textContent).toBe('no')
    mockMatchMedia(true)
    rerender(items(2))
    expect(container.textContent).toBe('yesyes')
  })
})
