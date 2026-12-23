# Benchmark results

Measured on 2026-12-23: styler 2.11.0, styled-components 6.7.0, `@emotion/react` 11.14.0 + `@emotion/styled` 11.14.1, goober 2.2.0, React 19.3.1, Apple M3 Max. Everything runs in production mode.

## One page on the server: `bun run bench:page`

Node 26.1.0. 1,000 elements from 40 styled components, a quarter of them with values from a prop or the theme. 1,000 pages after 1,500 to warm up, each library in its own process. The whole list ran twice, and the table has the average.

| | Median per page | Fastest 10% | HTML | Gzipped | `<style>` tags |
|---|---:|---:|---:|---:|---:|
| React, no styles | 0.333 ms | 0.327 ms | 25.7 KB | 0.33 KB | 0 |
| **styler** | **0.451 ms** | 0.444 ms | 39.1 KB | 1.34 KB | 1 |
| styled-components | 1.672 ms | 1.615 ms | 47.5 KB | 2.10 KB | 1 |
| Emotion, default setup | 1.959 ms | 1.864 ms | 377.2 KB | 5.06 KB | 1,000 |
| styler, measured again | 0.445 ms | 0.439 ms | 39.1 KB | 1.34 KB | 1 |

The two styler rows are the same code, so their difference (1%) is the noise. styled-components differed by 5% between the two runs. styled-components gets one `ServerStyleSheet` per page, as its documentation says. Emotion has a second way to render on the server (`extractCriticalToChunks`), which avoids the tag per element and needs setup code; it isn't measured here.

## The same page in a browser: `bun run bench:browser`

Median JavaScript time in milliseconds. "First mount" creates 40 new components with CSS the page hasn't seen, "mount again" uses known ones, "update" changes a prop on all 1,000 elements. The whole list ran twice (four times in Chromium), and the tables have the average. The runs differ by up to 0.08 ms in Chromium and 0.10 ms in WebKit. Firefox is noisier: up to 0.34 ms, and the first mount of styled-components took 3.04 ms in one run and 4.30 ms in the other.

| Chromium 159 | First mount | Mount again | Update |
|---|---:|---:|---:|
| React, no styles | 0.44 | 0.44 | 0.21 |
| **styler** | **0.57** | **0.50** | **0.30** |
| styled-components | 1.23 | 0.75 | 0.54 |
| Emotion | 1.61 | 1.28 | 1.15 |

| WebKit 27.2 | First mount | Mount again | Update |
|---|---:|---:|---:|
| React, no styles | 0.77 | 0.69 | 0.22 |
| **styler** | **0.90** | **0.73** | **0.32** |
| styled-components | 2.13 | 1.05 | 0.56 |
| Emotion | 2.57 | 1.48 | 0.98 |

| Firefox (Playwright build 1572) | First mount | Mount again | Update |
|---|---:|---:|---:|
| React, no styles | 1.57 | 1.55 | 0.38 |
| **styler** | **1.96** | **1.77** | **0.56** |
| styled-components | 3.67 | 2.14 | 0.97 |
| Emotion | 3.41 | 2.73 | 1.58 |

Layout and paint aren't included. They cost the same for the same CSS.

## One element at a time: `bun run bench`

styler 2.10.1, Bun 1.5.0. Operations per second from the median time, higher is better. An operation is 500 `renderToString` calls, 100 mounts or updates in jsdom, or 50 different components mounted for the first time. CI runs this on every pull request that touches the engine and compares it with `main`.

| | styler | Emotion | styled-components | No library |
|---|---:|---:|---:|---:|
| Server, static template | **2,148** | 1,106 | 563 | – |
| Server, value from a prop | **1,548** | 1,012 | 494 | – |
| Server, value from the theme | **1,443** | 966 | 492 | – |
| jsdom, mount | **6,206** | 4,477 | 5,363 | 7,767 |
| jsdom, update | **4,887** | 4,094 | 4,653 | 5,893 |
| jsdom, 50 different components | **10,453** | 8,795 | 2,060 | – |

How to read it:

- **It is made to catch regressions in styler, not to compare libraries.** Use the two page benchmarks for that. On the server, each call here renders one element with its own `ServerStyleSheet`, whose cost a real page pays once. jsdom is not a browser.
- **The same code can differ by 10% or more from one run to the next.** CI takes turns between the two versions for ten rounds, compares medians, and fails only if the new version is also slower in at least 8 of the 10.
- **"No library" has to win.** If it doesn't, the benchmark is broken.

## Download size: `bun run bench:size`

Everything each library exports, bundled by Bun, minified and gzipped, production build, React not included.

| | Minified | Min + gzip |
|---|---:|---:|
| goober | 2.38 KB | 1.29 KB |
| **styler** | **19.21 KB** | **7.13 KB** |
| Emotion (`react` + `styled`) | 28.55 KB | 11.67 KB |
| styled-components | 34.65 KB | 13.45 KB |

## Corrections

Results published before 2026-12-22 were measured in development mode and compared one element at a time. They said that styler renders 2.0–3.4× faster than styled-components and that styled-components is 17.89 KB and Emotion 16.59 KB. In production mode those two are smaller, and on a whole page styler 2.10.0 took 0.49 ms and styled-components 1.69 ms, which is 3.4× as long.

Until 2026-12-22 the browser rows of `bun run bench` didn't measure what they said, for two reasons:

1. They called `root.render()` and then `root.unmount()`. `render` only schedules the work and `unmount` cancels it, so no component ever ran. The published "tie" between all libraries, and between them and no library at all, was a measurement of `createRoot`. The regressions of 10% and more that CI reported on these rows in June 2026 were noise.
2. All libraries were imported before the simulated browser existed, so they worked in server mode. That also slowed down the server rows of styled-components by more than half (214 instead of 563 operations per second).

The benchmark now stops if the number of rendered elements is wrong, and the server and browser rows run in separate processes. CI used to compare one run of each version, which flagged identical code as 11% slower on the pull request that fixed all this; it now compares ten.
