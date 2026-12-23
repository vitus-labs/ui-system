# `@vitus-labs/attrs`: benchmark results

Run `bun run bench` in this package. For whole components in a real browser, see [`benchmarks/`](../../../benchmarks/README.md).

## How often the wrapped component renders

| Scenario | Leaf renders | Expected |
|---|---|---|
| mount ×100 | **100** | 100 |
| re-update ×50 (stable props) | **0** | 0 (memo should bail) |
| re-update ×50 (churning props) | **5000** | 5000 (memo cannot bail) |

When the parent renders again with the same content in its props, nothing below renders: `attrsHoc` compares the props by value and passes the previous object on.

## Time

Fastest tick in milliseconds, jsdom, Bun 1.5.0, 2026-12-23.

| Scenario | 2.10.2 | 2.11.0 |
|---|---:|---:|
| mount-rich ×100 | 0.206 | 0.190 |
| mount-lean ×100 (no `.attrs()`) | 0.144 | 0.130 |
| reupdate-stable ×50 | 1.667 | 1.119 |
| reupdate-churn ×50 | 6.255 | 4.962 |
