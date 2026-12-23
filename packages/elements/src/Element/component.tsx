/**
 * Core building block of the elements package. Renders a three-section layout
 * (beforeContent / content / afterContent) inside a flex Wrapper. When only
 * content is present, the Wrapper inherits content-level alignment directly
 * to avoid an unnecessary nesting layer. Handles HTML-specific edge cases
 * like void elements (input, img) and inline elements (span, a) by
 * skipping children or switching sub-tags accordingly.
 */
import { mergeRefs, omit, render } from '@vitus-labs/core'
import { memo, type ReactNode, useLayoutEffect, useRef } from 'react'
import { PKG_NAME } from '~/constants'
import { Content, useWrapper } from '~/helpers'
import type { VLElement } from './types'
import {
  getShouldBeEmpty,
  isInlineElement,
  isNumber,
  resolveWrapperAxes,
} from './utils'

const equalize = (el: HTMLElement, direction: unknown) => {
  const beforeEl = el.firstElementChild as HTMLElement | null
  const afterEl = el.lastElementChild as HTMLElement | null
  if (!beforeEl || !afterEl || beforeEl === afterEl) return

  const type: 'height' | 'width' = direction === 'rows' ? 'height' : 'width'
  const prop = type === 'height' ? 'offsetHeight' : 'offsetWidth'

  // Clear previously applied sizes first so the natural sizes are measured —
  // otherwise equalization only ever grows and never shrinks.
  const hadBefore = beforeEl.style[type] !== ''
  const hadAfter = afterEl.style[type] !== ''
  if (hadBefore) beforeEl.style[type] = ''
  if (hadAfter) afterEl.style[type] = ''

  const beforeSize = beforeEl[prop]
  const afterSize = afterEl[prop]
  if (!Number.isInteger(beforeSize) || !Number.isInteger(afterSize)) return
  // Already balanced (and not the initial 0/0 case) — nothing to write. The
  // `> 0` guard lets jsdom (no layout engine, all sizes return 0) still
  // exercise the write path.
  if (beforeSize === afterSize && beforeSize > 0) return

  const maxSize = `${Math.max(beforeSize, afterSize)}px`
  beforeEl.style[type] = maxSize
  afterEl.style[type] = maxSize
}

const defaultDirection = 'inline'
const defaultContentDirection = 'rows'
const defaultAlignX = 'left'
const defaultAlignY = 'center'

