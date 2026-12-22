/**
 * Server rendering of one realistic page, in production mode.
 *
 *   bun run bench:page
 *
 * The page has 1,000 elements from 40 different styled components, a quarter
 * of them with values from a prop or the theme. Each library is used the way
 * its documentation says: styled-components gets one `ServerStyleSheet` per
 * page, not one per element. "React" is the same page without any styles, so
 * it shows how much of the time isn't about CSS at all.
 *
 * Every library runs in its own process, so they can't affect each other's
 * JIT. Styler runs twice: the difference between the two is the noise.
 */
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'

const WARMUP = 1500
const PAGES = 1000

const theme = { colors: ['#111', '#222', '#333', '#444'], space: 8 }

const libraries = {
  react: async () => ({
    // same DOM, no styles
    component: (i) => ({ $tone: _, ...props }) => h('div', { className: `c${i}`, ...props }),
    Provider: ({ children }) => children,
  }),
  styler: async () => {
    const { styled, ThemeProvider } = await import('../lib/index.js')
    return { component: (i) => template(styled, i), Provider: ThemeProvider }
  },
  'styled-components': async () => {
    const { styled, ThemeProvider, ServerStyleSheet } = await import('styled-components')
    return { component: (i) => template(styled, i), Provider: ThemeProvider, ServerStyleSheet }
  },
  emotion: async () => {
    const { default: module } = await import('@emotion/styled')
    const { ThemeProvider } = await import('@emotion/react')
    const styled = module.default ?? module
    return { component: (i) => template(styled, i), Provider: ThemeProvider }
  },
}

const template = (styled, i) => {
  if (i % 8 === 0)
    return styled.div`display: flex; padding: ${(p) => p.theme.space}px; order: ${i}; color: ${(p) => p.theme.colors[1]};`
  if (i % 8 === 1)
    return styled.div`display: flex; margin: 4px; order: ${i}; color: ${(p) => p.theme.colors[p.$tone]};`
  return styled.div`display: flex; align-items: center; gap: 8px; padding: 12px 16px; order: ${i}; border-radius: 8px; &:hover { opacity: 0.9; } @media (min-width: 48em) { padding: 24px; }`
}

const measure = async (name) => {
  const { component, Provider, ServerStyleSheet } = await libraries[name]()
  const components = Array.from({ length: 40 }, (_, i) => component(i))

  const Page = () =>
    h(
      'main',
      null,
      Array.from({ length: 100 }, (_, row) =>
        h(
          'section',
          { key: row },
          Array.from({ length: 10 }, (_, col) => {
            const i = (row * 10 + col) % 40
            return h(components[i], i % 8 === 1 ? { key: col, $tone: row % 4 } : { key: col }, 'x')
          }),
        ),
      ),
    )

  const render = () => {
    const element = h(Provider, { theme }, h(Page))
    if (!ServerStyleSheet) return renderToString(element)
    const sheet = new ServerStyleSheet()
    try {
      const html = renderToString(sheet.collectStyles(element))
      return sheet.getStyleTags() + html
    } finally {
      sheet.seal()
    }
  }

  for (let i = 0; i < WARMUP; i++) render()
  const times = Array.from({ length: PAGES }, () => {
    const start = performance.now()
    render()
    return performance.now() - start
  }).sort((a, b) => a - b)

  const html = render()
  return {
    median: times[PAGES / 2],
    fastest: times[PAGES / 10],
    kb: html.length / 1000,
    gzip: gzipSync(html).length / 1000,
    styleTags: html.split('<style').length - 1,
  }
}

const [, , only] = process.argv
if (only) {
  console.log(JSON.stringify(await measure(only)))
} else {
  const run = (name) => {
    const { stdout, stderr, status } = spawnSync(
      process.execPath,
      [fileURLToPath(import.meta.url), name],
      { encoding: 'utf8', env: { ...process.env, NODE_ENV: 'production' } },
    )
    if (status) throw new Error(stderr)
    return JSON.parse(stdout)
  }
  const rows = ['react', 'styler', 'styled-components', 'emotion', 'styler'].map((name, i) => {
    const r = run(name)
    return {
      library: i === 4 ? 'styler, again' : name,
      'ms per page (median)': r.median.toFixed(3),
      'ms (fastest 10%)': r.fastest.toFixed(3),
      'HTML KB': r.kb.toFixed(1),
      'gzip KB': r.gzip.toFixed(2),
      'style tags': r.styleTags,
    }
  })
  console.log(`${process.release.name} ${process.versions.node}, production mode, ${PAGES} pages after ${WARMUP} to warm up`)
  console.table(rows)
}
