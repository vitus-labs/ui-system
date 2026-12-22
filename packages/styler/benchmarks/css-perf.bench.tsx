/**
 * CSS-in-JS perf microbench — `@vitus-labs/styler` vs styled-components vs Emotion.
 *
 * Run from the styler package: `bun run bench`.
 *
 * Six scenarios × three libraries, measured via tinybench. Each lib is
 * forced to do equivalent work (render + serialize CSS or render + inject
 * into DOM):
 *
 * SSR scenarios (renderToString):
 *   1. ssr-static   — template with no function interpolations.
 *   2. ssr-dynamic  — template reads a prop via function interpolation.
 *   3. ssr-themed   — template reads from ThemeProvider context.
 *
 * Client scenarios (jsdom + react-dom/client). To compare libraries, prefer
 * `bun run bench:browser`, which uses a real one:
 *   4. csr-mount    — createRoot + render fresh tree.
 *   5. csr-update   — render initial tree, then update props N times.
 *   6. csr-many     — mount many different components per tick (cache-bust).
 *
 * `styled-components` does NOT use React 19 `<style precedence>` — it
 * emits class names only and defers CSS collection. For a fair SSR
 * comparison, the sc paths wrap each render in `ServerStyleSheet` and
 * call `getStyleTags()` so the work matches styler/emotion's inline
 * style-tag emission.
 *
 * Numbers are per-tick (each tick runs N renders). Divide ms/op by N for
 * per-render cost.
 */

// ─── One process for the server rows, one for the browser rows ───────
// Every library decides on import whether it is on a server. So the browser
// rows need a `document` before the import, and the server rows must not have
// one. Static imports would run first, whatever stands above them.
import { spawnSync } from 'node:child_process'
import type { Root } from 'react-dom/client'

const side = process.argv[2]
if (!side) {
  for (const s of ['server', 'browser']) {
    const { status } = spawnSync(process.execPath, [import.meta.path, s], {
      stdio: 'inherit',
    })
    if (status) process.exit(status)
  }
  process.exit(0)
}
const IS_BROWSER = side === 'browser'

if (IS_BROWSER) {
  const { JSDOM } = await import('jsdom')
  const { window } = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'http://localhost/',
    pretendToBeVisual: true,
  })
  const { document, navigator, HTMLElement, Element, Node } = window
  Object.assign(globalThis, {
    window,
    document,
    navigator,
    HTMLElement,
    Element,
    Node,
    getComputedStyle: window.getComputedStyle,
  })
}

const { default: React } = await import('react')
const { flushSync } = await import('react-dom')
const { renderToString } = await import('react-dom/server')
const { createRoot } = await import('react-dom/client')
const { Bench } = await import('tinybench')
const { ThemeProvider: StylerProvider, styled: stylerStyled } = await import(
  '../lib/index.js'
)
const {
  default: scStyled,
  ServerStyleSheet,
  ThemeProvider: ScProvider,
} = await import('styled-components')
const { ThemeProvider: EmProvider } = await import('@emotion/react')
const { default: emStyled } = await import('@emotion/styled')

const SSR_N = 500 // renders per SSR tick
const CSR_N = 100 // mounts/updates per CSR tick
const MANY_N = 50 // distinct components per "many" tick

const theme = { color: '#1e88e5', bg: '#fff' }

// ─── Component factories (so we can vary template per scenario) ─────
const stylerStatic = stylerStyled.div`color: red; padding: 8px;`
const scStatic = scStyled.div`color: red; padding: 8px;`
const emStatic = emStyled.div`color: red; padding: 8px;`

/**
 * Zero-CSS-in-JS floor: a plain div carrying a static className — the same
 * DOM shape a styled component emits, with no styling library in the path.
 *
 * It has to be the fastest row of its scenario. If a library beats it, the
 * benchmark is broken, not the library fast. From August to December 2026
 * this floor was slower than all three libraries, and the reason was that no
 * component was rendered at all (see "CSR helpers").
 */
const floorComponent = ({ color, children }: any) =>
  React.createElement('div', { className: color === '#f00' ? 'vl-a' : 'vl-b' }, children)

const stylerDynamic = stylerStyled.div<{ color: string }>`
  color: ${(p) => p.color};
  padding: 8px;
`
const scDynamic = scStyled.div<{ color: string }>`
  color: ${(p) => p.color};
  padding: 8px;
`
const emDynamic = emStyled.div<{ color: string }>`
  color: ${(p) => p.color};
  padding: 8px;
`

