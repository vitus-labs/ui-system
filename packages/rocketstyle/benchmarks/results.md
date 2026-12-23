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
| chain-build ×50 | 0.313 | 0.098 |
| mount-cold ×100 | 0.269 | 0.207 |
| reupdate-stable ×50 | 2.401 | 1.520 |
| reupdate-churn ×50 | 9.168 | 6.215 |
| fast-path-no-attrs-mount ×100 | 0.218 | 0.149 |

`chain-build` only defines components. Since 2.11.0 the theme lookups and HOCs are set up on the first render, and the styled component is created again only when the component or its styles change, not for every call in a chain.
