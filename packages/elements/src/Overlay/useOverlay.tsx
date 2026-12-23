/**
 * Core hook powering the Overlay component. Manages open/close state, DOM
 * event listeners (click, hover, scroll, resize, ESC key), and dynamic
 * positioning of overlay content relative to its trigger. Supports dropdown,
 * tooltip, popover, and modal types with automatic edge-of-viewport flipping.
 *
 * Pure positioning math lives in `./positionMath`, refs and handlers in
 * `./createOverlay`. Event-listener concerns live in dedicated hooks:
 * `./useEscapeKey`, `./useHoverListeners`, `./useScrollReposition`.
 *
 * Most overlays on a page are closed, and each of them runs this hook on every
 * render: keep the number of hooks low.
 */
import { context } from '@vitus-labs/core'
import {
  useContext,
  useEffect,
  useInsertionEffect,
  useRef,
  useState,
} from 'react'
import useIsomorphicLayoutEffect from '~/useIsomorphicLayoutEffect'
import Provider, { useOverlayContext } from './context'
import createOverlay, { type OverlayInstance } from './createOverlay'
import type { Align, AlignX, AlignY, OverlayType } from './positionMath'
import useEscapeKey from './useEscapeKey'
import useFocusTrap from './useFocusTrap'
import useHoverListeners from './useHoverListeners'
import useScrollLock from './useScrollLock'
import useScrollReposition from './useScrollReposition'

// Hoisted: closeOn values that count as "click-driven close". Inlined
// previously, allocating a fresh 3-element array on each click-listener
// useEffect re-run.
const CLICK_CLOSE_KINDS: ReadonlySet<string> = new Set([
  'click',
  'clickOnTrigger',
  'clickOutsideContent',
])

// Modals restore focus via `useFocusTrap`. For dropdowns/popovers, hand
// focus back to the trigger — but only when focus was lost with the content
// (inside it, or reset to body), and never when the user dismissed by
// clicking outside: their focus (or lack of it) is left alone.
const restoreFocusToTrigger = ({
  latest: { type, openOn, closeOn },
  triggerRef,
  contentRef,
}: OverlayInstance) => {
  if (type === 'modal' || type === 'tooltip') return
  if (openOn === 'hover' || closeOn === 'hover') return
  const trigger = triggerRef.current
  if (!trigger || typeof trigger.focus !== 'function') return
  const focused = document.activeElement
  if (
    !focused ||
    focused === document.body ||
    contentRef.current?.contains(focused)
  ) {
    trigger.focus()
  }
}

export type UseOverlayProps = Partial<{
  /**
   * Defines default state whether **Overlay** component should be active.
   * @defaultValue `false`
   */
  isOpen: boolean
  /**
   * Defines `event` when **Overlay** is supposed to be open.
   *
   * When `manual` is set, callbacks needs to be applied to make it working.
   * @defaultValue `click`
   */
  openOn: 'click' | 'hover' | 'manual'
  /**
   * Defines `event` when **Overlay** is supposed to be closed.
   * @defaultValue `click`
   */
  closeOn:
    | 'click'
    | 'clickOnTrigger'
    | 'clickOutsideContent'
    | 'hover'
    | 'manual'

  /**
   * Defines what type of **Overlay** will be created. Type `modal`
   * has different positioning calculations than others.
   * @defaultValue `dropdown`
   */
  type: OverlayType
  /**
   * Defines how `content` is treated regarding CSS positioning.
   * @defaultValue `fixed`
   */
  position: 'absolute' | 'fixed' | 'relative' | 'static'
  /**
   * Defines from which side is `content` aligned to `trigger` (top, left, bottom, right).
   * For more specific alignment configuration can be used `alignX` and/or `alignY` prop.
   * @defaultValue `bottom`
   */
  align: Align
  /**
   * Defines how `content` is aligned to `trigger` on axis X
   * @defaultValue `left`
   */
  alignX: AlignX
  /**
   * Defines how `content` is aligned to `trigger` on axis Y
   * @defaultValue `bottom`
   */
  alignY: AlignY
  /**
   * Defines `margin` from trigger on axis X.
   * @defaultValue `0`
   */
  offsetX: number
  /**
   * Defines `margin` from trigger on axis Y.
   * @defaultValue `0`
   */
  offsetY: number
  /**
   * Performance helper. Value defined in milliseconds for `throttling`
   * recalculations
   * @defaultValue `200`
   */
  throttleDelay: number
  /**
   * A valid HTML element. Prop can be used for ability to handle properly
   * scrolling inside custom scrollable HTML element.
   */
  parentContainer: HTMLElement | null
  /**
   * Defines whether active **Overlay** is supposed to be closed on pressing
   * `ESC` key.
   * @defaultValue `true`
   */
  closeOnEsc: boolean
  /**
   * Delay in milliseconds before hiding content on hover leave. Bridges the
   * gap between trigger and content elements to prevent flicker.
   * @defaultValue `100`
   */
  hoverDelay: number
  /**
   * When set to `true`, **Overlay** is automatically closed and is blocked for
   * being opened.
   */
  disabled: boolean
  /**
   * A callback hook to be called when **Overlay** is being opened. Does not
   * accept any arguments.
   */
  onOpen: () => void
  /**
   * A callback hook to be called when **Overlay** is being closed. Does not
   * accept any arguments.
   */
  onClose: () => void
}>

