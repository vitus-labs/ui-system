/**
 * Text component for rendering inline or block-level text. Supports a
 * `paragraph` shorthand that automatically renders as a `<p>` tag, or
 * a custom `tag` for semantic HTML (h1-h6, span, etc.). Marked with
 * a static `isText` flag so other components can detect text children.
 */
import { createSharedValue, type HTMLTextTags } from '@vitus-labs/core'
import type { ReactNode } from 'react'
import { jsx } from 'react/jsx-runtime'
import { PKG_NAME } from '~/constants'
import type { ExtendCss, VLComponent } from '~/types'
import { isPlainCss } from '~/utils'
import Styled from './styled'

export type Props = Partial<{
  /**
   * Label can be used instead of children for inline syntax. But **children** prop takes a precedence
   */
  label: ReactNode
  /**
   * Children to be rendered within **Text** component.
   */
  children: ReactNode
  /**
   * Defines whether should behave as a block text element. Automatically adds **p** HTML tag
   */
  paragraph: boolean
  /**
   * Defines what kind of HTML tag should be rendered
   */
  tag: HTMLTextTags
  /**
   * If an additional styling needs to be added, it can be do so via injecting styles using this property.
   */
  css: ExtendCss
}>

// `$text`: one object per `css`, so the styled/responsive cache recognizes it
const useStyles = createSharedValue(
  ({ css }: { css: ExtendCss }) => ({ extraStyles: css }),
  { canShare: ({ css }) => isPlainCss(css) },
)

const Component: VLComponent<Props> & {
  isText?: true
} = ({ paragraph, label, children, tag, css, ref, ...props }: any) => {
  const $text = useStyles({ css })

  // `props` is a new object, made by the rest above. What a consumer passes as
  // `as` or `$text` wins.
  // The tag only diverges from `tag` on web (paragraph → `<p>`). On native the
  // underlying Styled handles the platform default, so we pass undefined.
  if (!('as' in props)) props.as = __WEB__ ? (paragraph ? 'p' : tag) : undefined
  if (!('$text' in props)) props.$text = $text
  if (ref !== undefined) props.ref = ref
  props.children = children ?? label

  return jsx(Styled, props)
}

// ----------------------------------------------
// DEFINE STATICS
// ----------------------------------------------
const name = `${PKG_NAME}/Text` as const

Component.displayName = name
Component.pkgName = PKG_NAME
Component.VITUS_LABS__COMPONENT = name
Component.isText = true

export default Component
