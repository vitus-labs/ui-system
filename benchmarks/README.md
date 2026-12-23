# Component benchmark

Whole components in a real browser: this checkout against another one.

```bash
git worktree add ../ui-system-main origin/main
(cd ../ui-system-main && bun install && bun run pkgs:build)
bun run pkgs:build && bun run bench:components ../ui-system-main
```

It prints an address to open in the browser you want to measure. To see the noise, compare a checkout with itself.

The benchmarks of single packages are in `packages/*/benchmarks`. The comparison of styler with other CSS-in-JS libraries is in [`packages/styler/benchmarks/results.md`](../packages/styler/benchmarks/results.md).

## Results: 2.10.2 → 2.11.0

Measured on 2026-12-23, React 19.3.1, Apple M3 Max, production mode. Median JavaScript time in milliseconds, for 100 cards (802 elements) or 300 components. "Update" changes one prop on every item. Both versions render the same HTML.

| | Chromium: mount | update | WebKit: mount | update | Firefox: mount | update |
|---|---:|---:|---:|---:|---:|---:|
| Page of 100 cards | 3.42 → 2.18 | 2.00 → 1.13 | 4.04 → 2.58 | 2.31 → 1.27 | 18.46 → 13.56 | 8.23 → 4.61 |
| rocketstyle button | 2.69 → 1.36 | 2.39 → 1.18 | 2.61 → 1.66 | 2.58 → 1.12 | 13.82 → 5.76 | 10.08 → 3.35 |
| attrs component | 0.96 → 0.53 | 0.80 → 0.39 | 1.10 → 0.79 | 0.75 → 0.40 | 3.76 → 2.40 | 2.01 → 0.98 |
| `Element` | 0.70 → 0.44 | 0.56 → 0.30 | 0.85 → 0.62 | 0.50 → 0.27 | 3.01 → 1.11 | 1.30 → 0.64 |
| `Text` | 0.41 → 0.35 | 0.29 → 0.21 | 0.61 → 0.51 | 0.29 → 0.21 | 1.18 → 1.08 | 0.65 → 0.48 |
| Closed `Overlay` | 1.53 → 0.94 | 0.64 → 0.40 | 1.30 → 0.94 | 0.61 → 0.42 | 5.46 → 3.82 | 1.58 → 1.04 |
| Kinetic element | 0.81 → 0.63 | 0.43 → 0.33 | 1.01 → 0.67 | 0.34 → 0.29 | 3.47 → 2.22 | 1.01 → 0.76 |

- The same code against itself in Chromium differs by up to 2% in updates and 6% in mounts.
- Firefox ran on a busy machine. Compare its columns with each other, not with the other browsers. The `Text` rows there are close to its noise (faster in 10 and 9 of 15 rounds).
- A mostly static page doesn't load faster: React and the framework take nearly all of that time.

## The same work, counted

Processor instructions per component on Node 26, in thousands. They don't depend on what else the machine is doing: the same code against itself differs by less than 1%.

| | Server | Mount | Update |
|---|---:|---:|---:|
| Card with 8 elements | 731 → 467 | 1,021 → 708 | 548 → 335 |
| rocketstyle button | 195 → 113 | 225 → 141 | 222 → 121 |
| attrs component | 77 → 46 | 97 → 66 | 82 → 48 |
| `Element` | 58 → 37 | 76 → 56 | 60 → 38 |
| `Element` with three slots | 175 → 119 | 215 → 162 | 84 → 66 |
| `Text` | 36 → 28 | 53 → 48 | 37 → 31 |
| `Col` | 57 → 53 | 74 → 70 | 53 → 48 |
| Closed `Overlay` | 121 → 59 | 155 → 89 | 124 → 66 |
| Kinetic element | 37 → 34 | 63 → 60 | 43 → 38 |
| Dynamic `styled` element | 22 → 18 | 39 → 37 | 26 → 21 |
