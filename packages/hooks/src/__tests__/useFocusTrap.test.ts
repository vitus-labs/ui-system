import { renderHook } from '@testing-library/react'
import useFocusTrap from '../useFocusTrap'

describe('useFocusTrap', () => {
  let container: HTMLDivElement
  let btn1: HTMLButtonElement
  let btn2: HTMLButtonElement
  let btn3: HTMLButtonElement

  beforeEach(() => {
    container = document.createElement('div')
    btn1 = document.createElement('button')
    btn2 = document.createElement('button')
    btn3 = document.createElement('button')
    container.append(btn1, btn2, btn3)
    document.body.appendChild(container)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    document.body.removeChild(container)
  })

  it('wraps focus from last to first on Tab', () => {
    const ref = { current: container }
    renderHook(() => useFocusTrap(ref))

    btn3.focus()
    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })
    const prevented = vi.spyOn(event, 'preventDefault')
    document.dispatchEvent(event)

    expect(prevented).toHaveBeenCalled()
  })

  it('wraps focus from first to last on Shift+Tab', () => {
    const ref = { current: container }
    renderHook(() => useFocusTrap(ref))

    btn1.focus()
    const event = new KeyboardEvent('keydown', {
      key: 'Tab',
      shiftKey: true,
      bubbles: true,
    })
    const prevented = vi.spyOn(event, 'preventDefault')
    document.dispatchEvent(event)

    expect(prevented).toHaveBeenCalled()
  })

  it('does nothing when disabled', () => {
    const ref = { current: container }
    renderHook(() => useFocusTrap(ref, false))

    btn3.focus()
    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })
    const prevented = vi.spyOn(event, 'preventDefault')
    document.dispatchEvent(event)

    expect(prevented).not.toHaveBeenCalled()
  })

  it('ignores non-Tab keys', () => {
    const ref = { current: container }
    renderHook(() => useFocusTrap(ref))

    btn3.focus()
    const event = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
    })
    const prevented = vi.spyOn(event, 'preventDefault')
    document.dispatchEvent(event)

    expect(prevented).not.toHaveBeenCalled()
  })

  it('does nothing when ref.current is null', () => {
    const ref = { current: null as HTMLElement | null }
    renderHook(() => useFocusTrap(ref))

    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })
    const prevented = vi.spyOn(event, 'preventDefault')
    document.dispatchEvent(event)

    expect(prevented).not.toHaveBeenCalled()
  })

  it('swallows Tab when container has no focusable children', () => {
    const emptyContainer = document.createElement('div')
    emptyContainer.appendChild(document.createElement('div'))
    document.body.appendChild(emptyContainer)

    const ref = { current: emptyContainer }
    renderHook(() => useFocusTrap(ref))

    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })
    const prevented = vi.spyOn(event, 'preventDefault')
    document.dispatchEvent(event)

    // Nothing to cycle through — native Tab would leave the trap.
    expect(prevented).toHaveBeenCalled()
    document.body.removeChild(emptyContainer)
  })

  it('does not wrap when Tab pressed at a middle element', () => {
    // jsdom reports Safari's vendor
    vi.spyOn(navigator, 'vendor', 'get').mockReturnValue('Google Inc.')
    const ref = { current: container }
    renderHook(() => useFocusTrap(ref))

    btn2.focus()
    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })
    const prevented = vi.spyOn(event, 'preventDefault')
    document.dispatchEvent(event)

    // Middle element: neither first+shiftKey nor last+noShiftKey, so no wrap
    expect(prevented).not.toHaveBeenCalled()
  })

  it('wraps focus from last to first on Tab and focuses the target', () => {
    const ref = { current: container }
    renderHook(() => useFocusTrap(ref))

    btn3.focus()
    expect(document.activeElement).toBe(btn3)

    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })
    document.dispatchEvent(event)

    // wrapFocus should have called focus() on the first element
    expect(document.activeElement).toBe(btn1)
  })

  it('wraps focus from first to last on Shift+Tab and focuses the target', () => {
    const ref = { current: container }
    renderHook(() => useFocusTrap(ref))

    btn1.focus()
    expect(document.activeElement).toBe(btn1)

    const event = new KeyboardEvent('keydown', {
      key: 'Tab',
      shiftKey: true,
      bubbles: true,
    })
    document.dispatchEvent(event)

    // wrapFocus should have called focus() on the last element
    expect(document.activeElement).toBe(btn3)
  })

  it('cleans up event listener on unmount', () => {
    const ref = { current: container }
    const removeSpy = vi.spyOn(document, 'removeEventListener')
    const { unmount } = renderHook(() => useFocusTrap(ref))

    unmount()

    expect(removeSpy).toHaveBeenCalledWith('keydown', expect.any(Function))
    removeSpy.mockRestore()
  })

  // ── Regression: focus could escape the trap ─────────────────────────
  const pressTab = (shiftKey: boolean) => {
    const event = new KeyboardEvent('keydown', {
      key: 'Tab',
      shiftKey,
      bubbles: true,
      cancelable: true,
    })
    ;(document.activeElement ?? document.body).dispatchEvent(event)
    return event.defaultPrevented
  }

  it('Shift+Tab from the focused container (tabIndex=-1) wraps to the last element', () => {
    container.tabIndex = -1
    const ref = { current: container }
    renderHook(() => useFocusTrap(ref))

    // e.g. user clicked the dialog body
    container.focus()
    expect(document.activeElement).toBe(container)
    expect(pressTab(true)).toBe(true)
    expect(document.activeElement).toBe(btn3)
  })

  it('Tab from the focused container goes to the first element', () => {
    container.tabIndex = -1
    const ref = { current: container }
    renderHook(() => useFocusTrap(ref))

    container.focus()
    expect(pressTab(false)).toBe(true)
    expect(document.activeElement).toBe(btn1)
  })

  it('Shift+Tab with focus outside the container goes to the last element', () => {
    const outside = document.createElement('button')
    document.body.appendChild(outside)
    const ref = { current: container }
    renderHook(() => useFocusTrap(ref))

    outside.focus()
    expect(pressTab(true)).toBe(true)
    expect(document.activeElement).toBe(btn3)
    outside.remove()
  })

  it('keeps focus on an empty container (no focusables) for Tab and Shift+Tab', () => {
    const empty = document.createElement('div')
    empty.textContent = 'Loading…'
    document.body.appendChild(empty)
    renderHook(() => useFocusTrap({ current: empty }))

    expect(document.activeElement).toBe(empty)
    expect(pressTab(false)).toBe(true)
    expect(pressTab(true)).toBe(true)
    expect(document.activeElement).toBe(empty)
    empty.remove()
  })

  it('pulls escaped focus back onto an empty container', () => {
    const outside = document.createElement('button')
    const empty = document.createElement('div')
    document.body.append(outside, empty)
    renderHook(() =>
      useFocusTrap({ current: empty }, true, { autoFocus: false }),
    )

    outside.focus()
    expect(pressTab(false)).toBe(true)
    expect(document.activeElement).toBe(empty)
    outside.remove()
    empty.remove()
  })
})
