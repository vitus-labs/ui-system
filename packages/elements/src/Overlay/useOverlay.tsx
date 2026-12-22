/**
 * Core hook powering the Overlay component. Manages open/close state, DOM
 * event listeners (click, hover, scroll, resize, ESC key), and dynamic
 * positioning of overlay content relative to its trigger. Supports dropdown,
 * tooltip, popover, and modal types with automatic edge-of-viewport flipping.
 *
 * Pure positioning math lives in `./positionMath`. Event-listener concerns
 * live in dedicated hooks: `./useEscapeKey`, `./useHoverListeners`,
 * `./useScrollReposition`.
 */
import { context, throttle } from '@vitus-labs/core'
import { value } from '@vitus-labs/unistyle'
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import useIsomorphicLayoutEffect from '~/useIsomorphicLayoutEffect'
import Provider, { useOverlayContext } from './context'
import {
  type Align,
  type AlignX,
  type AlignY,
  computePosition,
  type OverlayPosition,
  type OverlayType,
  processVisibilityEvent,
} from './positionMath'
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

const isNodeOrChildOf = (
  node: HTMLElement | null,
  target: Element | null,
): boolean => !!(node && target && (node.contains(target) || target === node))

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
  const ctx = useOverlayContext()
  const [isContentLoaded, setContentLoaded] = useState(false)

  const [innerAlignX, setInnerAlignX] = useState(alignX)
  const [innerAlignY, setInnerAlignY] = useState(alignY)

  const [blockedCount, setBlockedCount] = useState(0)
  const blocked = blockedCount > 0
  const [active, setActive] = useState(isOpen)

  const triggerRef = useRef<HTMLElement>(null)
  const contentRef = useRef<HTMLElement>(null)

  const setBlocked = useCallback(() => setBlockedCount((c) => c + 1), [])
  const setUnblocked = useCallback(
    () => setBlockedCount((c) => Math.max(0, c - 1)),
    [],
  )

  const showContent = useCallback(() => setActive(true), [])
  const hideContent = useCallback(() => setActive(false), [])

  // For position: absolute, getBoundingClientRect() returns viewport-relative
  // values but the element is positioned relative to its offsetParent.
  // We need to subtract the offsetParent's viewport rect to get correct coords.
  const getAncestorOffset = useCallback(() => {
    if (position !== 'absolute' || !contentRef.current) {
      return { top: 0, left: 0 }
    }

    const offsetParent = contentRef.current.offsetParent as HTMLElement | null
    if (!offsetParent || offsetParent === document.body) {
      return { top: 0, left: 0 }
    }

    const rect = offsetParent.getBoundingClientRect()
    return { top: rect.top, left: rect.left }
  }, [position])

  const calculateContentPosition = useCallback(() => {
    if (!active || !isContentLoaded) return {}

    const result = computePosition(
      type,
      align,
      alignX,
      alignY,
      offsetX,
      offsetY,
      triggerRef.current,
      contentRef.current,
      getAncestorOffset(),
    )

    if (result.resolvedAlignX) setInnerAlignX(result.resolvedAlignX)
    if (result.resolvedAlignY) setInnerAlignY(result.resolvedAlignY)

    return result.pos
  }, [
    isContentLoaded,
    active,
    align,
    alignX,
    alignY,
    offsetX,
    offsetY,
    type,
    getAncestorOffset,
  ])

  const assignContentPosition = useCallback(
    (values: OverlayPosition = {}) => {
      if (!contentRef.current) return

      const el = contentRef.current
      const setValue = (param?: string | number) =>
        value(param, rootSize) as string

      // Reset all directional properties first, then apply only the ones
      // present in `values`. This prevents stale values lingering when the
      // overlay flips direction (e.g. top→bottom leaves old `top` behind).
      el.style.top = values.top != null ? setValue(values.top) : ''
      el.style.bottom = values.bottom != null ? setValue(values.bottom) : ''
      el.style.left = values.left != null ? setValue(values.left) : ''
      el.style.right = values.right != null ? setValue(values.right) : ''
    },
    [rootSize],
  )

  const setContentPosition = useCallback(() => {
    // Before measuring: in the flow the content is as wide as its container,
    // which flipped the alignment on open and back again a frame later.
    if (contentRef.current) contentRef.current.style.position = position
    assignContentPosition(calculateContentPosition())
  }, [assignContentPosition, calculateContentPosition, position])

  // Stable per-ref predicates — created once, reused across every event.
  const isTriggerOrChild = useCallback(
    (e: Event) =>
      isNodeOrChildOf(triggerRef.current, e?.target as Element | null),
    [],
  )
  const isContentOrChild = useCallback(
    (e: Event) =>
      isNodeOrChildOf(contentRef.current, e?.target as Element | null),
    [],
  )

  const handleVisibilityByEventType = useCallback(
    (e: Event) => {
      if (blocked || disabled) return
      processVisibilityEvent(
        e,
        active,
        openOn,
        closeOn,
        isTriggerOrChild,
        isContentOrChild,
        showContent,
        hideContent,
      )
    },
    [
      active,
      blocked,
      disabled,
      openOn,
      closeOn,
      hideContent,
      showContent,
      isTriggerOrChild,
      isContentOrChild,
    ],
  )

  // Use refs to avoid stale closures in throttled callbacks.
  // The throttled wrappers are stable (only recreated if throttleDelay changes),
  // but always call the latest version of the underlying function via the ref.
  const latestSetContentPosition = useRef(setContentPosition)
  latestSetContentPosition.current = setContentPosition

  const latestHandleVisibility = useRef(handleVisibilityByEventType)
  latestHandleVisibility.current = handleVisibilityByEventType

  const handleContentPosition = useMemo(
    () => throttle(() => latestSetContentPosition.current(), throttleDelay),
    [throttleDelay],
  )

  // Stable click handler — uses ref so the window listener is never re-attached.
  const handleClick = useCallback(
    (e: Event) => latestHandleVisibility.current(e),
    [],
  )

  const handleVisibility = useMemo(
    () =>
      throttle((e: Event) => latestHandleVisibility.current(e), throttleDelay),
    [throttleDelay],
  )

  // ----------------------------------------------------------------------
  // Effects: prop sync, initial positioning, lifecycle, focus management
  // ----------------------------------------------------------------------

  useEffect(() => {
    setInnerAlignX(alignX)
    setInnerAlignY(alignY)
    if (disabled) hideContent()
  }, [disabled, alignX, alignY, hideContent])

  // Layout effect: position before paint so content never flashes at its
  // default (unpositioned) location.
  useIsomorphicLayoutEffect(() => {
    if (!active || !isContentLoaded) return undefined

    // First call positions immediately; the rAF callback re-measures after
    // the browser has had a chance to reflow, catching any geometry changes
    // caused by the initial positioning (e.g. content becoming visible).
    setContentPosition()
    const rafId = requestAnimationFrame(() => setContentPosition())
    return () => cancelAnimationFrame(rafId)
  }, [active, isContentLoaded, setContentPosition])

  // Ref-capture lifecycle callbacks — consumers typically pass inline arrows,
  // so including them in the dep array re-runs the effect every parent render
  // and fires spurious `onClose`/`setUnblocked` cleanup while the overlay
  // is still open.
  const latestOnOpen = useRef(onOpen)
  latestOnOpen.current = onOpen
  const latestOnClose = useRef(onClose)
  latestOnClose.current = onClose

  // Context is read through a ref so a parent's context identity change
  // (e.g. `blocked` flipping) never re-runs the transition effect.
  const ctxRef = useRef(ctx)
  ctxRef.current = ctx
  const typeRef = useRef(type)
  typeRef.current = type
  const hoverRef = useRef(openOn === 'hover' || closeOn === 'hover')
  hoverRef.current = openOn === 'hover' || closeOn === 'hover'

  // Whether the last pointerdown while open landed outside trigger + content
  // (i.e. the user dismissed by clicking elsewhere). Tracked explicitly
  // because Safari doesn't focus clicked buttons, so `activeElement` alone
  // can't tell "clicked another control" from "focus was lost".
  const pointerOutsideRef = useRef(false)
  useEffect(() => {
    if (!active) return undefined
    pointerOutsideRef.current = false
    const onPointerDown = (e: Event) => {
      pointerOutsideRef.current = !isTriggerOrChild(e) && !isContentOrChild(e)
    }
    const onKeyDown = () => {
      pointerOutsideRef.current = false
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKeyDown, true)
    }
  }, [active, isTriggerOrChild, isContentOrChild])

  // Modals restore focus via `useFocusTrap`. For dropdowns/popovers, hand
  // focus back to the trigger — but only when focus was lost with the content
  // (inside it, or reset to body), and never when the user dismissed by
  // clicking outside: their focus (or lack of it) is left alone.
  const restoreFocusToTrigger = () => {
    if (typeRef.current === 'modal' || typeRef.current === 'tooltip') return
    if (hoverRef.current || pointerOutsideRef.current) return
    const trigger = triggerRef.current
    if (!trigger || typeof trigger.focus !== 'function') return
    const current = document.activeElement
    const content = contentRef.current
    if (
      !current ||
      current === document.body ||
      (content?.contains(current) ?? false)
    ) {
      trigger.focus()
    }
  }

  // Track previous active state so callbacks only fire on actual transitions.
  const prevActiveRef = useRef(false)
  // biome-ignore lint/correctness/useExhaustiveDependencies: ctx/handlers are read via refs on purpose; effect must run on `active` transitions only
  useEffect(() => {
    const wasActive = prevActiveRef.current
    prevActiveRef.current = active

    if (active && !wasActive) {
      latestOnOpen.current?.()
      ctxRef.current.setBlocked?.()
    } else if (!active && wasActive) {
      setContentLoaded(false)
      latestOnClose.current?.()
      ctxRef.current.setUnblocked?.()
      restoreFocusToTrigger()
    } else if (!active) {
      setContentLoaded(false)
    }
  }, [active])

  // Unmount-only: if still active when unmounted, notify once.
  useEffect(
    () => () => {
      if (prevActiveRef.current) {
        prevActiveRef.current = false
        latestOnClose.current?.()
        ctxRef.current.setUnblocked?.()
      }
    },
    [],
  )

  // Modal a11y — trap Tab + lock page scroll while open. Both hooks
  // no-op when `enabled` is false, so non-modal overlays pay nothing.
  const modalActive = type === 'modal' && active && isContentLoaded
  useFocusTrap(contentRef, modalActive)
  useScrollLock(modalActive)

  useEscapeKey(closeOnEsc, active, blocked, hideContent)

  useScrollReposition({
    active,
    parentContainer,
    closeOn,
    handleContentPosition,
    handleVisibility,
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
  const openingClickRef = useRef<Event | null>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: isContentLoaded re-runs the effect when the trigger ref may have been (re)attached, matching useHoverListeners
  useEffect(() => {
    if (blocked || disabled) return undefined

    if (!active) {
      if (openOn !== 'click') return undefined
      const trigger = triggerRef.current
      if (!trigger) return undefined
      const onTriggerClick = (e: Event) => {
        openingClickRef.current = e
        handleClick(e)
      }
      trigger.addEventListener('click', onTriggerClick)
      return () => trigger.removeEventListener('click', onTriggerClick)
    }

    if (openOn !== 'click' && !CLICK_CLOSE_KINDS.has(closeOn)) return undefined

    const onDocumentClick = (e: Event) => {
      if (e === openingClickRef.current) return
      handleClick(e)
    }
    document.addEventListener('click', onDocumentClick)
    return () => document.removeEventListener('click', onDocumentClick)
  }, [active, isContentLoaded, openOn, closeOn, blocked, disabled, handleClick])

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

  // hack-ish way to load content correctly on the first load
  // as `contentRef` is loaded dynamically
  const contentRefCallback = useCallback((node: HTMLElement | null) => {
    contentRef.current = node
    setContentLoaded(!!node)
  }, [])

  return {
    triggerRef,
    contentRef: contentRefCallback,
    active,
    align,
    alignX: innerAlignX,
    alignY: innerAlignY,
    showContent,
    hideContent,
    blocked,
    setBlocked,
    setUnblocked,
    Provider,
  }
}

export default useOverlay
