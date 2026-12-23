# `@vitus-labs/rocketstyle`: benchmark results

Run `bun run bench` in this package. For whole components in a real browser, see [`benchmarks/`](../../../benchmarks/README.md).

## How often the wrapped component renders

| Scenario | Leaf renders | Expected |
|---|---|---|
| mount ×100 | **100** | 100 |
| re-update ×50 (stable props) | **0** | 0 (memo should bail) |
| re-update ×50 (churning props) | **5000** | 5000 (memo cannot bail) |

When the parent renders again with the same content in its props, nothing below renders: `rocketstyleAttrsHoc` compares the props by value and passes the previous object on.

## Time

Fastest tick in milliseconds, jsdom, Bun 1.5.0, 2026-12-23.

| Scenario | 2.10.2 | 2.11.0 |
|---|---:|---:|
| chain-build ×50 | 0.303 | 0.083 |
| mount-cold ×100 | 0.257 | 0.189 |
| reupdate-stable ×50 | 2.382 | 1.454 |
| reupdate-churn ×50 | 9.449 | 6.103 |
| fast-path-no-attrs-mount ×100 | 0.212 | 0.143 |

`chain-build` only defines components. Since 2.11.0 the rest of the setup happens on the first render, so a component that never renders doesn't pay for it. Definition and first render together take 27–37% fewer instructions than before.
