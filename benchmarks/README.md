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
| Page of 100 cards | 3.48 → 2.20 | 2.06 → 1.15 | 3.87 → 2.49 | 2.22 → 1.25 | 26.98 → 24.52 | 15.51 → 6.51 |
| rocketstyle button | 2.68 → 1.34 | 2.39 → 1.18 | 2.59 → 1.61 | 2.49 → 1.10 | 18.98 → 12.54 | 17.32 → 6.71 |
| attrs component | 0.94 → 0.51 | 0.78 → 0.40 | 1.08 → 0.76 | 0.76 → 0.40 | 14.17 → 8.21 | 8.20 → 3.18 |
| `Element` | 0.68 → 0.42 | 0.55 → 0.30 | 0.85 → 0.59 | 0.47 → 0.28 | 9.99 → 3.82 | 3.70 → 2.49 |
| `Text` | 0.41 → 0.34 | 0.28 → 0.21 | 0.59 → 0.49 | 0.29 → 0.21 | 4.22 → 2.25 | 2.17 → 1.83 |
| Closed `Overlay` | 1.50 → 0.96 | 0.64 → 0.46 | 1.26 → 0.99 | 0.62 → 0.46 | 16.17 → 8.77 | 5.91 → 2.99 |
| Kinetic element | 0.80 → 0.62 | 0.43 → 0.33 | 0.96 → 0.64 | 0.32 → 0.28 | 8.90 → 5.48 | 2.27 → 1.39 |

- The same code against itself in Chromium differs by up to 2% in updates and 6% in mounts.
- The machine was busy, and Firefox suffered most from it. Its numbers say which version is faster, not by how much, and they can't be compared with the other browsers. In 9 of 15 rounds, updates of `Text` and Kinetic were faster there, which is close to no difference.
- A mostly static page doesn't load faster: React and the framework take nearly all of that time.

## The same work, counted

Processor instructions per component on Node 26, in thousands. They don't depend on what else the machine is doing: the same code against itself differs by less than 1%.

| | Server | Mount | Update |
|---|---:|---:|---:|
| Card with 8 elements | 725 → 466 | 1,005 → 688 | 550 → 334 |
| rocketstyle button | 194 → 118 | 215 → 136 | 221 → 118 |
| attrs component | 74 → 45 | 84 → 56 | 80 → 47 |
| `Element` | 56 → 36 | 66 → 47 | 58 → 37 |
| `Element` with three slots | 175 → 120 | 211 → 160 | 81 → 65 |
| `Text` | 34 → 28 | 43 → 39 | 32 → 28 |
| `Col` | 55 → 51 | 64 → 61 | 52 → 46 |
| Closed `Overlay` | 122 → 61 | 142 → 80 | 124 → 66 |
| Kinetic element | 37 → 33 | 51 → 48 | 40 → 36 |
| Dynamic `styled` element | 21 → 18 | 32 → 31 | 23 → 20 |
