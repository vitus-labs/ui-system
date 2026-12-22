/**
 * `mode(light, dark)` is a callback while the theme is written and a plain
 * value by the time `.styles()` reads it. `$rocketstyle` used to keep the
 * callback type, so passing it on to `makeItResponsive` needed a cast.
 */
import { Element } from '@vitus-labs/elements'
import { makeItResponsive, styles } from '@vitus-labs/unistyle'
import rocketstyle from '~/init'

const _Card = rocketstyle()({ component: Element, name: 'Card' })
  .theme((_theme, mode) => ({
    padding: 20,
    color: mode('#000', '#fff'),
    zIndex: mode(1, 'auto'),
    hover: { color: mode('#111', '#eee') },
  }))
  .styles(
    (css) => css`
      ${({ $rocketstyle: t }) => {
        const _color: string = t.color
        const _padding: number = t.padding
        const _zIndex: string | number = t.zIndex
        const _hover: string = t.hover.color
        // @ts-expect-error — resolved, no longer a callback
        t.color('light')
        return makeItResponsive({ theme: t, styles, css })
      }};
    `,
  )