const stylerThemed = stylerStyled.div`
  color: ${(p: any) => p.theme.color};
  background: ${(p: any) => p.theme.bg};
`
const scThemed = scStyled.div`
  color: ${(p) => p.theme.color};
  background: ${(p) => p.theme.bg};
`
const emThemed = emStyled.div`
  color: ${(p: any) => p.theme.color};
  background: ${(p: any) => p.theme.bg};
`

// ─── SSR helpers ─────────────────────────────────────────────────────
const ssrStatic = (Component: any) => {
  for (let i = 0; i < SSR_N; i++) renderToString(React.createElement(Component))
}
const ssrDynamic = (Component: any) => {
  for (let i = 0; i < SSR_N; i++) {
    renderToString(
      React.createElement(Component, { color: i % 2 ? '#f00' : '#0f0' }),
    )
  }
}
const ssrThemed = (Component: any, Provider: any) => {
  for (let i = 0; i < SSR_N; i++) {
    renderToString(
      React.createElement(Provider, { theme }, React.createElement(Component)),
    )
  }
}
const ssrScStatic = (Component: any) => {
  for (let i = 0; i < SSR_N; i++) {
    const sheet = new ServerStyleSheet()
    try {
      renderToString(sheet.collectStyles(React.createElement(Component)))
      sheet.getStyleTags()
    } finally {
      sheet.seal()
    }
  }
}
const ssrScDynamic = (Component: any) => {
  for (let i = 0; i < SSR_N; i++) {
    const sheet = new ServerStyleSheet()
    try {
      renderToString(
        sheet.collectStyles(
          React.createElement(Component, { color: i % 2 ? '#f00' : '#0f0' }),
        ),
      )
      sheet.getStyleTags()
    } finally {
      sheet.seal()
    }
  }
}
const ssrScThemed = (Component: any) => {
  for (let i = 0; i < SSR_N; i++) {
    const sheet = new ServerStyleSheet()
    try {
      renderToString(
        sheet.collectStyles(
          React.createElement(
            ScProvider,
            { theme },
            React.createElement(Component),
          ),
        ),
      )
      sheet.getStyleTags()
    } finally {
      sheet.seal()
    }
  }
}

// ─── CSR helpers ─────────────────────────────────────────────────────
// `root.render` only schedules the work, and an `unmount` right after it
// cancels it. Until 2026-12-22 these helpers did exactly that: the rows
// measured `createRoot` and no component ever ran. `flushSync` renders now,
// and `expectRendered` stops the benchmark if that is ever lost again.
const render = (root: Root, element: any) =>
  flushSync(() => root.render(element))

const expectRendered = (container: HTMLElement, count: number) => {
  if (container.childElementCount !== count)
    throw new Error(
      `rendered ${container.childElementCount} elements instead of ${count}`,
    )
}

// React places 1,000 children of a root one by one, but the children of a
// component in one go, as in a real page.
const Page = ({ children }: any) => children

const mountOnce = (children: any[]) => {
  const container = document.createElement('div')
  const root = createRoot(container)
  render(root, React.createElement(Page, null, children))
  expectRendered(container, children.length)
  flushSync(() => root.unmount())
}

// Fresh container + createRoot per tick. Mount N components in one batch.
const csrMount = (Component: any) => {
  const children = []
  for (let i = 0; i < CSR_N; i++) {
    children.push(
      React.createElement(Component, {
        key: i,
        color: i % 2 ? '#f00' : '#0f0',
      }),
    )
  }
  mountOnce(children)
}

// Mount once, then update N times (each update re-renders with new prop).
const csrUpdate = (Component: any) => {
  const container = document.createElement('div')
  const root: Root = createRoot(container)
  render(root, React.createElement(Component, { color: '#000' }))
  for (let i = 0; i < CSR_N; i++) {
    render(root, React.createElement(Component, { color: i % 2 ? '#f00' : '#0f0' }))
  }
  expectRendered(container, 1)
  flushSync(() => root.unmount())
}

// Cache-bust scenario: mount N DIFFERENT styled components per tick. This
// exposes per-template setup cost (vs per-render cost which dominates the
// other scenarios). Each component is created inside the tick so module-
// level caches don't help.
const csrMany = (styled: any) => {
  const children = []
  for (let i = 0; i < MANY_N; i++) {
    const C = styled.div`color: ${(p: any) => p.c};`
    children.push(React.createElement(C, { key: i, c: '#abc' }))
  }
  mountOnce(children)
}

