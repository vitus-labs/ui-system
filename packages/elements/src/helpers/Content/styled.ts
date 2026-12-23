/**
 * Styled component for content areas (before/content/after). Applies
 * responsive flex alignment, gap spacing between slots based on parent
 * direction (margin-right for inline, margin-bottom for rows), and
 * equalCols flex distribution. The "content" slot gets `flex: 1` to
 * fill remaining space between before and after.
 */
import { config } from '@vitus-labs/core'
import {
  alignContent,
  extendCss,
  makeItResponsive,
  value,
} from '@vitus-labs/unistyle'
import type { ResponsiveStylesCallback } from '~/types'
import type { StyledProps, ThemeProps } from './types'

const { styled, css, component } = config

const FLEX_1 = `
  flex: 1;
`

// On React Native `flex: 1` starts from a zero width. An Element that is as
// wide as its content would leave no room for this slot, and the siblings
// would cover it.
const FILL = __WEB__
  ? FLEX_1
  : `
  flex-grow: 1;
  flex-shrink: 1;
`

// --------------------------------------------------------
// calculate spacing between before / content / after
// --------------------------------------------------------
const gapDimensions = {
  inline: {
    before: 'margin-right',
    after: 'margin-left',
  },
  // row-reverse: `before` renders at the right edge, so the gap between it
  // and `content` is on its left (and mirrored for `after`).
  reverseInline: {
    before: 'margin-left',
    after: 'margin-right',
  },
  rows: {
    before: 'margin-bottom',
    after: 'margin-top',
  },
  // column-reverse: `before` renders at the bottom — mirror as above.
  reverseRows: {
    before: 'margin-top',
    after: 'margin-bottom',
  },
} as const

const calculateGap = ({
  direction,
  type,
  value,
}: {
  direction: keyof typeof gapDimensions
  type: ThemeProps['contentType']
  value: string | number | null | undefined
}) => {
  if (!direction || !type || type === 'content') return undefined

  const finalStyles = `${gapDimensions[direction][type]}: ${value};`

  return finalStyles
}

// --------------------------------------------------------
// calculations of styles to be rendered
// --------------------------------------------------------
const styles: ResponsiveStylesCallback = ({ css, theme: t, rootSize }) => css`
  ${alignContent({
    direction: t.direction,
    alignX: t.alignX,
    alignY: t.alignY,
  })};

  ${t.equalCols && FLEX_1};

  ${
    t.gap &&
    t.contentType &&
    calculateGap({
      direction: t.parentDirection,
      type: t.contentType,
      value: value(t.gap, rootSize),
    })
  };

  ${t.extraStyles && extendCss(t.extraStyles as any)};
`

// React Native starts with `align-content: flex-start`: a wrapping container
// is then only as wide as its content, and there is no room to align it in.
const platformCSS = __WEB__
  ? `box-sizing: border-box;`
  : `align-content: stretch;`

const StyledComponent = styled(component)`
  ${platformCSS};

  display: flex;
  align-self: stretch;
  flex-wrap: wrap;

  ${({ $contentType }: StyledProps) => $contentType === 'content' && FILL};

  ${makeItResponsive({
    key: '$element',
    styles,
    css,
    normalize: true,
  })};
`

export default StyledComponent
