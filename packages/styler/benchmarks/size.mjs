/**
 * Download size of each library: everything it exports, minified and gzipped,
 * production build, React not included.
 *
 *   bun run bench:size
 *
 * `NODE_ENV` has to be "production": without it, styled-components and Emotion
 * are measured with the warnings they only show to developers.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const LIBRARIES = {
  styler: `export * from '${join(import.meta.dirname, '../lib/index.js')}'`,
  goober: `export * from 'goober'`,
  emotion: `export * from '@emotion/react'; export { default as styled } from '@emotion/styled'`,
  'styled-components': `export * from 'styled-components'`,
}

const dir = mkdtempSync(join(import.meta.dirname, '.size-'))
try {
  const rows = []
  for (const [name, source] of Object.entries(LIBRARIES)) {
    const entry = join(dir, `${name}.js`)
    writeFileSync(entry, source)
    const { outputs, success, logs } = await Bun.build({
      entrypoints: [entry],
      minify: true,
      target: 'browser',
      define: { 'process.env.NODE_ENV': '"production"' },
      external: ['react', 'react-dom', 'react/jsx-runtime'],
    })
    if (!success) throw new AggregateError(logs)
    const code = Buffer.from(await outputs[0].arrayBuffer())
    rows.push({
      library: name,
      'minified KB': (code.length / 1000).toFixed(2),
      'min + gzip KB': (gzipSync(code, { level: 9 }).length / 1000).toFixed(2),
    })
  }
  console.table(rows)
} finally {
  rmSync(dir, { recursive: true, force: true })
}