const useOverlay = ({
  isOpen = false,
  openOn = 'click',
  closeOn = 'click',
  type = 'dropdown',
  position = 'fixed',
  align = 'bottom',
  alignX = 'left',
  alignY = 'bottom',
  offsetX = 0,
  offsetY = 0,
  throttleDelay = 200,
  parentContainer,
  closeOnEsc = true,
  hoverDelay = 100,
  disabled,
  onOpen,
  onClose,
}: Partial<UseOverlayProps> = {}) => {
  const { rootSize } = useContext(context) as { rootSize: number }
  const parent = useOverlayContext()
  const [isContentLoaded, setContentLoaded] = useState(false)
  const [innerAlignX, setInnerAlignX] = useState(alignX)
  const [innerAlignY, setInnerAlignY] = useState(alignY)
  const [blockedCount, setBlockedCount] = useState(0)
  const [active, setActive] = useState(isOpen)
  const blocked = blockedCount > 0

  const ref = useRef<OverlayInstance>(null)
  ref.current ??= createOverlay({
    setActive,
    setBlockedCount,
    setContentLoaded,
    setInnerAlignX,
    setInnerAlignY,
  })
  const overlay = ref.current
  const { triggerRef, contentRef, showContent, hideContent } = overlay
  const latest = {
    active,
    isContentLoaded,
    blocked,
    disabled,
    openOn,
    closeOn,
    type,
    position,
    align,
    alignX,
    alignY,
    offsetX,
    offsetY,
    rootSize,
    onOpen,
    onClose,
    parent,
  }
  // Only what is on the page counts: React can throw a render away. Runs before
  // every other effect.
  useInsertionEffect(() => {
    overlay.latest = latest
  })

  // ----------------------------------------------------------------------
  // Effects: prop sync, initial positioning, lifecycle, focus management
  // ----------------------------------------------------------------------

  useEffect(() => {
    setInnerAlignX(alignX)
    setInnerAlignY(alignY)
    if (disabled) setActive(false)
  }, [disabled, alignX, alignY])

  // Layout effect: position before paint so content never flashes at its
  // default (unpositioned) location.
  useIsomorphicLayoutEffect(() => {
    if (!active || !isContentLoaded) return undefined

    // First call positions immediately; the rAF callback re-measures after
    // the browser has had a chance to reflow, catching any geometry changes
    // caused by the initial positioning (e.g. content becoming visible).
    overlay.updatePosition()
    const rafId = requestAnimationFrame(overlay.updatePosition)
    return () => cancelAnimationFrame(rafId)
  }, [
    active,
    isContentLoaded,
    type,
    position,
    align,
    alignX,
    alignY,
    offsetX,
    offsetY,
    rootSize,
  ])

  // Callbacks and context are read from `latest`: consumers typically pass
  // inline arrows, and the parent's context changes when it gets blocked.
  // Neither may end this effect while the overlay is still open.
  useEffect(() => {
    const { latest } = overlay
    const { wasActive } = overlay
    overlay.wasActive = active

    if (!active) {
      setContentLoaded(false)
      if (wasActive) {
        latest.onClose?.()
        latest.parent.setUnblocked?.()
        if (!overlay.dismissedOutside) restoreFocusToTrigger(overlay)
      }
      return undefined
    }

    // Whether the last pointerdown while open landed outside trigger + content
    // (i.e. the user dismissed by clicking elsewhere). Tracked explicitly
    // because Safari doesn't focus clicked buttons, so `activeElement` alone
    // can't tell "clicked another control" from "focus was lost".
    overlay.dismissedOutside = false
    const onPointerDown = (e: Event) => {
      overlay.dismissedOutside = !overlay.isTrigger(e) && !overlay.isContent(e)
    }
    const onKeyDown = () => {
      overlay.dismissedOutside = false
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKeyDown, true)

    if (!wasActive) {
      latest.onOpen?.()
      latest.parent.setBlocked?.()
    }
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKeyDown, true)
      overlay.throttled?.cancel()
    }
  }, [active, overlay])

  // Unmount-only: if still active when unmounted, notify once.
  useEffect(
    () => () => {
      if (!overlay.wasActive) return
      overlay.wasActive = false
      overlay.latest.onClose?.()
      overlay.latest.parent.setUnblocked?.()
    },
    [overlay],
  )

  // Modal a11y — trap Tab + lock page scroll while open. Both hooks
  // no-op when `enabled` is false, so non-modal overlays pay nothing.
  const modalActive = type === 'modal' && active && isContentLoaded
  useFocusTrap(contentRef, modalActive)
  useScrollLock(modalActive)

  useEscapeKey(closeOnEsc && active, overlay.handleEscape)

  useScrollReposition({
    overlay,
    active,
    parentContainer,
    closeOn,
    throttleDelay,
  })

  // Click-based open/close.
  // - Closed: the only click that matters is one on the trigger (openOn
  //   'click'), so listen on the trigger element only. A page with hundreds
  //   of closed click-to-open overlays then pays nothing per document click.
  // - Open: listen on `document` (matches useEscapeKey + useFocusTrap; one
  //   fewer propagation hop than `window`) — needed for click-outside.
  // The click that opens the overlay can re-render + attach the document
  // listener before it bubbles to `document` (sync-lane passive effects in a
  // real browser), so that same event is ignored by the document listener.
  // biome-ignore lint/correctness/useExhaustiveDependencies: isContentLoaded re-runs the effect when the trigger ref may have been (re)attached, matching useHoverListeners
  useEffect(() => {
    if (blocked || disabled) return undefined

    if (!active) {
      if (openOn !== 'click') return undefined
      const trigger = triggerRef.current
      if (!trigger) return undefined
      const onTriggerClick = (e: Event) => {
        overlay.openingClick = e
        overlay.handleVisibility(e)
      }
      trigger.addEventListener('click', onTriggerClick)
      return () => trigger.removeEventListener('click', onTriggerClick)
    }

    if (openOn !== 'click' && !CLICK_CLOSE_KINDS.has(closeOn)) return undefined

    const onDocumentClick = (e: Event) => {
      if (e !== overlay.openingClick) overlay.handleVisibility(e)
    }
    document.addEventListener('click', onDocumentClick)
    return () => document.removeEventListener('click', onDocumentClick)
  }, [active, isContentLoaded, openOn, closeOn, blocked, disabled, overlay])

  useHoverListeners({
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
  })

  return {
    triggerRef,
    contentRef: overlay.attachContent,
    active,
    align,
    alignX: innerAlignX,
    alignY: innerAlignY,
    showContent,
    hideContent,
    blocked,
    setBlocked: overlay.setBlocked,
    setUnblocked: overlay.setUnblocked,
    Provider,
  }
}

export default useOverlay
