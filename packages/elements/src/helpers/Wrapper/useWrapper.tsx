// Renders the outermost styled container of Element. On web, it detects
// button/fieldset/legend tags and applies a two-layer flex fix (parent + child
// Styled) because these HTML elements do not natively support `display: flex`
// consistently across browsers.
//
// A hook that returns the element, not a component: it would only add a layer
// to every Element, and `memo` could never skip it (Element is memoized
// itself, so it renders only when something has changed).
import { createSharedValue } from '@vitus-labs/core'
import type { ReactNode } from 'react'
import { jsx } from 'react/jsx-runtime'
import { IS_DEVELOPMENT, isPlainCss } from '~/utils'
import Styled from './styled'
import type { Props } from './types'
import { isWebFixNeeded } from './utils'

type StyleProps = Pick<
  Partial<Props>,
  'block' | 'direction' | 'alignX' | 'alignY' | 'extendCss'
>

const useStyles = createSharedValue(
  ({
    needsFix,
    block,
    direction,
    alignX,
    alignY,
    extendCss,
  }: StyleProps & { needsFix: boolean }) =>
    needsFix
      ? {
          outer: { parentFix: true, block, extraStyles: extendCss },
          inner: { childFix: true, direction, alignX, alignY },
        }
      : {
          outer: { block, direction, alignX, alignY, extraStyles: extendCss },
          inner: null,
        },
  { canShare: ({ extendCss }) => isPlainCss(extendCss) },
)

// `props` is what the DOM element gets, `ref` included. It is changed here.
const useWrapper = (
  props: Record<string, any>,
  {
    tag,
    isInline,
    ...style
  }: StyleProps & Pick<Partial<Props>, 'tag' | 'isInline'>,
  children: ReactNode,
) => {
  const needsFix =
    __WEB__ && !props.dangerouslySetInnerHTML && isWebFixNeeded(tag)
  const { outer, inner } = useStyles({ needsFix, ...style })

  if (IS_DEVELOPMENT) props['data-vl-element'] = 'Element'
  // after the consumer's props on purpose: their `as` must not win
  props.as = tag
  props.$element = outer
  props.children = inner
    ? jsx(Styled, {
        as: isInline ? 'span' : 'div',
        $childFix: true,
        $element: inner,
        children,
      })
    : children

  return jsx(Styled, props)
}

export default useWrapper
