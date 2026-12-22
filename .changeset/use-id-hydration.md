---
"@vitus-labs/styler": patch
---

Two differences between server and browser are gone:

- `useId` below a styled component gives the same id on both sides. Before, the server rendered a `<style>` next to the element and the browser didn't, so React reported a hydration mismatch, and labels could lose their fields.
- `styled(Component)` wins over the styles inside `Component` on the server too, at equal specificity. Before, the server wrote the wrapper's CSS first, so a page could look different after a client-side navigation.
