---
"@vitus-labs/styler": patch
---

- `createGlobalStyle`: server-rendered rules are removed when the component unmounts or its CSS changes. In SSR apps a page's global styles stayed in effect after navigating away.
- A nested rule written after an at-rule that contains nested rules stays after it, so the later one wins as in native CSS, styled-components and Emotion.
