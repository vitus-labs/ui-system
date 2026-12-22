import { useEffect } from 'react'

export type UseScrollLock = (enabled: boolean) => void

// Reference counter shared by every copy of this hook (`@vitus-labs/hooks`,
// Overlay in `@vitus-labs/elements`, duplicate installs): they all lock the
// same body, and separate counters restored each other's `hidden`.
const lock: { count: number; overflow: string } = ((globalThis as any)[
  Symbol.for('vitus-labs.scroll-lock')
] ??= { count: 0, overflow: '' })

/**
 * Locks page scroll by setting `overflow: hidden` on `document.body`.
 * Uses a reference counter so concurrent locks don't clobber each other.
 */
const useScrollLock: UseScrollLock = (enabled) => {
  useEffect(() => {
    if (!enabled) return undefined

    const { style } = document.body
    if (lock.count++ === 0) lock.overflow = style.overflow
    style.overflow = 'hidden'

    return () => {
      if (--lock.count === 0) style.overflow = lock.overflow
    }
  }, [enabled])
}

export default useScrollLock
