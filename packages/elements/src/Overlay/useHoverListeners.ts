import { useEffect, useRef } from 'react'

type HoverState = {
  timeout?: ReturnType<typeof setTimeout>
  // Pointer / focus presence over trigger and content. Kept here, not in the
  // effect: it re-runs when `active` flips while the pointer is still there.
  // `content` resets when the content unmounts (no mouseleave fires).
  trigger: number
  content: number
  // This open was started by hover / focus (not `isOpen` or `showContent`), so
  // it must also end with it — even when the pointer is gone before React
  // commits the open. Kept until close: the effect re-runs on content mount.
  opened: boolean
  // The previous `blocked`, to detect when it ends.
  wasBlocked: boolean
}

type HoverConfig = {
  triggerRef: { current: HTMLElement | null }
  contentRef: { current: HTMLElement | null }
  /** Re-runs the effect when content mounts/unmounts so listeners attach to the live element. */
  isContentLoaded: boolean
  active: boolean
  blocked: boolean
  disabled: boolean | undefined
  openOn: string
  closeOn: string
  hoverDelay: number
  showContent: () => void
  hideContent: () => void
}

/**
 * Hover-based open/close. Uses mouseenter/mouseleave on trigger + content
 * (instead of window-level mousemove) and a configurable delay to bridge
 * the gap between trigger and content elements without flicker.
 */
const useHoverListeners = ({
  triggerRef,
  contentRef,
  isContentLoaded,
  active,
  blocked,
  disabled,
  openOn,
  closeOn,
  hoverDelay,
  showContent,
  hideContent,
}: HoverConfig) => {
  const ref = useRef<HoverState>(null)
  ref.current ??= { trigger: 0, content: 0, opened: false, wasBlocked: blocked }

  // biome-ignore lint/correctness/useExhaustiveDependencies: isContentLoaded signals contentRef.current is available so the effect re-runs to attach listeners
  useEffect(() => {
    const enabledHover = openOn === 'hover' || closeOn === 'hover'
    const state = ref.current as HoverState
    const { wasBlocked } = state
    state.wasBlocked = blocked
    // Presence-tracking listeners stay attached while `blocked` (a nested
    // overlay is open) — only hide scheduling / opening is suppressed. If they
    // were detached, a pointer leaving while blocked would go unnoticed and
    // the overlay would stay stuck open after the nested one closes.
    if (disabled || !enabledHover) return undefined

    const trigger = triggerRef.current
    const content = contentRef.current
    if (!content) state.content = 0
    state.opened &&= active

    const clearHoverTimeout = () => clearTimeout(state.timeout)

    const scheduleHide = () => {
      clearHoverTimeout()
      state.timeout = setTimeout(hideContent, hoverDelay)
    }

    // Bit flags per element: 1 = pointer over it, 2 = focus inside it.
    // Pointer-leave hides once no pointer is over trigger/content (unchanged
    // mouse behaviour); focus-out hides only when nothing is hovered or
    // focused, so blurring the trigger while still hovering it keeps it open.
    const set = (el: 'trigger' | 'content', bit: number, on: boolean) => {
      state[el] = on ? state[el] | bit : state[el] & ~bit
      if (on) {
        clearHoverTimeout()
        return
      }
      const mask = bit === 1 ? 1 : 3
      if (
        !blocked &&
        closeOn === 'hover' &&
        active &&
        (state.trigger & mask) === 0 &&
        (state.content & mask) === 0
      )
        scheduleHide()
    }

    const open = () => {
      state.opened = true
      showContent()
    }

    const onMouseEnterTrigger = () => {
      set('trigger', 1, true)
      if (openOn === 'hover' && !active && !blocked) open()
    }
    const onFocusInTrigger = () => {
      set('trigger', 2, true)
      if (openOn === 'hover' && !active && !blocked) open()
    }
    const onMouseLeaveTrigger = () => set('trigger', 1, false)
    const onFocusOutTrigger = () => set('trigger', 2, false)
    const onMouseEnterContent = () => set('content', 1, true)
    const onFocusInContent = () => set('content', 2, true)
    const onMouseLeaveContent = () => set('content', 1, false)
    const onFocusOutContent = () => set('content', 2, false)

    if (trigger) {
      trigger.addEventListener('mouseenter', onMouseEnterTrigger)
      trigger.addEventListener('mouseleave', onMouseLeaveTrigger)
      // Keyboard parity: focus mirrors hover open/close.
      trigger.addEventListener('focusin', onFocusInTrigger)
      trigger.addEventListener('focusout', onFocusOutTrigger)
    }

    if (content) {
      content.addEventListener('mouseenter', onMouseEnterContent)
      content.addEventListener('mouseleave', onMouseLeaveContent)
      content.addEventListener('focusin', onFocusInContent)
      content.addEventListener('focusout', onFocusOutContent)
    }

    // Just unblocked, or just opened by hover: if the pointer / focus left
    // in the meantime, nothing else will trigger the hide — schedule it now.
    if (
      (wasBlocked || state.opened) &&
      !blocked &&
      closeOn === 'hover' &&
      active &&
      state.trigger === 0 &&
      state.content === 0
    ) {
      scheduleHide()
    }

    return () => {
      clearHoverTimeout()
      if (trigger) {
        trigger.removeEventListener('mouseenter', onMouseEnterTrigger)
        trigger.removeEventListener('mouseleave', onMouseLeaveTrigger)
        trigger.removeEventListener('focusin', onFocusInTrigger)
        trigger.removeEventListener('focusout', onFocusOutTrigger)
      }
      if (content) {
        content.removeEventListener('mouseenter', onMouseEnterContent)
        content.removeEventListener('mouseleave', onMouseLeaveContent)
        content.removeEventListener('focusin', onFocusInContent)
        content.removeEventListener('focusout', onFocusOutContent)
      }
    }
  }, [
    active,
    isContentLoaded,
    blocked,
    disabled,
    openOn,
    closeOn,
    hoverDelay,
    showContent,
    hideContent,
  ])
}

export default useHoverListeners
