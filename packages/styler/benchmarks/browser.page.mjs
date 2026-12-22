/** Runs in the browser, once per library. Started by browser.bench.mjs. */
import { createElement as h } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const COMPONENTS = 40
const ELEMENTS = 1000
const theme = { colors: ['#111', '#222', '#333', '#444'], space: 8 }

// The page of page.bench.mjs. `seed` makes the CSS new, so nothing is cached.
const template = (styled, i, seed) => {
  const order = seed * COMPONENTS + i
  if (i % 8 === 0)
    return styled.div`display: flex; padding: ${(p) => p.theme.space}px; order: ${order}; color: ${(p) => p.theme.colors[1]};`
  if (i % 8 === 1)
    return styled.div`display: flex; margin: 4px; order: ${order}; color: ${(p) => p.theme.colors[p.$tone]};`
  return styled.div`display: flex; align-items: center; gap: 8px; padding: 12px 16px; order: ${order}; border-radius: 8px; &:hover { opacity: 0.9; } @media (min-width: 48em) { padding: 24px; }`
}

const plain = (i) => ({ $tone: _, ...props }) => h('div', { className: `c${i}`, ...props })

// The same tree for everybody: React places 1,000 children of the root one by
// one, but the children of a component in one go.
const NoProvider = ({ children }) => children

export const start = ({ styled, Provider = NoProvider }) => {
  const make = (seed) =>
    Array.from({ length: COMPONENTS }, (_, i) => (styled ? template(styled, i, seed) : plain(i)))

  const page = (components, tone) => {
    const children = []
    for (let i = 0; i < ELEMENTS; i++)
      children.push(h(components[i % COMPONENTS], { key: i, $tone: (i + tone) % 4 }))
    return h(Provider, { theme }, children)
  }

  const mountPage = (components, tone = 0) => {
    const host = document.body.appendChild(document.createElement('main'))
    const root = createRoot(host)
    // `render` alone only schedules the work. Without flushSync the clock
    // would stop before a single component has run.
    flushSync(() => root.render(page(components, tone)))
    return { host, root }
  }

  const check = (host) => {
    if (host.childElementCount !== ELEMENTS) throw new Error(`${host.childElementCount} elements rendered`)
    // Reading a style also makes every library start the next run from a
    // finished layout, not with work left over from this one.
    const { display } = getComputedStyle(host.lastElementChild)
    if (display !== (styled ? 'flex' : 'block')) throw new Error(`display is ${display}`)
  }

  const mount = (components) => {
    const before = performance.now()
    const { host, root } = mountPage(components)
    const time = performance.now() - before
    check(host)
    flushSync(() => root.unmount())
    host.remove()
    return time
  }

  const measure = (runs, warmup, step) => {
    for (let i = 0; i < warmup; i++) step(i)
    const times = Array.from({ length: runs }, (_, i) => step(warmup + i)).sort((a, b) => a - b)
    return times[runs >> 1]
  }

  const known = make(0)
  const again = measure(200, 100, () => mount(known))

  const live = mountPage(known)
  const update = measure(200, 100, (i) => {
    const before = performance.now()
    flushSync(() => live.root.render(page(known, i)))
    const time = performance.now() - before
    check(live.host)
    return time
  })
  flushSync(() => live.root.unmount())

  const first = measure(60, 30, (i) => mount(make(i + 1)))

  parent.postMessage({ first, again, update }, '*')
}
