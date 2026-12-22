import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from '@testing-library/react'
import { useRef, useState } from 'react'
import useControllableState from '../useControllableState'
import useDebouncedCallback from '../useDebouncedCallback'
import useFocusTrap from '../useFocusTrap'

describe('useControllableState when the parent rejects a change', () => {
  const Stepper = ({ onChange }: { onChange: (n: number) => void }) => {
    const [value, setValue] = useState(5)
    const [current, setCurrent] = useControllableState({
      value,
      defaultValue: 0,
      onChange: (n) => {
        onChange(n)
        if (n <= 5) setValue(n)
      },
    })
    return (
      <>
        <button type="button" onClick={() => setCurrent((n) => n + 1)}>
          plus
        </button>
        <button type="button" onClick={() => setCurrent((n) => n - 1)}>
          minus
        </button>
        <output>{current}</output>
      </>
    )
  }

  it('computes the next update from the real value', () => {
    const onChange = vi.fn()
    render(<Stepper onChange={onChange} />)
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByText('plus'))
    fireEvent.click(screen.getByText('minus'))
    expect(onChange.mock.calls.map(([n]) => n)).toEqual([6, 6, 6, 4])
    expect(screen.getByRole('status')).toHaveTextContent('4')
  })

  it('still chains several updates made in one event', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() => {
      const [value, setValue] = useState(0)
      return useControllableState({
        value,
        defaultValue: 0,
        onChange: (n: number) => {
          onChange(n)
          setValue(n)
        },
      })
    })
    act(() => {
      result.current[1]((n) => n + 1)
      result.current[1]((n) => n + 1)
    })
    expect(onChange.mock.calls.map(([n]) => n)).toEqual([1, 2])
    expect(result.current[0]).toBe(2)
  })
})

describe('useDebouncedCallback re-entrancy', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('flush() runs a call that was scheduled by the callback itself', () => {
    const seen: number[] = []
    const { result } = renderHook(() =>
      useDebouncedCallback((n: number) => {
        seen.push(n)
        if (n === 1) result.current(2)
      }, 100),
    )
    result.current(1)
    vi.advanceTimersByTime(100)
    expect(seen).toEqual([1])
    result.current.flush()
    expect(seen).toEqual([1, 2])
  })
})

describe('nested useFocusTrap', () => {
  const Trap = ({ id, on }: { id: string; on: boolean }) => {
    const ref = useRef<HTMLDivElement>(null)
    useFocusTrap(ref, on)
    return (
      <div ref={ref}>
        <button type="button">{`${id}-first`}</button>
        <button type="button">{`${id}-last`}</button>
      </div>
    )
  }
  const Both = ({ outer, inner }: { outer: boolean; inner: boolean }) => (
    <>
      <button type="button">opener</button>
      <Trap id="outer" on={outer} />
      <Trap id="inner" on={inner} />
    </>
  )

  it('only the innermost trap handles Tab', () => {
    // jsdom reports Safari's vendor, where the trap moves focus itself
    const vendor = vi
      .spyOn(navigator, 'vendor', 'get')
      .mockReturnValue('Google Inc.')
    const { rerender } = render(<Both outer={false} inner={false} />)
    screen.getByText('opener').focus()
    rerender(<Both outer inner={false} />)
    rerender(<Both outer inner />)
    expect(screen.getByText('inner-first')).toHaveFocus()
    // first -> last is a native move: a trap that prevents it pins focus
    expect(
      fireEvent.keyDown(document.activeElement as Element, { key: 'Tab' }),
    ).toBe(true)
    fireEvent.keyDown(document.activeElement as Element, {
      key: 'Tab',
      shiftKey: true,
    })
    expect(screen.getByText('inner-last')).toHaveFocus()
    vendor.mockRestore()
  })

  it('closing the outer trap first leaves focus in the inner one', () => {
    const { rerender } = render(<Both outer={false} inner={false} />)
    screen.getByText('opener').focus()
    rerender(<Both outer inner={false} />)
    rerender(<Both outer inner />)
    rerender(<Both outer={false} inner />)
    expect(screen.getByText('inner-first')).toHaveFocus()
    rerender(<Both outer={false} inner={false} />)
    expect(screen.getByText('opener')).toHaveFocus()
  })
})
