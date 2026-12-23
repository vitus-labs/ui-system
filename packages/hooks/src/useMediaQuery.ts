import { useSyncExternalStore } from 'react'

export type UseMediaQuery = (query: string) => boolean

type Store = {
  matchMedia: unknown
  subscribe: (onChange: () => void) => () => void
  getSnapshot: () => boolean
}

const noMatch = () => false

// matchMedia unavailable: nothing to subscribe to
const EMPTY: Store = {
  matchMedia: undefined,
  subscribe: () => () => undefined,
  getSnapshot: noMatch,
}

// The queries in use. Every component asking for the same query shares one
// `MediaQueryList` and one listener: the browser checks each list on every
// resize, and a page can hold hundreds of components that ask for
// `prefers-reduced-motion`.
const stores = new Map<string, Store>()

const createStore = (query: string): Store => {
  const { matchMedia } = window
  const mql = window.matchMedia(query)
  const listeners = new Set<() => void>()
  const notify = () => {
    for (const listener of [...listeners]) listener()
  }

  const store: Store = {
    matchMedia,
    subscribe: (onChange) => {
      if (listeners.size === 0) {
        // Also when it comes back after the last component left
        stores.set(query, store)
        mql.addEventListener('change', notify)
      }
      listeners.add(onChange)
      return () => {
        listeners.delete(onChange)
        if (listeners.size > 0) return
        mql.removeEventListener('change', notify)
        if (stores.get(query) === store) stores.delete(query)
      }
    },
    // `matches` is live, no need to keep the value
    getSnapshot: () => mql.matches,
  }
  return store
}

const getStore = (query: string): Store => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function')
    return EMPTY
  let store = stores.get(query)
  // Another `matchMedia`: a test replaced its mock
  if (store?.matchMedia !== window.matchMedia) {
    store = createStore(query)
    stores.set(query, store)
  }
  return store as Store
}

/**
 * Subscribes to a CSS media query and returns whether it currently matches.
 * Uses `window.matchMedia` with an event listener for live updates.
 *
 * Built on `useSyncExternalStore`, so it is hydration-safe: the server and
 * the hydrating client render `false`, then React immediately re-renders
 * with the real value. Client-only renders (no SSR) get the real value on
 * the very first render.
 */
const useMediaQuery: UseMediaQuery = (query) => {
  const { subscribe, getSnapshot } = getStore(query)
  return useSyncExternalStore(subscribe, getSnapshot, noMatch)
}

export default useMediaQuery
