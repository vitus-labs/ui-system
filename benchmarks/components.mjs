/**
 * Whole components in a real browser: this checkout against another one.
 *
 *   git worktree add ../ui-system-main origin/main
 *   (cd ../ui-system-main && bun install && bun run pkgs:build)
 *   bun run pkgs:build && bun run bench:components ../ui-system-main
 *
 * It prints an address. Open it in the browser you want to measure and keep
 * the tab in front. The results appear there and in the terminal.
 *
 * Times are JavaScript only, in production mode. The two versions take turns,
 * every run in a frame of its own. "Rounds" says how often this checkout was
 * faster: about half of them means there is no difference. The benchmark stops
 * if both versions don't render the same HTML.
 */
import { join, resolve } from 'node:path'

const ROUNDS = Number(process.env.ROUNDS ?? 7)
const SCENARIOS = [
  'page of 100 cards',
  'rocketstyle button',
  'attrs component',
  'Element',
  'Text',
  'closed Overlay',
  'Kinetic element',
]
const here = resolve(import.meta.dirname, '..')
const other = process.argv[2]
if (!other) {
  console.error('Usage: bun run bench:components <another checkout>')
  process.exit(1)
}

const build = async (checkout) => {
  const { outputs, success, logs } = await Bun.build({
    entrypoints: [join(import.meta.dirname, 'components.page.mjs')],
    minify: true,
    target: 'browser',
    format: 'esm',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'checkout',
        setup(b) {
          b.onResolve({ filter: /^@vitus-labs\// }, ({ path }) => ({
            path: join(checkout, 'packages', path.slice(12), 'lib/index.js'),
          }))
          // The same React for both
          b.onResolve({ filter: /^react(-dom)?(\/|$)/ }, ({ path }) => ({
            path: Bun.resolveSync(path, join(here, 'packages/styler')),
          }))
        },
      },
    ],
  })
  if (!success) throw new AggregateError(logs)
  return outputs[0].text()
}

const scripts = {
  '/before.js': await build(resolve(other)),
  '/after.js': await build(here),
}

const index = `<!doctype html><title>Component benchmark</title><pre id="log">Running, keep this tab in front…</pre><script type="module">
const measure = async (scenario, version) => {
  const frame = document.createElement('iframe')
  frame.style.cssText = 'width:1000px;height:600px'
  const result = new Promise((done, fail) => {
    onmessage = (e) => (e.data.error ? fail(e.data.error) : done(e.data))
  })
  frame.src = '/run?' + new URLSearchParams({ scenario, version })
  document.body.append(frame)
  const times = await result
  frame.remove()
  return times
}
const rows = []
try {
  for (const scenario of ${JSON.stringify(SCENARIOS)}) {
    const before = [], after = []
    for (let i = 0; i < ${ROUNDS}; i++) {
      const pair = [['before', before], ['after', after]]
      for (const [version, runs] of i % 2 ? pair.reverse() : pair) runs.push(await measure(scenario, version))
    }
    if (before[0].html !== after[0].html) throw 'Different HTML: ' + scenario
    const median = (runs, key) => runs.map((r) => r[key]).sort((a, b) => a - b)[runs.length >> 1]
    const row = { scenario }
    for (const key of ['mount', 'update']) {
      const [a, b] = [median(before, key), median(after, key)]
      row[key] = a.toFixed(2) + ' → ' + b.toFixed(2) + ' ms (' + Math.round((b / a - 1) * 100) + '%)'
      row[key + ' rounds'] = before.filter((r, i) => after[i][key] < r[key]).length + '/' + ${ROUNDS}
    }
    rows.push(row)
    log.textContent = JSON.stringify(rows, null, 2)
  }
  await fetch('/done', { method: 'POST', body: JSON.stringify(rows) })
} catch (error) {
  log.textContent = error
  await fetch('/done', { method: 'POST', body: JSON.stringify({ error: String(error) }) })
}
</script>`

const frame = (scenario, version) =>
  `<!doctype html><body><script>onerror = (message) => parent.postMessage({ error: message }, '*')</script><script type="module">
import { run } from '/${version}.js'
setTimeout(() => parent.postMessage(run(${JSON.stringify(scenario)}), '*'), 50)
</script>`

// The last two headers give the page a precise clock.
const headers = (type) => ({
  'content-type': `text/${type}; charset=utf-8`,
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-embedder-policy': 'require-corp',
})
const html = (body) => new Response(body, { headers: headers('html') })

const server = Bun.serve({
  port: Number(process.env.PORT ?? 4401),
  async fetch(request) {
    const { pathname, searchParams } = new URL(request.url)
    if (scripts[pathname])
      return new Response(scripts[pathname], { headers: headers('javascript') })
    if (pathname === '/done') {
      const result = await request.json()
      if (result.error) {
        console.error(result.error)
        process.exitCode = 1
      } else console.table(result)
      setTimeout(() => server.stop(true), 100)
      return new Response('ok')
    }
    if (pathname === '/run') {
      const version =
        searchParams.get('version') === 'after' ? 'after' : 'before'
      const scenario = SCENARIOS.find((s) => s === searchParams.get('scenario'))
      return html(frame(scenario, version))
    }
    return html(index)
  },
})
console.log(`Open ${server.url} (about a minute)`)
