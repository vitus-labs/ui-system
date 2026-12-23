import { makeItResponsive, styles } from '@vitus-labs/unistyle'

/**
 * Rocketstyle only calculates a theme. `.styles(themeToCss)` turns it into
 * styles: without it, a component has a theme and shows nothing of it.
 */
export const themeToCss = (css: (...args: any[]) => any) => css`
  ${({ $rocketstyle }: { $rocketstyle: Record<string, any> }) =>
    makeItResponsive({ theme: $rocketstyle, styles, css })};
`
