<!-- LOGO:BEGIN -->
<div align="center">
  <a href="https://github.com/vitus-labs/ui-system">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/vitus-labs/ui-system/main/.github/assets/vitus-labs-mark-dark.svg">
      <img alt="vitus·labs" src="https://raw.githubusercontent.com/vitus-labs/ui-system/main/.github/assets/vitus-labs-mark-light.svg" height="64">
    </picture>
  </a>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/vitus-labs/ui-system/main/packages/unistyle/assets/logo-dark.svg">
    <img alt="@vitus-labs/unistyle" src="https://raw.githubusercontent.com/vitus-labs/ui-system/main/packages/unistyle/assets/logo-light.svg" height="64">
  </picture>
</div>
<!-- LOGO:END -->

# @vitus-labs/unistyle

Responsive CSS engine for React.

[![npm](https://img.shields.io/npm/v/@vitus-labs/unistyle)](https://www.npmjs.com/package/@vitus-labs/unistyle)
[![license](https://img.shields.io/npm/l/@vitus-labs/unistyle)](https://github.com/vitus-labs/ui-system/blob/main/LICENSE)

Transforms property-centric theme objects into breakpoint-centric CSS with media queries. Automatic px-to-rem conversion, flex alignment helpers, and a data-driven style processor. Powers the responsive system behind `@vitus-labs/elements`, `@vitus-labs/coolgrid`, and `@vitus-labs/rocketstyle`.

## Features

- **Responsive pipeline** — write theme objects, get media queries automatically
- **px-to-rem conversion** — configurable rootSize, zero-effort unit handling
- **Breakpoint deduplication** — identical breakpoints are collapsed, no redundant CSS
- **Three input formats** — scalar, mobile-first array, or breakpoint object per property
- **Data-driven styles** — 460+ CSS properties processed from a theme object, every standard one included
- **Alignment helpers** — flex alignment constants for X and Y axes

## Installation

```bash
npm install @vitus-labs/unistyle
```

## Quick Start

```tsx
import { Provider } from '@vitus-labs/unistyle'

const theme = {
  rootSize: 16,
  breakpoints: { xs: 0, sm: 576, md: 768, lg: 992, xl: 1200 },
}

<Provider theme={theme}>
  {/* your app */}
</Provider>
```

## API

### makeItResponsive

The core responsive engine. Takes a theme object and a styles processor, returns CSS with media query wrappers for each breakpoint.

```tsx
import { makeItResponsive, styles } from '@vitus-labs/unistyle'
import { config } from '@vitus-labs/core'

const { styled, css } = config

const Box = styled.div`
  ${makeItResponsive({
    key: '$box',
    css,
    styles,
  })}
`

// Single values
<Box $box={{ padding: 16, fontSize: 14 }} />

// Responsive breakpoint object
<Box $box={{ padding: { xs: 8, md: 16, lg: 24 }, fontSize: 14 }} />

// Responsive mobile-first array
<Box $box={{ padding: [8, 16, 24], fontSize: 14 }} />
```

**Pipeline:**

```text
theme object → normalize (fill gaps) → transform (property → breakpoint pivot)
  → optimize (deduplicate) → media queries
```

**Parameters:**

| Param | Type | Description |
| ----- | ---- | ----------- |
| key | `string` | Theme prop name to read from styled-component props |
| css | `function` | styled-components `css` tagged template function |
| styles | `function` | Style processor (use the exported `styles`) |
| normalize | `boolean` | Fill missing breakpoints by inheriting from previous (default: true) |

### styles

Data-driven CSS property processor. Reads a theme object and outputs CSS for all recognized properties — layout, spacing, typography, borders, backgrounds, transforms, and more.

Used internally by `makeItResponsive` but can be called directly:

```tsx
import { styles } from '@vitus-labs/unistyle'

// styles({ theme, css, rootSize }) => css``
```

Supports shorthand properties (`margin`, `padding`, `borderRadius`) with automatic expansion, and converts numeric values to rem units. A longhand always wins over its shorthand, whatever the order of the keys.

`backgroundImage` takes a URL or any CSS image:

```ts
{ backgroundImage: '/hero.jpg' }                       // url(/hero.jpg)
{ backgroundImage: 'linear-gradient(red, blue)' }      // as is
```

### Unit Conversion

```tsx
import { value, values, stripUnit } from '@vitus-labs/unistyle'

// value(input, rootSize?, outputUnit?) => string | number | null
value(16)          // => '1rem'     (16 / 16)
value(24)          // => '1.5rem'   (24 / 16)
value(0)           // => 0          (number zero, always unitless)
value('2em')       // => '2em'      (string passthrough)
value('var(--gap)') // => 'var(--gap)' (custom properties, clamp(), min(), ch… pass through)
value(16, 16, 'px') // => '16px'

// stripUnit(input, unitReturn?)
stripUnit('24px')           // => 24
stripUnit('24px', true)     // => [24, 'px']
stripUnit(24)               // => 24

// values(array, rootSize?, outputUnit?) => string
// Picks first non-null and converts
values([null, 16, 24], 16) // => '1rem'
```

### Alignment Helpers

```tsx
import { alignContent, ALIGN_CONTENT_MAP_X, ALIGN_CONTENT_MAP_Y } from '@vitus-labs/unistyle'
```

Maps alignment keywords to CSS flex values:

| Keyword | X-axis CSS | Y-axis CSS |
| ------- | ---------- | ---------- |
| `left` / `top` | `flex-start` | `flex-start` |
| `center` | `center` | `center` |
| `right` / `bottom` | `flex-end` | `flex-end` |
| `spaceBetween` | `space-between` | `space-between` |
| `spaceAround` | `space-around` | `space-around` |
| `block` | `stretch` | `stretch` |

### Default Breakpoints

```tsx
import { breakpoints } from '@vitus-labs/unistyle'
```

```tsx
{
  rootSize: 16,
  breakpoints: {
    xs: 0,      // mobile
    sm: 576,    // small
    md: 768,    // tablet
    lg: 992,    // desktop
    xl: 1200,   // large desktop
    xxl: 1440,  // extra large
  },
}
```

Breakpoint values are converted to `em` units in media queries for correct cross-browser behavior.

### Other Exports

| Export | Description |
| ------ | ----------- |
| `createMediaQueries` | Builds breakpoint-name → tagged-template-function map |
| `transformTheme` | Pivots property-centric theme to breakpoint-centric |
| `normalizeTheme` | Fills gaps so every breakpoint has a complete set of values |
| `sortBreakpoints` | Sorts breakpoint definitions by value (ascending) |
| `extendCss` | Helper for processing ExtendCss props (string, function, callback) |
| `Provider` / `context` | Theme context provider and consumer |

## Responsive Value Formats

Every property in the theme object supports three formats:

```tsx
// 1. Scalar — applied to all breakpoints
{ padding: 16 }

// 2. Array — mobile-first, values map to breakpoints by position
{ padding: [8, 12, 16] }  // xs: 8, sm: 12, md: 16

// 3. Object — explicit breakpoint keys
{ padding: { xs: 8, md: 16, xl: 24 } }
```

When using `normalize: true` (default), missing breakpoints inherit from the previous one.

## React Native

On React Native, CSS `@media` queries are not available. When initialized with `@vitus-labs/connector-native`, unistyle uses `Dimensions.get('window').width` to evaluate breakpoints at render time (mobile-first). This is handled automatically via `createMediaQueries` passed to `init()`.

## Peer Dependencies

| Package | Version |
| ------- | ------- |
| react | >= 19 |
| @vitus-labs/core | * |
| react-native | >= 0.76 (optional) |

## License

MIT
