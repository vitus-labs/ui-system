import { useEffect } from 'react'

// Stack of currently open escape-enabled overlays (most recent last). Only the
// topmost one reacts to Escape so a single keypress closes one layer at a time.
const stack: symbol[] = []

// Calls `onEscape` on Escape while `enabled`, in the topmost overlay only.
// `onEscape` must not change between renders.
const useEscapeKey = (enabled: boolean, onEscape: () => void) => {
  useEffect(() => {
    if (!enabled) return undefined

    const token = Symbol('overlay')
    stack.push(token)

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stack[stack.length - 1] === token) onEscape()
    }

    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      const i = stack.indexOf(token)
      if (i !== -1) stack.splice(i, 1)
    }
  }, [enabled, onEscape])
}

export default useEscapeKey
