# Benchmark results

Measured on 2026-12-22: styler 2.10.0, styled-components 6.7.0, `@emotion/react` 11.14.0 + `@emotion/styled` 11.14.1, goober 2.2.0, React 19.3.1, Apple M3 Max. Everything runs in production mode.

## One page on the server: `bun run bench:page`

Node 26.1.0. 1,000 elements from 40 styled components, a quarter of them with values from a prop or the theme. 1,000 pages after 1,500 to warm up, each library in its own process.

| | Median per page | Fastest 10% | HTML | Gzipped | `<style>` tags |
|---|---:|---:|---:|---:|---:|
| React, no styles | 0.335 ms | 0.328 ms | 25.7 KB | 0.33 KB | 0 |
| **styler** | **0.485 ms** | 0.479 ms | 39.1 KB | 1.34 KB | 1 |
| styled-components | 1.691 ms | 1.625 ms | 47.5 KB | 2.10 KB | 1 |
| Emotion, default setup | 1.963 ms | 1.840 ms | 377.2 KB | 5.06 KB | 1,000 |
| styler, second run | 0.510 ms | 0.482 ms | 39.1 KB | 1.34 KB | 1 |

The two styler rows are the same code, so their difference (5%) is the noise. styled-components gets one `ServerStyleSheet` per page, as its documentation says. Emotion has a second way to render on the server (`extractCriticalToChunks`), which avoids the tag per element and needs setup code; it isn't measured here.

## One element at a time: `bun run bench`

Bun 1.5.0. Operations per second, higher is better. An operation is 500 `renderToString` calls, 100 mounts or updates in jsdom, or 50 different components mounted for the first time.

| | styler | Emotion | styled-components | No library |
|---|---:|---:|---:|---:|
| Server, static template | **1,462** | 973 | 214 | – |
| Server, value from a prop | **1,218** | 869 | 222 | – |
| Server, value from the theme | **1,239** | 857 | 203 | – |
| Browser, mount | 49,482 | 50,935 | 51,190 | 47,813 |
| Browser, update | 36,731 | 38,138 | 39,033 | 36,105 |
| Browser, 50 different components | **48,377** | 46,239 | 14,743 | – |

How to read it:

- **The server rows make styled-components look slower than it is on a page.** Each call renders one element and needs a new `ServerStyleSheet`, whose cost a real page pays once. Use the page benchmark to compare libraries; these rows are here to catch regressions in styler.
- **Mount and update are a tie.** The version with no styling library at all isn't faster, so differences of a few percent say nothing about the libraries.
- jsdom doesn't lay out or paint. A browser does, and that costs the same for the same CSS.

## Download size: `bun run bench:size`

Everything each library exports, bundled by Bun, minified and gzipped, production build, React not included.

| | Minified | Min + gzip |
|---|---:|---:|
| goober | 2.38 KB | 1.29 KB |
| **styler** | **19.16 KB** | **7.04 KB** |
| Emotion (`react` + `styled`) | 28.55 KB | 11.67 KB |
| styled-components | 34.65 KB | 13.45 KB |

## Corrections

Results published before 2026-12-22 were measured in development mode and compared one element at a time. They said that styler renders 2.0–3.4× faster than styled-components and that styled-components is 17.89 KB and Emotion 16.59 KB. In production mode those two are smaller, and on a whole page styler takes 0.49 ms and styled-components 1.69 ms, which is 3.4× as long.
