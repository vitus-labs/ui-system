import { useContext, useMemo } from 'react'
import { jsx } from 'react/jsx-runtime'
import { PKG_NAME } from '~/constants'
import { RowContext } from '~/context'
import type { ElementType } from '~/types'
import useGridContext from '~/useContext'
import { omitCtxKeys } from '~/utils'
import Styled from './styled'

/**
 * Col (column) component that reads grid settings from RowContext
 * (columns, gap, gutter) and calculates its own width as a fraction
 * of the total columns. Supports responsive size, padding, and visibility.
 */

const Component: ElementType<
  [
    'containerWidth',
    'width',
    'rowComponent',
    'rowCss',
    'colCss',
    'colComponent',
    'columns',
    'gap',
    'gutter',
    'contentAlignX',
  ]
> = ({ children, component, css, ...props }) => {
  const parentCtx = useContext(RowContext)
  const { colCss, colComponent, columns, gap, size, padding } = useGridContext({
    ...parentCtx,
    ...props,
  })

  const finalProps = omitCtxKeys(props) as Record<string, any>
  finalProps.as = component ?? colComponent
  finalProps.$coolgrid = useMemo(
    () => ({ columns, gap, size, padding, extraStyles: css ?? colCss }),
    [columns, gap, size, padding, css, colCss],
  )
  finalProps.children = children
  if (process.env.NODE_ENV !== 'production') finalProps['data-coolgrid'] = 'col'

  return jsx(Styled, finalProps)
}

const name = `${PKG_NAME}/Col`

Component.displayName = name
Component.pkgName = PKG_NAME
Component.VITUS_LABS__COMPONENT = name

export default Component
