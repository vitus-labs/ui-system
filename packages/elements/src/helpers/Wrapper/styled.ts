/**
 * Styled component for the Element wrapper layer. Handles responsive
 * block/inline-flex display, direction, alignment, and custom CSS injection.
 * Includes special handling for the `parentFix` / `childFix` flags that
 * split flex behavior across two DOM nodes for button/fieldset/legend
 * elements where a single flex container is insufficient.
 */
import { config } from '@vitus-labs/core'
import { alignContent, extendCss, makeItResponsive } from '@vitus-labs/unistyle'
import type { ResponsiveStylesCallback } from '~/types'
import type { StyledProps } from './types'

const { styled, css, component } = config

const childFixCSS = `
  display: flex;
  flex: 1;
  width: 100%;
  height: 100%;
`

const parentFixCSS = `
  flex-direction: column;
`

const styles: ResponsiveStylesCallback = ({ theme: t, css }) => css`
  ${alignContent({
    direction: t.direction,
    alignX: t.alignX,
    alignY: t.alignY,
  })};

  /*
   * Always emit a value for the block-related properties so a responsive
   * theme that flips from \`block: true\` at one breakpoint to \`block: false\`
   * at another resets cleanly. Previously \`align-self\` / \`width\` / \`height\`
   * were only set when the truthy branch matched, which left the prior
   * breakpoint's values cascading through.
   */
  ${
    __WEB__ &&
    `align-self: ${t.block ? 'stretch' : 'auto'};
     width: ${t.block ? '100%' : 'auto'};
     height: ${t.alignY === 'block' ? '100%' : 'auto'};`
  };
  ${
    // No `width: 100%` here: boxes don't shrink on React Native, so it would
    // push the siblings out of a row.
    !__WEB__ && `align-self: ${t.block ? 'stretch' : 'auto'};`
  };

  ${__WEB__ && !t.childFix && `display: ${t.block ? 'flex' : 'inline-flex'};`};
  ${__WEB__ && t.parentFix && parentFixCSS};

  ${t.extraStyles && extendCss(t.extraStyles as any)};
`

const platformCSS = __WEB__ ? `box-sizing: border-box;` : `display: flex;`

export default styled(component)`
  position: relative;
  ${platformCSS};

  ${({ $childFix }: StyledProps) => $childFix && childFixCSS};

  ${makeItResponsive({
    key: '$element',
    styles,
    css,
    normalize: true,
  })};
`
