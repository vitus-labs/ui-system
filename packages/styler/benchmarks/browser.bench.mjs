/**
 * The page of page.bench.mjs, rendered in a real browser, in production mode.
 *
 *   bun run bench:browser
 *
 * It prints an address. Open it in the browser you want to measure and keep
 * the tab in front. The results appear there and in the terminal.
 *
 * Times are JavaScript only. Layout and paint cost the same for the same CSS.
 * Every library runs in a frame of its own, with its own copy of React. The
 * whole list runs twice: the difference between the two is the noise.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const LIBRARIES = {
  'React, no styles': 'start({})',
  styler: `import { styled, ThemeProvider as Provider } from '../../lib/index.js'; start({ styled, Provider })`,
  'styled-components': `import { styled, ThemeProvider as Provider } from 'styled-components'; start({ styled, Provider })`,
  emotion: `import styled from '@emotion/styled'; import { ThemeProvider as Provider } from '@emotion/react'; start({ styled, Provider })`,
}
const ORDER = [...Object.keys(LIBRARIES), ...Object.keys(LIBRARIES)]

const dir = mkdtempSync(join(import.meta.dirname, '.browser-'))
const scripts = {}
try {
  for (const [name, source] of Object.entries(LIBRARIES)) {
    const entry = join(dir, 'entry.js')
    writeFileSync(entry, `import { start } from '../browser.page.mjs'; ${source}`)
    const { outputs, success, logs } = await Bun.build({
      entrypoints: [entry],
      minify: true,
      target: 'browser',
      define: { 'process.env.NODE_ENV': '"production"' },
    })
    if (!success) throw new AggregateError(logs)
    scripts[name] = await outputs[0].text()
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}

const index = `<!doctype html><title>Styler benchmark</title><pre id="log">Running, keep this tab in front…</pre><script type="module">
const order = ${JSON.stringify(ORDER)}
const rows = []
for (const name of order) {
  const frame = document.createElement('iframe')
  frame.style.cssText = 'width:1000px;height:600px'
  frame.src = '/run?' + encodeURIComponent(name)
  const result = new Promise((done, fail) => {
    onmessage = (e) => (e.data.error ? fail(e.data.error) : done(e.data))
  })
  document.body.append(frame)
  rows.push({ library: name, ...(await result) })
  frame.remove()
}
log.textContent = JSON.stringify(rows, null, 2)
await fetch('/done', { method: 'POST', body: JSON.stringify(rows) })
</script>`

// These two headers give the page a precise clock.
const headers = {
  'content-type': 'text/html',
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-embedder-policy': 'require-corp',
}

const server = Bun.serve({
  port: Number(process.env.PORT ?? 4400),
  async fetch(request) {
    const { pathname, search } = new URL(request.url)
    if (pathname === '/done') {
      const rows = await request.json()
      const ms = (n) => `${n.toFixed(2)} ms`
      console.table(
        rows.map((r) => ({
          library: r.library,
          'first mount': ms(r.first),
          'mount again': ms(r.again),
          update: ms(r.update),
        })),
      )
      setTimeout(() => server.stop(true), 100)
      return new Response('ok')
    }
    if (pathname === '/run') {
      const script = scripts[decodeURIComponent(search.slice(1))]
      const guard = `onerror = (_, __, ___, ____, e) => parent.postMessage({ error: String(e) }, '*')`
      return new Response(
        `<!doctype html><body><script>${guard}</script><script type="module">${script.replaceAll('</script', '<\\/script')}</script>`,
        { headers },
      )
    }
    return new Response(index, { headers })
  },
})
console.log(`Open ${server.url} (${ORDER.length} runs, about half a minute)`)
