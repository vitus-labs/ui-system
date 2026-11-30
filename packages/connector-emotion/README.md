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
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/vitus-labs/ui-system/main/packages/connector-emotion/assets/logo-dark.svg">
    <img alt="@vitus-labs/connector-emotion" src="https://raw.githubusercontent.com/vitus-labs/ui-system/main/packages/connector-emotion/assets/logo-light.svg" height="64">
  </picture>
</div>
<!-- LOGO:END -->

# @vitus-labs/connector-emotion

CSS-in-JS connector for Emotion — bridges `@emotion/react` and `@emotion/styled` to the Vitus Labs component system.

[![npm](https://img.shields.io/npm/v/@vitus-labs/connector-emotion)](https://www.npmjs.com/package/@vitus-labs/connector-emotion)
[![license](https://img.shields.io/npm/l/@vitus-labs/connector-emotion)](https://github.com/vitus-labs/ui-system/blob/main/LICENSE)

Adapts Emotion's API to match the `CSSEngineConnector` interface expected by `@vitus-labs/core`. The `css` export wraps Emotion's template handling to support the same composition patterns used by the styler and styled-components connectors. `createGlobalStyle` wraps Emotion's `<Global>` component.

## Installation

```bash
npm install @vitus-labs/connector-emotion @emotion/react @emotion/styled
```

## Usage

```tsx
import { init } from '@vitus-labs/core'
import * as connector from '@vitus-labs/connector-emotion'

init({
  ...connector,
  component: 'div',
  textComponent: 'span',
})
```

## Exports

There is no default export — import the namespace (`import * as connector`) and spread it into `init()`.

| Export | Description |
| ------ | ----------- |
| `css` | Custom adapter — returns static strings or `(props) => string` functions |
| `styled` | Re-export of `@emotion/styled` |
| `keyframes` | Re-export of `@emotion/react` keyframes |
| `createGlobalStyle` | Wrapper component using Emotion's `<Global>` |
| `useTheme` | Re-export of `@emotion/react` useTheme |
| `provider` | Emotion's `ThemeProvider` |

## Peer Dependencies

| Package | Version |
| ------- | ------- |
| @emotion/react | >= 11 |
| @emotion/styled | >= 11 |
| react | >= 19 |

## License

MIT
