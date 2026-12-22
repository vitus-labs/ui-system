import { config } from '@vitus-labs/core'
import styles from '../styles/styles'
import propertyMap from '../styles/styles/propertyMap'

const { css } = config as any
const render = (theme: Record<string, unknown>) =>
  String(styles({ theme: theme as any, css, rootSize: 16 }))
    .replace(/\s+/g, ' ')
    .trim()

describe('backgroundImage', () => {
  it.each([
    ['/photo.png', 'url(/photo.png)'],
    ['https://x.com/a.png?b=1', 'url(https://x.com/a.png?b=1)'],
    ['"/quoted.png"', 'url("/quoted.png")'],
    ['/my photo (1).png', 'url("/my photo (1).png")'],
    ['a"b.png', 'url("a\\"b.png")'],
    ['url(/photo.png)', 'url(/photo.png)'],
    ['linear-gradient(45deg, red, blue)', 'linear-gradient(45deg, red, blue)'],
    [
      'url(/a.png), radial-gradient(red, blue)',
      'url(/a.png), radial-gradient(red, blue)',
    ],
    ['image-set("a.png" 1x)', 'image-set("a.png" 1x)'],
    ['var(--image)', 'var(--image)'],
    ['none', 'none'],
    ['inherit', 'inherit'],
  ])('%s → %s', (value, expected) => {
    expect(render({ backgroundImage: value })).toBe(
      `background-image: ${expected};`,
    )
  })
})

describe('number units of the CSS border names match the unistyle ones', () => {
  it.each([
    [{ borderTopWidth: 1 }, 'border-top-width: 1px;'],
    [{ borderInlineWidth: 2 }, 'border-inline-width: 2px;'],
    [{ columnRuleWidth: 1 }, 'column-rule-width: 1px;'],
    [{ borderTopWidth: 'thin' }, 'border-top-width: thin;'],
    [{ borderTopLeftRadius: 8 }, 'border-top-left-radius: 0.5rem;'],
    [{ scrollMarginTop: 80 }, 'scroll-margin-top: 5rem;'],
    [{ strokeWidth: 2 }, 'stroke-width: 2;'],
    [{ r: 8 }, 'r: 0.5rem;'],
  ])('%o', (theme, expected) => {
    expect(render(theme)).toBe(expected)
  })
})

// A shorthand resets the properties it stands for, so it has to be written
// first or it silently discards the more specific key.
describe('a specific property wins over its shorthand', () => {
  const at = (key: string) =>
    propertyMap.findIndex(
      (d) => ('key' in d && d.key === key) || ('id' in d && d.id === key),
    )
  it.each([
    ['font', 'lineHeight', 'fontSize', 'fontVariantNumeric', 'fontKerning'],
    ['columns', 'columnCount', 'columnWidth'],
    ['columnRule', 'columnRuleWidth', 'columnRuleStyle', 'columnRuleColor'],
    ['container', 'containerType', 'containerName'],
    ['containIntrinsicSize', 'containIntrinsicWidth', 'containIntrinsicHeight'],
    ['flexFlow', 'flexDirection', 'flexWrap'],
    ['placeItems', 'alignItems', 'justifyItems'],
    ['placeContent', 'alignContent', 'justifyContent'],
    ['placeSelf', 'alignSelf', 'justifySelf'],
    ['mask', 'maskImage', 'maskSize', 'maskOrigin', 'maskMode'],
    ['border', 'borderTopWidth', 'borderInlineColor', 'borderImage'],
    ['borderInline', 'borderInlineStart', 'borderInlineStartWidth'],
    ['animation', 'animationName', 'animationTimeline', 'animationRange'],
    ['transition', 'transitionProperty', 'transitionBehavior'],
    ['scrollMargin', 'scrollMarginInline', 'scrollMarginInlineStart'],
    ['offset', 'offsetPath', 'offsetDistance'],
    ['marker', 'markerStart', 'markerEnd'],
    ['textWrap', 'textWrapMode', 'textWrapStyle'],
    ['cornerShape', 'cornerTopShape', 'cornerTopLeftShape'],
  ])('%s', (shorthand, ...specific) => {
    expect(at(shorthand)).toBeGreaterThan(-1)
    for (const key of specific)
      expect([key, at(key) > at(shorthand)]).toEqual([key, true])
  })
})
