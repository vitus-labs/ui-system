import { throttle } from '@vitus-labs/core'
import { value } from '@vitus-labs/unistyle'
import {
  type Align,
  type AlignX,
  type AlignY,
  computePosition,
  type OverlayPosition,
  type OverlayType,
  processVisibilityEvent,
} from './positionMath'

// The props and state on the page, for handlers that run later.
type Latest = {
  active: boolean
  isContentLoaded: boolean
  blocked: boolean
  disabled: boolean | undefined
  openOn: string
  closeOn: string
  type: OverlayType
  position: string
  align: Align
  alignX: AlignX
  alignY: AlignY
  offsetX: number
  offsetY: number
  rootSize: number
  onOpen: (() => void) | undefined
  onClose: (() => void) | undefined
  parent: { setBlocked?: () => void; setUnblocked?: () => void }
}

type Setters = {
  setActive: (active: boolean) => void
  setContentLoaded: (loaded: boolean) => void
  setBlockedCount: (update: (count: number) => number) => void
  setInnerAlignX: (align: AlignX) => void
  setInnerAlignY: (align: AlignY) => void
}

// Both handlers that follow a scroll or resize, at most once per `delay`.
export const throttleHandlers = (
  handlers: {
    updatePosition: () => void
    handleVisibility: (e: Event) => void
  },
  delay: number,
) => {
  const updatePosition = throttle(handlers.updatePosition, delay)
  const handleVisibility = throttle(handlers.handleVisibility, delay)
  return {
    delay,
    updatePosition,
    handleVisibility,
    cancel: () => {
      updatePosition.cancel()
      handleVisibility.cancel()
    },
  }
}

const isInside = (node: HTMLElement | null, e: Event): boolean => {
  const target = e?.target as Element | null
  return !!(node && target && (node === target || node.contains(target)))
}

const setSide = (
  el: HTMLElement,
  side: keyof OverlayPosition,
  values: OverlayPosition,
  rootSize: number,
) => {
  const size = values[side]
  // Sides without a value are reset, so none is left over when the overlay
  // flips direction (top → bottom would keep the old `top`).
  el.style[side] = size != null ? (value(size, rootSize) as string) : ''
}

// Everything of one overlay that isn't React state: its refs and its handlers.
// Created once per overlay, so no handler ever changes and none needs a hook
// of its own. They read `latest`, which every commit replaces.
const createOverlay = (setters: Setters) => {
  const { setActive, setBlockedCount, setContentLoaded } = setters
  const triggerRef: { current: HTMLElement | null } = { current: null }
  const contentRef: { current: HTMLElement | null } = { current: null }

  const showContent = () => setActive(true)
  const hideContent = () => setActive(false)
  const isTrigger = (e: Event) => isInside(triggerRef.current, e)
  const isContent = (e: Event) => isInside(contentRef.current, e)

  const overlay = {
    latest: {} as Latest,
    // Whether `onOpen` was called, and `onClose` not yet.
    wasActive: false,
    // The last press while open was outside of trigger and content.
    dismissedOutside: false,
    // While open: see `useScrollReposition`.
    throttled: null as ReturnType<typeof throttleHandlers> | null,
    // The click that opened the content.
    openingClick: null as Event | null,
    triggerRef,
    contentRef,
    showContent,
    hideContent,
    isTrigger,
    isContent,
    setBlocked: () => setBlockedCount((count) => count + 1),
    setUnblocked: () => setBlockedCount((count) => Math.max(0, count - 1)),

    // The content mounts later than the trigger, so its ref is also state.
    attachContent: (node: HTMLElement | null) => {
      contentRef.current = node
      setContentLoaded(!!node)
    },

    // Opens or closes, as `openOn` / `closeOn` say for this event.
    handleVisibility: (e: Event) => {
      const { active, blocked, disabled, openOn, closeOn } = overlay.latest
      if (blocked || disabled) return
      processVisibilityEvent(
        e,
        active,
        openOn,
        closeOn,
        isTrigger,
        isContent,
        showContent,
        hideContent,
      )
    },

    handleEscape: () => {
      if (!overlay.latest.blocked) hideContent()
    },

    // Measures trigger and content, and moves the content into place.
    updatePosition: () => {
      const { latest } = overlay
      const content = contentRef.current
      // Before measuring: in the flow the content is as wide as its container,
      // which flipped the alignment on open and back again a frame later.
      if (content) content.style.position = latest.position

      let values: OverlayPosition = {}
      if (latest.active && latest.isContentLoaded) {
        const result = computePosition(
          latest.type,
          latest.align,
          latest.alignX,
          latest.alignY,
          latest.offsetX,
          latest.offsetY,
          triggerRef.current,
          content,
          getAncestorOffset(content, latest.position),
        )
        if (result.resolvedAlignX) setters.setInnerAlignX(result.resolvedAlignX)
        if (result.resolvedAlignY) setters.setInnerAlignY(result.resolvedAlignY)
        values = result.pos
      }

      if (!content) return
      setSide(content, 'top', values, latest.rootSize)
      setSide(content, 'bottom', values, latest.rootSize)
      setSide(content, 'left', values, latest.rootSize)
      setSide(content, 'right', values, latest.rootSize)
    },
  }

  return overlay
}

// `getBoundingClientRect()` is relative to the viewport, but with `position:
// absolute` the content is placed relative to its offsetParent.
const getAncestorOffset = (content: HTMLElement | null, position: string) => {
  const parent = position === 'absolute' ? content?.offsetParent : null
  if (!parent || parent === document.body) return { top: 0, left: 0 }
  const { top, left } = parent.getBoundingClientRect()
  return { top, left }
}

export type OverlayInstance = ReturnType<typeof createOverlay>

export default createOverlay
