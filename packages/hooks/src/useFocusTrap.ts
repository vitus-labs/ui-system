import { useEffect } from 'react'
import useRefElement from './useRefElement'

export type UseFocusTrapOptions = {
  /**
   * If true, on enable: move focus to the first focusable element inside
   * the container (or the container itself when none exist). Restores focus
   * to the previously-active element on disable. Default `true`.
   */
  autoFocus?: boolean
}

export type UseFocusTrap = (
  ref: { current: HTMLElement | null },
  enabled?: boolean,
  options?: UseFocusTrapOptions,
) => void

// Widened from the prior selector to include common interactive elements
// the original missed (contenteditable, native media controls, <summary>).
// `aria-disabled` is filtered at refresh time because CSS attribute
// selectors don't honor falsy values uniformly across browsers.
const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[contenteditable]:not([contenteditable="false"])',
  'video[controls]',
  'audio[controls]',
  'summary',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

const FOCUSABLE_ATTRS = [
  'disabled',
  'tabindex',
  'aria-disabled',
  'contenteditable',
  'href',
  'hidden',
]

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

// Only filter `aria-disabled="true"` here — a CSS attribute selector
// can't reliably exclude that. Visibility (display:none / hidden parents)
// is left to the consumer because reading `offsetParent` is a layout
// thrash in production and unreliable under jsdom (no layout engine).
const isTabbable = (el: HTMLElement): boolean =>
  el.getAttribute('aria-disabled') !== 'true'

// Safari's Tab skips buttons, links and checkboxes unless the user turned on
// "Press Tab to highlight each item", so its own move can leave the container.
const isSafari = () => navigator.vendor.startsWith('Apple')

// Tab moves between the parts of these before it leaves them.
const HAS_INNER_STOPS =
  'video,audio,input[type^="date"],input[type="time"],input[type="month"],input[type="week"]'

// Tab enters a radio group at its checked radio.
const isPassedOver = (el: HTMLElement, focusable: HTMLElement[]) => {
  const { type, name, checked } = el as HTMLInputElement
  return (
    type === 'radio' &&
    !checked &&
    focusable.some((other) => {
      const o = other as HTMLInputElement
      return o.type === 'radio' && o.name === name && o.checked
    })
  )
}

/**
 * Moves focus to the next trapped element, wrapping around. Returns `false`
 * to let the browser move it (between two trapped elements). Elements that
 * don't take focus (hidden with CSS) are passed over.
 */
const moveFocus = (focusable: HTMLElement[], backward: boolean): boolean => {
  const count = focusable.length
  const active = document.activeElement
  const index = focusable.indexOf(active as HTMLElement)
  const atEdge = index === (backward ? 0 : count - 1)
  // `-1`: focus escaped (e.g. a click outside), or sits on the container or a
  // non-tabbable descendant. Native Tab could leave the container from there.
  if (
    index !== -1 &&
    !atEdge &&
    (!isSafari() || active?.matches(HAS_INNER_STOPS))
  )
    return false

  const step = backward ? -1 : 1
  const from = index === -1 && backward ? 0 : index
  for (let i = 1; i <= count; i++) {
    const el = focusable[(from + step * i + count) % count] as HTMLElement
    if (isPassedOver(el, focusable)) continue
    el.focus()
    if ((el.getRootNode() as Document).activeElement === el) break
  }
  return true
}

/**
 * Traps keyboard focus within the referenced container.
 * Tab and Shift+Tab cycle through focusable elements inside.
 * Useful for modals, dialogs, and dropdown menus.
 *
 * With `autoFocus` (default `true`), focus moves INTO the container on
 * enable and is restored to the previously-focused element on disable —
 * matching the Dialog WAI-ARIA pattern. Pair with `useScrollLock` for full
 * modal a11y.
 *
 * Focusable elements are cached and only re-queried when DOM mutations
 * inside the container add/remove nodes — not on every Tab keypress.
 */
const useFocusTrap: UseFocusTrap = (ref, enabled = true, options) => {
  const autoFocus = options?.autoFocus !== false
  // Tracked as state so a container that mounts after the hook is trapped.
  const container = useRefElement(ref)

  useEffect(() => {
    if (!enabled) return undefined
    if (!container) return undefined

    let focusable: HTMLElement[] = []
    const refresh = () => {
      const all = container.querySelectorAll<HTMLElement>(FOCUSABLE)
      const result: HTMLElement[] = []
      for (const el of all) if (isTabbable(el)) result.push(el)
      focusable = result
    }
    refresh()

    // Re-query only when the container's DOM tree changes (rare),
    // not on every Tab keypress.
    const observer = new MutationObserver(refresh)
    observer.observe(container, {
      childList: true,
      subtree: true,
      // Elements toggling disabled/hidden/etc. change focusability without
      // any child being added or removed.
      attributes: true,
      attributeFilter: FOCUSABLE_ATTRS,
    })

    // Make the container focusable if it isn't already, then focus it.
    const focusContainer = () => {
      if (container.tabIndex < 0) container.tabIndex = -1
      container.focus()
    }

    // Save current focus and move it into the container.
    const entry: Entry = {
      prev: autoFocus ? (document.activeElement as HTMLElement | null) : null,
    }
    stack.push(entry)
    if (autoFocus) {
      if (focusable.length > 0) {
        // biome-ignore lint/style/noNonNullAssertion: length > 0 guarantees [0]
        focusable[0]!.focus()
      } else {
        focusContainer()
      }
    }

    const handler = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || stack[stack.length - 1] !== entry) return

      // Nothing tabbable inside: swallow Tab entirely so focus can't leave,
      // and pull it back onto the container if it already escaped.
      if (focusable.length === 0) {
        e.preventDefault()
        if (!container.contains(document.activeElement)) focusContainer()
        return
      }

      if (moveFocus(focusable, e.shiftKey)) e.preventDefault()
    }

    document.addEventListener('keydown', handler)
    return () => {
      observer.disconnect()
      document.removeEventListener('keydown', handler)
      close(entry, container)
    }
  }, [container, enabled, autoFocus])
}

export default useFocusTrap
