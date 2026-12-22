---
"@vitus-labs/core": patch
"@vitus-labs/elements": patch
---

Remove the `react-is` dependency: no published package has a third-party runtime dependency anymore. `render()` now also accepts `<Activity>`, which `react-is` does not recognize. Core exports the `PlatformConfig` type, so `export const { css, styled } = config` works with declaration output under TypeScript 7.1.
