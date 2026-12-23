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
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/vitus-labs/ui-system/main/packages/styler/assets/logo-dark.svg">
    <img alt="@vitus-labs/styler" src="https://raw.githubusercontent.com/vitus-labs/ui-system/main/packages/styler/assets/logo-light.svg" height="64">
  </picture>
</div>
<!-- LOGO:END -->

# @vitus-labs/styler

A lightweight CSS-in-JS engine for React. Drop-in replacement for `styled-components` at a fraction of the size.

**7.13 KB** gzipped | **React 19+** | **SSR & static export ready** | **TypeScript strict**

## Installation

```bash
npm install @vitus-labs/styler
# or
bun add @vitus-labs/styler
```

React 19+ is required as a peer dependency.

## Quick Start

```tsx
import { styled, css, ThemeProvider } from '@vitus-labs/styler'

const Button = styled('button')`
  display: inline-flex;
  align-items: center;
  padding: 8px 16px;
  border-radius: 4px;
  background: ${({ theme }) => theme.colors.primary};
  color: white;
  cursor: pointer;

  &:hover {
    opacity: 0.9;
  }
`

function App() {
  return (
    <ThemeProvider theme={{ colors: { primary: '#3b82f6' } }}>
      <Button>Click me</Button>
    </ThemeProvider>
  )
}
```

## API

### `styled(tag)`

Creates a styled React component from an HTML tag or another component.

```tsx
// HTML tag
const Box = styled('div')`
  display: flex;
`

// Shorthand (via Proxy)
const Box = styled.div`
  display: flex;
`

// Wrapping a component
const StyledLink = styled(Link)`
  color: blue;
  text-decoration: none;
`
```

#### Dynamic interpolations

Function interpolations receive all props plus the current `theme`:

```tsx
const Text = styled('p')`
  color: ${({ theme }) => theme.colors.text};
  font-size: ${(props) => props.$size || '16px'};
`
```

#### Polymorphic `as` prop

Render as a different element at runtime:

```tsx
const Box = styled('div')`padding: 16px;`

<Box as="section">Renders as a &lt;section&gt;</Box>
```

#### Ref forwarding

Styled components accept `ref` as a regular prop (React 19) — there is no `forwardRef` wrapper:

```tsx
const Input = styled('input')`border: 1px solid #ccc;`

const ref = useRef<HTMLInputElement>(null)
<Input ref={ref} />
```

#### Transient props

Props prefixed with `$` are not forwarded to the DOM:

```tsx
const Box = styled('div')`
  color: ${(p) => p.$active ? 'blue' : 'gray'};
`

// $active is used for styling but won't appear on the <div>
<Box $active />
```

#### Custom prop filtering

```tsx
const Box = styled('div', {
  shouldForwardProp: (prop) => prop !== 'size',
})`
  font-size: ${(p) => p.size}px;
`
```

### `css`

Tagged template for composable CSS fragments:

```tsx
const flexCenter = css`
  display: flex;
  align-items: center;
  justify-content: center;
`

const Card = styled('div')`
  ${flexCenter};
  padding: 16px;
`
```

Supports conditional patterns:

```tsx
const Box = styled('div')`
  display: flex;
  ${(props) => props.$bordered && css`
    border: 1px solid #e0e0e0;
    border-radius: 4px;
  `};
`
```

### `keyframes`

Creates `@keyframes` animations:

```tsx
const fadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`

const FadeBox = styled('div')`
  animation: ${fadeIn} 300ms ease-in;
`
```

### `createGlobalStyle`

Injects global CSS rules (not scoped to a class):

```tsx
const GlobalStyle = createGlobalStyle`
  *, *::before, *::after {
    box-sizing: border-box;
  }

  body {
    margin: 0;
    font-family: ${({ theme }) => theme.font};
  }
`

// Renders nothing, injects CSS when mounted
<GlobalStyle />
```

The rules are removed again when the last mounted instance unmounts, and a dynamic global that changes value (e.g. a light/dark toggle) replaces its previous rules instead of accumulating them. This includes rules the server rendered (Safari 16.4+ and other browsers with constructable stylesheets).

