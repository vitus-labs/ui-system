/**
 * Memoized content area used inside Element to render one of the three
 * layout slots (before, content, after). Passes alignment, direction,
 * gap, and equalCols styling props to the underlying styled component.
 * Adds a `data-vl-element` attribute in development for debugging.
 *
 * Children are passed as raw content and rendered inside the memo boundary
 * via core `render()` — this lets React.memo skip re-renders when the
 * content reference is stable (common for component-type or string content).
 */
import { createSharedValue, render } from '@vitus-labs/core'
import { type FC, memo } from 'react'
import { jsx } from 'react/jsx-runtime'
import { IS_DEVELOPMENT, isPlainCss } from '~/utils'
import Styled from './styled'
import type { Props } from './types'

type StyleProps = Pick<
  Partial<Props>,
  | 'contentType'
  | 'parentDirection'
  | 'direction'
  | 'alignX'
  | 'alignY'
  | 'equalCols'
  | 'gap'
> & { extraStyles: Props['extendCss'] | undefined }

// `$element` itself is the key: equal slots share one object
const useStyles = createSharedValue((styles: StyleProps) => styles, {
  canShare: ({ extraStyles }) => isPlainCss(extraStyles),
})

const Component: FC<Partial<Props>> = ({
  contentType,
  tag,
  parentDirection,
  direction,
  alignX,
  alignY,
  equalCols,
  gap,
  extendCss,
  children,
}) => {
  const props: Record<string, unknown> = {
    as: tag,
    $contentType: contentType,
    $element: useStyles({
      contentType,
      parentDirection,
      direction,
      alignX,
      alignY,
      equalCols,
      gap,
      extraStyles: extendCss,
    }),
    children: render(children),
  }
  if (IS_DEVELOPMENT) props['data-vl-element'] = contentType

  return jsx(Styled, props)
}

export default memo(Component)
