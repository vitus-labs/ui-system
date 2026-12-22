import { act, render, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { context } from '../context/context'
import { LocalProvider, useLocalContext } from '../context/localContext'
import usePseudoState from '../hooks/usePseudoState'
import useRocketstyleRef from '../hooks/useRef'
import useThemeAttrs from '../hooks/useTheme'

describe('usePseudoState', () => {
  it('returns initial state with all false', () => {
    const { result } = renderHook(() => usePseudoState({}))
    expect(result.current.state).toEqual({
      hover: false,
      focus: false,
      pressed: false,
    })
  })

  it('returns event handlers', () => {
    const { result } = renderHook(() => usePseudoState({}))
    expect(typeof result.current.events.onMouseEnter).toBe('function')
    expect(typeof result.current.events.onMouseLeave).toBe('function')
    expect(typeof result.current.events.onMouseDown).toBe('function')
    expect(typeof result.current.events.onMouseUp).toBe('function')
    expect(typeof result.current.events.onFocus).toBe('function')
    expect(typeof result.current.events.onBlur).toBe('function')
  })

  it('sets hover on mouseEnter', () => {
    const { result } = renderHook(() => usePseudoState({}))
    act(() => {
      result.current.events.onMouseEnter({} as any)
    })
    expect(result.current.state.hover).toBe(true)
  })

  it('clears hover and pressed on mouseLeave', () => {
    const { result } = renderHook(() => usePseudoState({}))
    act(() => {
      result.current.events.onMouseEnter({} as any)
      result.current.events.onMouseDown({} as any)
    })
    expect(result.current.state.hover).toBe(true)
    expect(result.current.state.pressed).toBe(true)
    act(() => {
      result.current.events.onMouseLeave({} as any)
    })
    expect(result.current.state.hover).toBe(false)
    expect(result.current.state.pressed).toBe(false)
  })

  it('sets pressed on mouseDown, clears on mouseUp', () => {
    const { result } = renderHook(() => usePseudoState({}))
    act(() => {
      result.current.events.onMouseDown({} as any)
    })
    expect(result.current.state.pressed).toBe(true)
    act(() => {
      result.current.events.onMouseUp({} as any)
    })
    expect(result.current.state.pressed).toBe(false)
  })

  it('sets focus on focus, clears on blur', () => {
    const { result } = renderHook(() => usePseudoState({}))
    act(() => {
      result.current.events.onFocus({} as any)
    })
    expect(result.current.state.focus).toBe(true)
    act(() => {
      result.current.events.onBlur({} as any)
    })
    expect(result.current.state.focus).toBe(false)
  })

  it('calls user-provided event handlers', () => {
    const onMouseEnter = vi.fn()
    const onMouseLeave = vi.fn()
    const onMouseDown = vi.fn()
    const onMouseUp = vi.fn()
    const onFocus = vi.fn()
    const onBlur = vi.fn()

    const { result } = renderHook(() =>
      usePseudoState({
        onMouseEnter,
        onMouseLeave,
        onMouseDown,
        onMouseUp,
        onFocus,
        onBlur,
      }),
    )

    const mockEvent = {} as any
    act(() => {
      result.current.events.onMouseEnter(mockEvent)
      result.current.events.onMouseLeave(mockEvent)
      result.current.events.onMouseDown(mockEvent)
      result.current.events.onMouseUp(mockEvent)
      result.current.events.onFocus(mockEvent)
      result.current.events.onBlur(mockEvent)
    })

    expect(onMouseEnter).toHaveBeenCalledWith(mockEvent)
    expect(onMouseLeave).toHaveBeenCalledWith(mockEvent)
    expect(onMouseDown).toHaveBeenCalledWith(mockEvent)
    expect(onMouseUp).toHaveBeenCalledWith(mockEvent)
    expect(onFocus).toHaveBeenCalledWith(mockEvent)
    expect(onBlur).toHaveBeenCalledWith(mockEvent)
  })
})

describe('useRocketstyleRef', () => {
  // Rendered through React, which decides when refs attach and detach
  const Probe = (props: { tag?: 'div' | 'button'; own?: any; hoc?: any }) => {
    const ref = useRocketstyleRef({
      $rocketstyleRef: props.own,
      ref: props.hoc,
    })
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
      useRocketstyleRef({ $rocketstyleRef: own, ref: undefined }),
    )
    expect(result.current).toBe(own)
  })
})

describe('useThemeAttrs', () => {
  const createWrapper =
    (value: any) =>
    ({ children }: { children: ReactNode }) => (
      <context.Provider value={value}>{children}</context.Provider>
    )

  it('returns default values when no context', () => {
    const { result } = renderHook(() => useThemeAttrs({ inversed: false }))
    expect(result.current.theme).toEqual({})
    expect(result.current.mode).toBe('light')
    expect(result.current.isLight).toBe(true)
  })

  it('returns default values when context value is null (|| {} fallback)', () => {
    // Provide null as the context value to trigger the || {} fallback on line 25
    const nullWrapper = ({ children }: { children: ReactNode }) => (
      <context.Provider value={null as any}>{children}</context.Provider>
    )
    const { result } = renderHook(() => useThemeAttrs({ inversed: false }), {
      wrapper: nullWrapper,
    })
    expect(result.current.theme).toEqual({})
    expect(result.current.mode).toBe('light')
    expect(result.current.isLight).toBe(true)
  })

  it('reads theme from context', () => {
    const wrapper = createWrapper({
      theme: { rootSize: 16 },
      mode: 'light',
      isDark: false,
      isLight: true,
    })
    const { result } = renderHook(() => useThemeAttrs({ inversed: false }), {
      wrapper,
    })
    expect(result.current.theme).toEqual({ rootSize: 16 })
    expect(result.current.mode).toBe('light')
  })

  it('inverts mode when inversed is true', () => {
    const wrapper = createWrapper({
      theme: { rootSize: 16 },
      mode: 'light',
      isDark: false,
      isLight: true,
    })
    const { result } = renderHook(() => useThemeAttrs({ inversed: true }), {
      wrapper,
    })
    expect(result.current.mode).toBe('dark')
    expect(result.current.isDark).toBe(true)
    expect(result.current.isLight).toBe(false)
  })

  it('inverts dark to light', () => {
    const wrapper = createWrapper({
      theme: {},
      mode: 'dark',
      isDark: true,
      isLight: false,
    })
    const { result } = renderHook(() => useThemeAttrs({ inversed: true }), {
      wrapper,
    })
    expect(result.current.mode).toBe('light')
    expect(result.current.isDark).toBe(false)
    expect(result.current.isLight).toBe(true)
  })
})

describe('useLocalContext', () => {
  it('returns default pseudo when no consumer', () => {
    const { result } = renderHook(() => useLocalContext(null))
    expect(result.current).toEqual({ pseudo: {} })
  })

  it('returns default pseudo when consumer is undefined', () => {
    const { result } = renderHook(() => useLocalContext(undefined))
    expect(result.current).toEqual({ pseudo: {} })
  })

  it('calls consumer with getter function', () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <LocalProvider value={{ pseudo: { hover: true } as any }}>
        {children}
      </LocalProvider>
    )

    const consumer = (getter: any) =>
      getter((ctx: any) => ({ myPseudo: ctx.pseudo }))

    const { result } = renderHook(() => useLocalContext(consumer), { wrapper })
    expect(result.current.myPseudo).toEqual({ hover: true })
  })
})
