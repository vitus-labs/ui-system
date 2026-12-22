---
"@vitus-labs/styler": patch
"@vitus-labs/rocketstyle": patch
"@vitus-labs/elements": patch
"@vitus-labs/coolgrid": patch
---

Types that were stricter than the code, or not strict enough:

- **styler**: `${({ theme }) => theme.colors.primary}` type-checks in strict mode. `theme` was typed as possibly undefined, although interpolations always get one (`{}` without a provider). `styled.div` is no longer possibly undefined with `noUncheckedIndexedAccess`, and tag names autocomplete.
- **rocketstyle**: custom `dimensions` work without `as const`. Before, every prop of such a component, `children` included, had to be the name of a dimension value. Props of dimensions with `multi: true` accept a list as well as a single value; the list was rejected.
- **elements, coolgrid**: responsive arrays accept `null` for "same as the breakpoint before", e.g. `gap={[12, null, 24]}`. It already worked at runtime.