// ─── Bench ───────────────────────────────────────────────────────────
// CI compares two versions of styler in many short rounds: BENCH_ONLY=styler
// BENCH_TIME=200. One long round per version isn't enough, because the same
// code can differ by more than 10% from one process to the next.
const only = process.env.BENCH_ONLY
const bench = new Bench({
  time: Number(process.env.BENCH_TIME ?? 1500),
  warmupTime: Math.min(300, Number(process.env.BENCH_TIME ?? 300)),
  throws: true,
})

if (!IS_BROWSER)
  bench
  .add('styler  · ssr-static  · 500x', () => ssrStatic(stylerStatic))
  .add('sc      · ssr-static  · 500x', () => ssrScStatic(scStatic))
  .add('emotion · ssr-static  · 500x', () => ssrStatic(emStatic))
  .add('styler  · ssr-dynamic · 500x', () => ssrDynamic(stylerDynamic))
  .add('sc      · ssr-dynamic · 500x', () => ssrScDynamic(scDynamic))
  .add('emotion · ssr-dynamic · 500x', () => ssrDynamic(emDynamic))
  .add('styler  · ssr-themed  · 500x', () => ssrThemed(stylerThemed, StylerProvider))
  .add('sc      · ssr-themed  · 500x', () => ssrScThemed(scThemed))
  .add('emotion · ssr-themed  · 500x', () => ssrThemed(emThemed, EmProvider))

if (IS_BROWSER)
  bench
  .add('floor   · csr-mount   · 100x', () => csrMount(floorComponent))
  .add('styler  · csr-mount   · 100x', () => csrMount(stylerDynamic))
  .add('sc      · csr-mount   · 100x', () => csrMount(scDynamic))
  .add('emotion · csr-mount   · 100x', () => csrMount(emDynamic))
  .add('floor   · csr-update  · 100x', () => csrUpdate(floorComponent))
  .add('styler  · csr-update  · 100x', () => csrUpdate(stylerDynamic))
  .add('sc      · csr-update  · 100x', () => csrUpdate(scDynamic))
  .add('emotion · csr-update  · 100x', () => csrUpdate(emDynamic))
  .add('styler  · csr-many    · 50x',  () => csrMany(stylerStyled))
  .add('sc      · csr-many    · 50x',  () => csrMany(scStyled))
  .add('emotion · csr-many    · 50x',  () => csrMany(emStyled))

if (only)
  for (const { name } of bench.tasks)
    if (!name.startsWith(only)) bench.remove(name)

await bench.run()

const rows = bench.tasks.map((t) => {
  const r = t.result
  if (!r) return null
  const [lib, scenario] = t.name.split(' · ').map((s: string) => s.trim())
  return {
    scenario,
    lib,
    // The median: one pause of the garbage collector can't move it.
    'ops/sec': 1000 / r.latency.p50,
    'ms/op': r.latency.p50,
  }
}).filter((r): r is NonNullable<typeof r> => r !== null)

const grouped: Record<string, typeof rows> = {}
for (const r of rows) {
  ;(grouped[r.scenario] ??= []).push(r)
}

console.log(
  `\n=== ${side}: styler vs styled-components vs emotion ===\n\n` +
    `Runtime: bun ${process.versions.bun ?? 'n/a'}, react ${React.version}\n` +
    (IS_BROWSER
      ? `Per tick: ${CSR_N} mounts / updates in jsdom, ${MANY_N} distinct components for csr-many\n`
      : `Per tick: ${SSR_N} renderToString calls\n`),
)

for (const [scenario, group] of Object.entries(grouped)) {
  group.sort((a, b) => Number(b['ops/sec']) - Number(a['ops/sec']))
  const max = Number(group[0]['ops/sec'])
  console.log(`── ${scenario} ──`)
  for (const r of group) {
    const ops = Number(r['ops/sec']).toFixed(1)
    const ms = Number(r['ms/op']).toFixed(3)
    const ratio = (Number(r['ops/sec']) / max).toFixed(2)
    const bar = '█'.repeat(Math.round(Number(ratio) * 20))
    console.log(
      `  ${r.lib.padEnd(8)}  ${ops.padStart(7)} ops/s   ${ms.padStart(8)} ms/op   ${ratio}× ${bar}`,
    )
  }
  console.log()
}