### `ThemeProvider` & `useTheme`

Provides a theme object to all nested styled components via React context:

```tsx
const theme = {
  colors: { primary: '#3b82f6', text: '#111' },
  spacing: (n: number) => `${n * 4}px`,
}

<ThemeProvider theme={theme}>
  <App />
</ThemeProvider>
```

Access the theme from any component:

```tsx
const MyComponent = () => {
  const theme = useTheme()
  return <div style={{ color: theme.colors.primary }} />
}
```

#### TypeScript theme augmentation

Extend `DefaultTheme` for strict typing across your app:

```ts
declare module '@vitus-labs/styler' {
  interface DefaultTheme {
    colors: { primary: string; text: string }
    spacing: (n: number) => string
  }
}
```

### `sheet` & `createSheet`

The singleton `sheet` manages CSS rule injection. Every `styled()` component, `createGlobalStyle`, `keyframes` and `useCSS` writes to this one shared instance — it is not configurable per render or per request.

**SSR needs no sheet handling.** On the server, components emit their CSS as React 19 `<style precedence>` elements inside the rendered markup (see [FOUC-free SSR](#fouc-free-ssr--static-export)), so each response carries its own styles. `sheet.getStyleTag()` / `getStyles()` stay empty on this path; they only return rules you pushed manually with `sheet.insert()`.

`createSheet(options?)` creates a standalone `StyleSheet` instance. Styled components never write to it — it is only useful when you drive it yourself:

```tsx
import { createSheet } from '@vitus-labs/styler'

const manual = createSheet()
const className = manual.insert('color: red;')
const styleTag = manual.getStyleTag() // server: <style data-vl="">.vl-…{color: red;}</style>
manual.reset()
```

#### `@layer` support

The `layer` option wraps the rules an instance inserts in a CSS Cascade Layer:

```tsx
const layered = createSheet({ layer: 'components' })
layered.insert('color: red;') // emitted as @layer components{.vl-…{color: red;}}
```

Because styled components always use the shared, unlayered `sheet`, this does **not** put `styled()` output in a layer.

#### HMR cleanup

```tsx
if (import.meta.hot) {
  import.meta.hot.accept(() => {
    sheet.clearAll()
  })
}
```

## How It Works

### FOUC-free SSR & Static Export

Styler uses React 19's `<style precedence>` resource system. Each styled component renders an inline `<style href="..." precedence="medium">` element alongside its markup. React automatically hoists these to `<head>`, deduplicates by `href`, and preserves them during hydration. This eliminates Flash of Unstyled Content (FOUC) for both SSR streaming and static export (e.g. `next export`) with zero configuration. `@keyframes` referenced by a component or global style are shipped inside its `<style>` element.

`useCSS` is the exception: it returns only a class name, so there is no element to carry a `<style precedence>`. On the server it returns the (deterministic) class name but emits no CSS — the rules are injected when the client hydrates. Use `styled()` for markup that must be styled in the server HTML.

### Static path (zero runtime cost)

Templates with no function interpolations are resolved **once at component creation time**. The CSS class, rules, and `<style>` element are pre-computed and cached. The React component is a thin wrapper (with `ref` as a regular prop) that reuses the same cached element reference on every render.

```tsx
// Class + <style> element computed once at import time, not on every render
const Box = styled('div')`
  display: flex;
  padding: 16px;
`
```

### Dynamic path

The functions in a template run on every render. When they return the same values as in the last render, or as in another recent element of the same component, styler reuses the finished class and `<style>` element without building the CSS again.

### Single-pass prop builder

Styled components build the final props object in a single allocation and loop — className merging, ref injection, and prop filtering (transient `$` props, DOM validation) happen in one pass instead of three separate object spreads.

### CSS Nesting

Native CSS nesting is supported out of the box. The engine passes CSS through without transformation, so `&:hover`, `&::before`, nested selectors, and `@media` queries work as-is in all modern browsers.

```tsx
const Card = styled('div')`
  padding: 16px;

  &:hover {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  & > h2 {
    margin: 0 0 8px;
  }

  @media (min-width: 768px) {
    padding: 24px;
  }
`
```

## Benchmarks

Measured on 2026-12-23 with styler 2.11.0, styled-components 6.7.0 and Emotion 11.14 on an Apple M3 Max (Node 26.1, React 19.3.1), everything in production mode. The scripts are in [`benchmarks/`](./benchmarks), so you can check the numbers on your own machine.

### Rendering a page on the server

One page with 1,000 elements from 40 styled components (`bun run bench:page`):

| | Time per page | HTML |
|---|---:|---:|
| React, no styles | 0.33 ms | 26 KB |
| **@vitus-labs/styler** | **0.45 ms** | **39 KB** |
| styled-components | 1.67 ms | 48 KB |
| Emotion (default setup) | 1.96 ms | 377 KB |

Styler adds about 0.12 ms to what React needs anyway; styled-components adds 1.34 ms. Emotion's default setup puts a `<style>` tag next to every element, which is where its HTML size comes from.

### Rendering in the browser

The same page in Chromium 159, JavaScript time only (`bun run bench:browser`, which you can open in any browser):

| | First mount | Mount again | Update |
|---|---:|---:|---:|
| React, no styles | 0.44 ms | 0.44 ms | 0.21 ms |
| **@vitus-labs/styler** | **0.57 ms** | **0.50 ms** | **0.30 ms** |
| styled-components | 1.23 ms | 0.75 ms | 0.54 ms |
| Emotion | 1.61 ms | 1.28 ms | 1.15 ms |

Safari's and Firefox's engines give the same order. The differences are fractions of a millisecond for 1,000 elements, so an app that feels slow has another reason.

### Download size

Everything each library exports, minified and gzipped, production build, React not included (`bun run bench:size`):

| | Minified | Min + gzip |
|---|---:|---:|
| goober | 2.38 KB | 1.29 KB |
| **@vitus-labs/styler** | **19.21 KB** | **7.13 KB** |
| Emotion (`react` + `styled`) | 28.55 KB | 11.67 KB |
| styled-components | 34.65 KB | 13.45 KB |

Goober is much smaller and a good choice when size is all that matters.

## Migrating from styled-components

The API is intentionally compatible. Most code works by changing the import:

```diff
- import styled, { css, keyframes, createGlobalStyle, ThemeProvider } from 'styled-components'
+ import { styled, css, keyframes, createGlobalStyle, ThemeProvider } from '@vitus-labs/styler'
```

Key differences:

| Feature | styled-components | @vitus-labs/styler |
|---------|------------------|-------------------|
| Bundle size (min + gzip) | 13.45 KB | **7.13 KB** |
| `styled.div` shorthand | Yes | Yes |
| `as` prop | Yes | Yes |
| Ref forwarding | Yes | Yes |
| Transient `$` props | Yes | Yes |
| `shouldForwardProp` | `.withConfig()` | Second argument |
| SSR | `ServerStyleSheet` | Automatic (React 19 resources) |
| Static export | Manual setup | FOUC-free out of the box |
| CSS nesting | Preprocessed | Native (no transform) |
| `attrs()` | Yes | Use `@vitus-labs/attrs` |

## Security

Interpolated values are **trusted by contract** — the same model as styled-components and Emotion. Values are stringified and concatenated into CSS without sanitization, so interpolating untrusted third-party data (user input, URL params, API responses) can inject arbitrary CSS rules:

```tsx
// ❌ DON'T — untrusted input can break out of the declaration
const Avatar = styled.div`background-image: url(${userProvidedUrl});`

// ✅ DO — validate/allowlist untrusted values before interpolating
const safe = ALLOWED_COLORS.has(input) ? input : 'inherit'
const Tag = styled.span`color: ${safe};`
```

CSS injection can't execute script, but it can exfiltrate data (attribute selectors + `background-image: url(...)` beacons) and deface the page. Treat template interpolations like you'd treat `dangerouslySetInnerHTML`: developer-controlled values only.

SSR output is safe against `</style>` breakout — React 19 escapes style-element children, and the manual `getStyleTag()` path neutralizes the sequence as well.

## License

MIT
