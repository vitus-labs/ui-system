import { throttle } from '@vitus-labs/core'
import { useEffect } from 'react'
import type { OverlayInstance } from './createOverlay'

type Config = {
  overlay: OverlayInstance
  active: boolean
  parentContainer: HTMLElement | null | undefined
  closeOn: string
  throttleDelay: number
}

// Keeps the open content in place while the window or `parentContainer`
// scrolls or resizes, or closes it (`closeOn: 'hover'`).
//
// Body-overflow lock is owned by `useScrollLock` (wired in useOverlay).
// Mixing it back in here previously activated synchronously and let
// useScrollLock capture 'hidden' as its "original" value — leaving the
// page silently scroll-locked on async-mount modals.
const useScrollReposition = ({
  overlay,
  active,
  parentContainer,
  closeOn,
  throttleDelay,
}: Config) => {
  useEffect(() => {
    if (!active) return undefined

    const updatePosition = throttle(overlay.updatePosition, throttleDelay)
    const handleVisibility = throttle(overlay.handleVisibility, throttleDelay)
    const onResize = () => updatePosition()
    const onScroll = (e: Event) => {
      updatePosition()
      handleVisibility(e)
    }

    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onScroll, { passive: true })
    parentContainer?.addEventListener('scroll', onScroll, { passive: true })

    // The parent can't scroll while the overlay is open, except when it is
    // hover-driven: it must keep scrolling so the overlay can close.
    const locked = closeOn !== 'hover' ? parentContainer : null
    const previousOverflow = locked?.style.overflow ?? ''
    if (locked) locked.style.overflow = 'hidden'

    return () => {
      updatePosition.cancel()
      handleVisibility.cancel()
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onScroll)
      parentContainer?.removeEventListener('scroll', onScroll)
      if (locked) locked.style.overflow = previousOverflow
    }
  }, [overlay, active, parentContainer, closeOn, throttleDelay])
}

export default useScrollReposition
