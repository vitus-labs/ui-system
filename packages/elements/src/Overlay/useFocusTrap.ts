import { useEffect } from 'react'

export type UseFocusTrapOptions = {
  autoFocus?: boolean
}

export type UseFocusTrap = (
  ref: { current: HTMLElement | null },
  enabled?: boolean,
  options?: UseFocusTrapOptions,
) => void

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[contenteditable]:not([contenteditable="false"])',
  'video[controls]',
  'audio[controls]',
  'summary',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

// Active traps, most recent last. Shared by every copy of this hook
// (`@vitus-labs/hooks`, Overlay in `@vitus-labs/elements`, duplicate
// installs): only the topmost trap may handle Tab or move focus, otherwise
// a nested modal's trap and its parent's fight over it. `prev` is where
// focus returns when the trap closes.
type Entry = { prev: HTMLElement | null }
const stack: Entry[] = ((globalThis as any)[
  Symbol.for('vitus-labs.focus-traps')
] ??= [])

const close = (entry: Entry, container: HTMLElement) => {
  const i = stack.indexOf(entry)
  stack.splice(i, 1)
  const above = stack[i]
  if (!above) entry.prev?.focus?.()
  // Closed below an open trap: leave focus there, and have that trap return
  // to our opener instead of into this closed container.
  else if (container.contains(above.prev)) above.prev = entry.prev
}

const isTabbable = (el: HTMLElement, container: HTMLElement): boolean => {
  if (el.getAttribute('aria-disabled') === 'true') return false
  // Skip descendants of `hidden` / `inert` subtrees (attribute checks only —
  // no layout reads; this runs in the MutationObserver refresh, not on Tab).
  const excluded = el.closest('[hidden],[inert]')
  return !excluded || !container.contains(excluded)
}

const focusInto = (container: HTMLElement, first?: HTMLElement) => {
  if (!first && container.tabIndex < 0) container.tabIndex = -1
  const target = first ?? container
  target.focus()
}

// Where Tab must move focus to, or `undefined` to let the browser move it.
const getWrapTarget = (
  focusable: HTMLElement[],
  container: HTMLElement,
  backward: boolean,
): HTMLElement | undefined => {
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  const active = document.activeElement
  if (active && !container.contains(active)) return first
  if (active === (backward ? first : last)) return backward ? last : first
  return undefined
}

const useFocusTrap: UseFocusTrap = (ref, enabled = true, options) => {
  const autoFocus = options?.autoFocus !== false

  useEffect(() => {
    if (!enabled) return undefined
    const container = ref.current
    if (!container) return undefined

    let focusable: HTMLElement[] = []
    const refresh = () => {
      const all = container.querySelectorAll<HTMLElement>(FOCUSABLE)
      const result: HTMLElement[] = []
      // Index loop — `NodeList` iterator allocates; index access doesn't.
      for (let i = 0; i < all.length; i++) {
        const el = all[i]
        if (el && isTabbable(el, container)) result.push(el)
      }
      focusable = result
    }
    refresh()

    const observer = new MutationObserver(refresh)
    observer.observe(container, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['hidden', 'inert', 'disabled', 'tabindex', 'type'],
    })

    const entry: Entry = {
      prev: autoFocus ? (document.activeElement as HTMLElement | null) : null,
    }
    stack.push(entry)

    if (autoFocus) focusInto(container, focusable[0])

    const handler = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || stack[stack.length - 1] !== entry) return

      // Nothing tabbable inside — keep focus on the container instead of
      // letting Tab escape the modal.
      if (focusable.length === 0) {
        e.preventDefault()
        return
      }

      const target = getWrapTarget(focusable, container, e.shiftKey)
      if (target) {
        e.preventDefault()
        target.focus()
      }
    }

    document.addEventListener('keydown', handler)
    return () => {
      observer.disconnect()
      document.removeEventListener('keydown', handler)
      close(entry, container)
    }
  }, [ref, enabled, autoFocus])
}

export default useFocusTrap