// Everything `Element` reads itself; the rest goes to the DOM element.
// `extendCss` and `isInline` belong to the wrapper and can't be set from here.
const OWN_PROPS = new Set(
  (
    'innerRef ref tag label content children beforeContent afterContent ' +
    'equalBeforeAfter block equalCols gap direction alignX alignY css ' +
    'contentCss beforeContentCss afterContentCss contentDirection ' +
    'contentAlignX contentAlignY beforeContentDirection beforeContentAlignX ' +
    'beforeContentAlignY afterContentDirection afterContentAlignX ' +
    'afterContentAlignY extendCss isInline'
  ).split(' '),
)

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: hot path — renders without a layer or hook per slot, and every branch is one shape of the output
const Component: VLElement = (allProps) => {
  const {
    innerRef,
    ref,
    tag,
    label,
    content,
    children,
    beforeContent,
    afterContent,
    equalBeforeAfter,

    block,
    equalCols,
    gap,

    direction,
    alignX = defaultAlignX,
    alignY = defaultAlignY,

    css,

    contentDirection = defaultContentDirection,
    contentAlignX = defaultAlignX,
    contentAlignY = defaultAlignY,
  } = allProps
  const props = omit(allProps, OWN_PROPS) as Record<string, any>

  // --------------------------------------------------------
  // check if should render only single element
  // --------------------------------------------------------
  const shouldBeEmpty = __WEB__
    ? !!props.dangerouslySetInnerHTML || getShouldBeEmpty(tag)
    : false

  // --------------------------------------------------------
  // if not single element, calculate values
  // --------------------------------------------------------
  const isSimpleElement = !beforeContent && !afterContent
  const CHILDREN = children ?? content ?? label

  const isInline = __WEB__ ? isInlineElement(tag) : false
  const SUB_TAG = __WEB__ && isInline ? 'span' : undefined

  // --------------------------------------------------------
  // direction & alignX & alignY calculations
  // --------------------------------------------------------
  const { wrapperDirection, wrapperAlignX, wrapperAlignY } = resolveWrapperAxes(
    isSimpleElement,
    direction,
    alignX,
    alignY,
    contentDirection,
    contentAlignX,
    contentAlignY,
  )

  // --------------------------------------------------------
  // equalBeforeAfter: measure & equalize slot dimensions
  // --------------------------------------------------------
  const nodeRef = useRef<HTMLElement | null>(null)
  const externalRef = ref ?? innerRef
  const equal =
    __WEB__ && !!equalBeforeAfter && !!beforeContent && !!afterContent

  // biome-ignore lint/correctness/useExhaustiveDependencies: new slot contents can have a new size
  useLayoutEffect(() => {
    const node = nodeRef.current
    if (!equal || !node) return

    // Run once for the current props, then keep slot widths balanced when the
    // element resizes (instead of forcing a layout flush on every re-render).
    equalize(node, direction)

    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => equalize(node, direction))
    observer.observe(node)
    return () => observer.disconnect()
  }, [equal, beforeContent, afterContent, direction])

  // The node is only needed for measuring. Doesn't depend on `equal`: a slot
  // that comes or goes must not detach the consumer's ref.
  props.ref =
    __WEB__ && equalBeforeAfter ? mergeRefs(externalRef, nodeRef) : externalRef

  // --------------------------------------------------------
  // content: nothing in void elements (input, img, …), otherwise up to three
  // slots. A single one needs no layer of its own.
  // --------------------------------------------------------
  let body: ReactNode
  if (shouldBeEmpty) {
    body = undefined
  } else if (isSimpleElement) {
    body = render(CHILDREN)
    // An empty slot can still be a number: `afterContent={count}` shows a 0
    if (isNumber(beforeContent) || isNumber(afterContent)) {
      body = (
        <>
          {beforeContent}
          {body}
          {afterContent}
        </>
      )
    }
  } else {
    const {
      contentCss,
      beforeContentCss,
      afterContentCss,

      beforeContentDirection = defaultDirection,
      beforeContentAlignX = defaultAlignX,
      beforeContentAlignY = defaultAlignY,

      afterContentDirection = defaultDirection,
      afterContentAlignX = defaultAlignX,
      afterContentAlignY = defaultAlignY,
    } = allProps

    body = (
      <>
        {beforeContent && (
          <Content
            tag={SUB_TAG}
            contentType="before"
            parentDirection={wrapperDirection}
            extendCss={beforeContentCss}
            direction={beforeContentDirection}
            alignX={beforeContentAlignX}
            alignY={beforeContentAlignY}
            equalCols={equalCols}
            gap={gap}
          >
            {beforeContent}
          </Content>
        )}

        <Content
          tag={SUB_TAG}
          contentType="content"
          parentDirection={wrapperDirection}
          extendCss={contentCss}
          direction={contentDirection}
          alignX={contentAlignX}
          alignY={contentAlignY}
          equalCols={equalCols}
        >
          {CHILDREN}
        </Content>

        {afterContent && (
          <Content
            tag={SUB_TAG}
            contentType="after"
            parentDirection={wrapperDirection}
            extendCss={afterContentCss}
            direction={afterContentDirection}
            alignX={afterContentAlignX}
            alignY={afterContentAlignY}
            equalCols={equalCols}
            gap={gap}
          >
            {afterContent}
          </Content>
        )}
      </>
    )
  }

  return useWrapper(
    props,
    {
      tag,
      isInline,
      block,
      direction: wrapperDirection,
      alignX: wrapperAlignX,
      alignY: wrapperAlignY,
      extendCss: css,
    },
    body,
  )
}

const name = `${PKG_NAME}/Element` as const

// Memoize so parent re-renders don't re-run the body when Element's props
// are referentially stable. The VL statics are attached to the memoized
// wrapper so rocketstyle/attrs detection still works.
const MemoComponent = memo(Component) as unknown as VLElement
MemoComponent.displayName = name
MemoComponent.pkgName = PKG_NAME
MemoComponent.VITUS_LABS__COMPONENT = name

export default MemoComponent
