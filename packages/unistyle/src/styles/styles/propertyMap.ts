import camelToKebab from './camelToKebab'
import type { InnerTheme } from './types'

/**
 * Descriptor types for the data-driven CSS property map.
 *
 * - `simple`           — CSS pass-through (no unit conversion).
 * - `convert`          — Number values are converted via `values()` (px→rem,
 *                        or px with `unit: 'px'` — line widths, like `borderWidth`).
 * - `convert_fallback` — Picks first non-null from multiple theme keys, then converts.
 * - `edge`             — Spacing shorthand (margin, padding, inset, border-*) via `edge()`.
 * - `border_radius`    — Border radius shorthand via `borderRadius()`.
 * - `special`          — One-off logic (fullScreen, backgroundImage, animation, etc.).
 */
type EdgeProperty =
  | 'inset'
  | 'margin'
  | 'padding'
  | 'border-width'
  | 'border-style'
  | 'border-color'

type EdgeKeys = {
  full: keyof InnerTheme
  x: keyof InnerTheme
  y: keyof InnerTheme
  top: keyof InnerTheme
  left: keyof InnerTheme
  bottom: keyof InnerTheme
  right: keyof InnerTheme
}

type BorderRadiusKeys = {
  full: keyof InnerTheme
  top: keyof InnerTheme
  bottom: keyof InnerTheme
  left: keyof InnerTheme
  right: keyof InnerTheme
  topLeft: keyof InnerTheme
  topRight: keyof InnerTheme
  bottomLeft: keyof InnerTheme
  bottomRight: keyof InnerTheme
}

export type PropertyDescriptor =
  | { kind: 'simple'; css: string; key: keyof InnerTheme }
  | { kind: 'convert'; css: string; key: keyof InnerTheme; unit?: 'px' }
  | { kind: 'convert_fallback'; css: string; keys: (keyof InnerTheme)[] }
  | {
      kind: 'edge'
      property: EdgeProperty
      keys: EdgeKeys
    }
  | { kind: 'border_radius'; keys: BorderRadiusKeys }
  | { kind: 'special'; id: string }

/**
 * Authoring-time variant of `PropertyDescriptor`: `css` is omitted for
 * `simple`/`convert` descriptors because it always equals
 * `camelToKebab(key)` — it is derived once at module load (see the fill
 * pass below), so consumers (`processDescriptor`) always see it present.
 * Keeping ~240 redundant string literals out of the source trims the
 * bundle by ~1 KB gzipped.
 */
type AuthoredPropertyDescriptor =
  | { kind: 'simple'; css?: string; key: keyof InnerTheme }
  | { kind: 'convert'; css?: string; key: keyof InnerTheme; unit?: 'px' }
  | Exclude<PropertyDescriptor, { kind: 'simple' } | { kind: 'convert' }>

const simple = (...keys: (keyof InnerTheme)[]): AuthoredPropertyDescriptor[] =>
  keys.map((key) => ({ kind: 'simple', key }))

const convert = (
  unit: 'px' | undefined,
  ...keys: (keyof InnerTheme)[]
): AuthoredPropertyDescriptor[] =>
  keys.map((key) => ({ kind: 'convert', key, unit }))

// Order is cascade order: a shorthand comes before the properties it sets, so
// the more specific key wins (`font` before `lineHeight`).
const propertyMap: AuthoredPropertyDescriptor[] = [
  // ─── SPECIAL: fullScreen ──────────────────────────────────────────
  { kind: 'special', id: 'fullScreen' },

  // ─── POSITION ─────────────────────────────────────────────────────
  { kind: 'simple', key: 'all' },
  { kind: 'simple', key: 'display' },
  { kind: 'simple', key: 'position' },
  { kind: 'simple', key: 'boxSizing' },
  { kind: 'simple', key: 'float' },

  // ─── INSET (edge shorthand) ───────────────────────────────────────
  {
    kind: 'edge',
    property: 'inset',
    keys: {
      full: 'inset',
      x: 'insetX',
      y: 'insetY',
      top: 'top',
      left: 'left',
      bottom: 'bottom',
      right: 'right',
    },
  },

  // ─── SIZING ───────────────────────────────────────────────────────
  { kind: 'convert_fallback', css: 'width', keys: ['width', 'size'] },
  { kind: 'convert_fallback', css: 'min-width', keys: ['minWidth', 'minSize'] },
  { kind: 'convert_fallback', css: 'max-width', keys: ['maxWidth', 'maxSize'] },
  { kind: 'convert_fallback', css: 'height', keys: ['height', 'size'] },
  {
    kind: 'convert_fallback',
    css: 'min-height',
    keys: ['minHeight', 'minSize'],
  },
  {
    kind: 'convert_fallback',
    css: 'max-height',
    keys: ['maxHeight', 'maxSize'],
  },
  { kind: 'convert', key: 'gap' },
  { kind: 'convert', key: 'gridGap' },
  { kind: 'simple', key: 'aspectRatio' },
  { kind: 'simple', key: 'contain' },
  ...convert(
    undefined,
    'containIntrinsicSize',
    'containIntrinsicWidth',
    'containIntrinsicHeight',
    'containIntrinsicInlineSize',
    'containIntrinsicBlockSize',
  ),
  ...simple('fieldSizing', 'interpolateSize', 'zoom'),
  { kind: 'simple', key: 'container' },
  { kind: 'simple', key: 'containerType' },
  { kind: 'simple', key: 'containerName' },
  { kind: 'convert', key: 'inlineSize' },
  { kind: 'convert', key: 'blockSize' },
  { kind: 'convert', key: 'minInlineSize' },
  { kind: 'convert', key: 'minBlockSize' },
  { kind: 'convert', key: 'maxInlineSize' },
  { kind: 'convert', key: 'maxBlockSize' },

  // ─── SPACING (edge shorthands) ────────────────────────────────────
  {
    kind: 'edge',
    property: 'margin',
    keys: {
      full: 'margin',
      x: 'marginX',
      y: 'marginY',
      top: 'marginTop',
      left: 'marginLeft',
      bottom: 'marginBottom',
      right: 'marginRight',
    },
  },
  {
    kind: 'edge',
    property: 'padding',
    keys: {
      full: 'padding',
      x: 'paddingX',
      y: 'paddingY',
      top: 'paddingTop',
      left: 'paddingLeft',
      bottom: 'paddingBottom',
      right: 'paddingRight',
    },
  },

  // Logical spacing
  { kind: 'convert', key: 'marginInline' },
  { kind: 'convert', key: 'marginInlineStart' },
  { kind: 'convert', key: 'marginInlineEnd' },
  { kind: 'convert', key: 'marginBlock' },
  { kind: 'convert', key: 'marginBlockStart' },
  { kind: 'convert', key: 'marginBlockEnd' },
  { kind: 'convert', key: 'paddingInline' },
  { kind: 'convert', key: 'paddingInlineStart' },
  { kind: 'convert', key: 'paddingInlineEnd' },
  { kind: 'convert', key: 'paddingBlock' },
  { kind: 'convert', key: 'paddingBlockStart' },
  { kind: 'convert', key: 'paddingBlockEnd' },
  ...simple('marginTrim'),

  // Logical inset
  { kind: 'convert', key: 'insetInline' },
  { kind: 'convert', key: 'insetInlineStart' },
  { kind: 'convert', key: 'insetInlineEnd' },
  { kind: 'convert', key: 'insetBlock' },
  { kind: 'convert', key: 'insetBlockStart' },
  { kind: 'convert', key: 'insetBlockEnd' },

  // ─── FLEX ─────────────────────────────────────────────────────────
  { kind: 'simple', key: 'placeItems' },
  { kind: 'simple', key: 'placeContent' },
  { kind: 'simple', key: 'placeSelf' },
  { kind: 'simple', key: 'alignContent' },
  { kind: 'simple', key: 'alignItems' },
  { kind: 'simple', key: 'alignSelf' },
  { kind: 'simple', key: 'flex' },
  { kind: 'convert', key: 'flexBasis' },
  { kind: 'simple', key: 'flexFlow' },
  { kind: 'simple', key: 'flexDirection' },
  { kind: 'simple', key: 'flexGrow' },
  { kind: 'simple', key: 'flexShrink' },
  { kind: 'simple', key: 'flexWrap' },
  { kind: 'simple', key: 'justifyContent' },
  { kind: 'simple', key: 'justifyItems' },
  { kind: 'simple', key: 'justifySelf' },
  { kind: 'convert', key: 'rowGap' },
  { kind: 'convert', key: 'columnGap' },

  // ─── GRID ─────────────────────────────────────────────────────────
  { kind: 'simple', key: 'grid' },
  { kind: 'simple', key: 'gridArea' },
  { kind: 'convert', key: 'gridAutoColumns' },
  { kind: 'simple', key: 'gridAutoFlow' },
  { kind: 'convert', key: 'gridAutoRows' },
  { kind: 'simple', key: 'gridColumn' },
  { kind: 'simple', key: 'gridColumnEnd' },
  { kind: 'convert', key: 'gridColumnGap' },
  { kind: 'simple', key: 'gridColumnStart' },
  { kind: 'simple', key: 'gridRow' },
  { kind: 'simple', key: 'gridRowStart' },
  { kind: 'simple', key: 'gridRowEnd' },
  { kind: 'convert', key: 'gridRowGap' },
  { kind: 'simple', key: 'gridTemplate' },
  { kind: 'simple', key: 'gridTemplateAreas' },
  { kind: 'simple', key: 'gridTemplateColumns' },
  { kind: 'simple', key: 'gridTemplateRows' },

  // ─── POSITIONING ──────────────────────────────────────────────────
  { kind: 'simple', key: 'objectFit' },
  { kind: 'simple', key: 'objectPosition' },
  { kind: 'simple', key: 'order' },
  { kind: 'simple', key: 'opacity' },
  { kind: 'simple', key: 'resize' },
  { kind: 'simple', key: 'verticalAlign' },

  // ─── FONT & TEXT ──────────────────────────────────────────────────
  { kind: 'simple', key: 'font' },
  { kind: 'simple', key: 'lineHeight' },
  { kind: 'simple', key: 'fontFamily' },
  { kind: 'convert', key: 'fontSize' },
  { kind: 'simple', key: 'fontSizeAdjust' },
  { kind: 'simple', key: 'fontStretch' },
  { kind: 'simple', key: 'fontStyle' },
  { kind: 'simple', key: 'fontVariant' },
  { kind: 'simple', key: 'fontWeight' },
  { kind: 'simple', key: 'fontKerning' },
  { kind: 'simple', key: 'fontFeatureSettings' },
  { kind: 'simple', key: 'fontVariationSettings' },
  { kind: 'simple', key: 'fontOpticalSizing' },
  ...simple(
    'fontPalette',
    'fontSynthesis',
    'fontSynthesisWeight',
    'fontSynthesisStyle',
    'fontSynthesisSmallCaps',
    'fontVariantAlternates',
    'fontVariantCaps',
    'fontVariantEastAsian',
    'fontVariantLigatures',
    'fontVariantNumeric',
    'fontVariantPosition',
  ),
  { kind: 'simple', key: 'textAlign' },
  { kind: 'simple', key: 'textAlignLast' },
  { kind: 'simple', key: 'textTransform' },
  { kind: 'simple', key: 'textDecoration' },
  { kind: 'simple', key: 'textDecorationColor' },
  { kind: 'simple', key: 'textDecorationLine' },
  { kind: 'simple', key: 'textDecorationStyle' },
  { kind: 'convert', key: 'textDecorationThickness' },
  ...simple(
    'textDecorationSkipInk',
    'textDecorationInset',
    'textUnderlinePosition',
  ),
  { kind: 'convert', key: 'textUnderlineOffset' },
  { kind: 'simple', key: 'textEmphasis' },
  { kind: 'simple', key: 'textEmphasisColor' },
  { kind: 'simple', key: 'textEmphasisStyle' },
  ...simple('textEmphasisPosition'),
  { kind: 'convert', key: 'letterSpacing' },
  { kind: 'convert', key: 'wordSpacing' },
  { kind: 'convert', key: 'textIndent' },
  { kind: 'simple', key: 'textJustify' },
  { kind: 'simple', key: 'textOverflow' },
  { kind: 'simple', key: 'textShadow' },
  { kind: 'simple', key: 'textWrap' },
  { kind: 'simple', key: 'textRendering' },
  { kind: 'simple', key: 'whiteSpace' },
  ...simple(
    'whiteSpaceCollapse',
    'textWrapMode',
    'textWrapStyle',
    'textBox',
    'textBoxTrim',
    'textBoxEdge',
    'textAutospace',
    'textOrientation',
    'textCombineUpright',
    'lineBreak',
    'unicodeBidi',
    'rubyAlign',
    'rubyOverhang',
    'rubyPosition',
    'mathDepth',
    'mathShift',
    'mathStyle',
  ),
  { kind: 'simple', key: 'wordBreak' },
  { kind: 'simple', key: 'wordWrap' },
  { kind: 'simple', key: 'writingMode' },
  { kind: 'simple', key: 'direction' },
  { kind: 'simple', key: 'hyphens' },
  ...simple('hyphenateCharacter', 'hyphenateLimitChars'),

  // ─── LIST ─────────────────────────────────────────────────────────
  { kind: 'simple', key: 'listStyle' },
  { kind: 'simple', key: 'listStyleImage' },
  { kind: 'simple', key: 'listStylePosition' },
  { kind: 'simple', key: 'listStyleType' },

  // ─── BACKGROUND & COLORS ─────────────────────────────────────────
  { kind: 'simple', key: 'color' },
  { kind: 'simple', key: 'background' },
  { kind: 'simple', key: 'backgroundColor' },
  { kind: 'special', id: 'backgroundImage' },
  { kind: 'simple', key: 'backgroundAttachment' },
  { kind: 'simple', key: 'backgroundClip' },
  { kind: 'simple', key: 'backgroundOrigin' },
  { kind: 'simple', key: 'backgroundPosition' },
  ...convert(undefined, 'backgroundPositionX', 'backgroundPositionY'),
  { kind: 'simple', key: 'backgroundRepeat' },
  { kind: 'simple', key: 'backgroundSize' },

  // ─── BORDERS ──────────────────────────────────────────────────────
  {
    kind: 'border_radius',
    keys: {
      full: 'borderRadius',
      top: 'borderRadiusTop',
      bottom: 'borderRadiusBottom',
      left: 'borderRadiusLeft',
      right: 'borderRadiusRight',
      topLeft: 'borderRadiusTopLeft',
      topRight: 'borderRadiusTopRight',
      bottomLeft: 'borderRadiusBottomLeft',
      bottomRight: 'borderRadiusBottomRight',
    },
  },
  { kind: 'simple', key: 'border' },
  { kind: 'simple', key: 'borderTop' },
  { kind: 'simple', key: 'borderBottom' },
  { kind: 'simple', key: 'borderLeft' },
  { kind: 'simple', key: 'borderRight' },
  {
    kind: 'edge',
    property: 'border-width',
    keys: {
      full: 'borderWidth',
      x: 'borderWidthX',
      y: 'borderWidthY',
      top: 'borderWidthTop',
      left: 'borderWidthLeft',
      bottom: 'borderWidthBottom',
      right: 'borderWidthRight',
    },
  },
  {
    kind: 'edge',
    property: 'border-style',
    keys: {
      full: 'borderStyle',
      x: 'borderStyleX',
      y: 'borderStyleY',
      top: 'borderStyleTop',
      left: 'borderStyleLeft',
      bottom: 'borderStyleBottom',
      right: 'borderStyleRight',
    },
  },
  {
    kind: 'edge',
    property: 'border-color',
    keys: {
      full: 'borderColor',
      x: 'borderColorX',
      y: 'borderColorY',
      top: 'borderColorTop',
      left: 'borderColorLeft',
      bottom: 'borderColorBottom',
      right: 'borderColorRight',
    },
  },
  // The CSS names of single sides and corners (`borderTopWidth` next to
  // `borderWidthTop`)
  ...convert(
    'px',
    'borderTopWidth',
    'borderRightWidth',
    'borderBottomWidth',
    'borderLeftWidth',
  ),
  ...simple(
    'borderTopStyle',
    'borderRightStyle',
    'borderBottomStyle',
    'borderLeftStyle',
    'borderTopColor',
    'borderRightColor',
    'borderBottomColor',
    'borderLeftColor',
  ),
  ...convert(
    undefined,
    'borderTopLeftRadius',
    'borderTopRightRadius',
    'borderBottomRightRadius',
    'borderBottomLeftRadius',
    'borderStartStartRadius',
    'borderStartEndRadius',
    'borderEndStartRadius',
    'borderEndEndRadius',
  ),
  ...simple(
    'cornerShape',
    'cornerTopShape',
    'cornerRightShape',
    'cornerBottomShape',
    'cornerLeftShape',
    'cornerBlockStartShape',
    'cornerBlockEndShape',
    'cornerInlineStartShape',
    'cornerInlineEndShape',
    'cornerTopLeftShape',
    'cornerTopRightShape',
    'cornerBottomRightShape',
    'cornerBottomLeftShape',
    'cornerStartStartShape',
    'cornerStartEndShape',
    'cornerEndStartShape',
    'cornerEndEndShape',
  ),
  { kind: 'simple', key: 'borderImage' },
  { kind: 'simple', key: 'borderImageOutset' },
  { kind: 'simple', key: 'borderImageRepeat' },
  { kind: 'simple', key: 'borderImageSlice' },
  { kind: 'simple', key: 'borderImageSource' },
  { kind: 'simple', key: 'borderImageWidth' },
  { kind: 'convert', key: 'borderSpacing' },
  { kind: 'simple', key: 'borderCollapse' },

  // Logical borders
  { kind: 'simple', key: 'borderInline' },
  { kind: 'simple', key: 'borderBlock' },
  { kind: 'simple', key: 'borderInlineStart' },
  { kind: 'simple', key: 'borderInlineEnd' },
  { kind: 'simple', key: 'borderBlockStart' },
  { kind: 'simple', key: 'borderBlockEnd' },
  ...convert(
    'px',
    'borderInlineWidth',
    'borderInlineStartWidth',
    'borderInlineEndWidth',
    'borderBlockWidth',
    'borderBlockStartWidth',
    'borderBlockEndWidth',
  ),
  ...simple(
    'borderInlineStyle',
    'borderInlineStartStyle',
    'borderInlineEndStyle',
    'borderBlockStyle',
    'borderBlockStartStyle',
    'borderBlockEndStyle',
    'borderInlineColor',
    'borderInlineStartColor',
    'borderInlineEndColor',
    'borderBlockColor',
    'borderBlockStartColor',
    'borderBlockEndColor',
  ),

  // ─── VISUAL EFFECTS ───────────────────────────────────────────────
  { kind: 'simple', key: 'backfaceVisibility' },
  { kind: 'simple', key: 'boxShadow' },
  { kind: 'simple', key: 'filter' },
  { kind: 'simple', key: 'backdropFilter' },
  { kind: 'simple', key: 'mixBlendMode' },
  { kind: 'simple', key: 'backgroundBlendMode' },
  { kind: 'simple', key: 'isolation' },
  { kind: 'simple', key: 'outline' },
  { kind: 'simple', key: 'outlineColor' },
  { kind: 'convert', key: 'outlineOffset' },
  { kind: 'simple', key: 'outlineStyle' },
  { kind: 'convert', key: 'outlineWidth' },

  // ─── ANIMATIONS ───────────────────────────────────────────────────
  { kind: 'special', id: 'animation' },
  { kind: 'simple', key: 'animationName' },
  { kind: 'simple', key: 'animationDuration' },
  { kind: 'simple', key: 'animationTimingFunction' },
  { kind: 'simple', key: 'animationDelay' },
  { kind: 'simple', key: 'animationIterationCount' },
  { kind: 'simple', key: 'animationDirection' },
  { kind: 'simple', key: 'animationFillMode' },
  { kind: 'simple', key: 'animationPlayState' },
  ...simple(
    'animationComposition',
    'animationTimeline',
    'animationRange',
    'animationRangeStart',
    'animationRangeEnd',
    'scrollTimeline',
    'scrollTimelineName',
    'scrollTimelineAxis',
    'viewTimeline',
    'viewTimelineName',
    'viewTimelineAxis',
  ),
  ...convert(undefined, 'viewTimelineInset'),
  ...simple('timelineScope'),
  { kind: 'simple', key: 'transition' },
  { kind: 'simple', key: 'transitionDelay' },
  { kind: 'simple', key: 'transitionDuration' },
  { kind: 'simple', key: 'transitionProperty' },
  { kind: 'simple', key: 'transitionTimingFunction' },
  ...simple('transitionBehavior', 'viewTransitionName', 'viewTransitionClass'),

  // ─── TRANSFORM ────────────────────────────────────────────────────
  { kind: 'simple', key: 'transform' },
  { kind: 'simple', key: 'transformOrigin' },
  { kind: 'simple', key: 'transformStyle' },
  { kind: 'simple', key: 'translate' },
  { kind: 'simple', key: 'rotate' },
  { kind: 'simple', key: 'scale' },
  { kind: 'simple', key: 'willChange' },
  ...simple('transformBox', 'offset', 'offsetPath'),
  ...convert(undefined, 'offsetDistance'),
  ...simple('offsetRotate', 'offsetAnchor', 'offsetPosition'),

  // ─── SCROLL ───────────────────────────────────────────────────────
  { kind: 'simple', key: 'scrollBehavior' },
  { kind: 'simple', key: 'scrollSnapType' },
  { kind: 'simple', key: 'scrollSnapAlign' },
  { kind: 'simple', key: 'scrollSnapStop' },
  { kind: 'convert', key: 'scrollMargin' },
  { kind: 'convert', key: 'scrollPadding' },
  ...convert(
    undefined,
    'scrollMarginTop',
    'scrollMarginRight',
    'scrollMarginBottom',
    'scrollMarginLeft',
    'scrollMarginInline',
    'scrollMarginInlineStart',
    'scrollMarginInlineEnd',
    'scrollMarginBlock',
    'scrollMarginBlockStart',
    'scrollMarginBlockEnd',
    'scrollPaddingTop',
    'scrollPaddingRight',
    'scrollPaddingBottom',
    'scrollPaddingLeft',
    'scrollPaddingInline',
    'scrollPaddingInlineStart',
    'scrollPaddingInlineEnd',
    'scrollPaddingBlock',
    'scrollPaddingBlockStart',
    'scrollPaddingBlockEnd',
  ),
  { kind: 'simple', key: 'overscrollBehavior' },
  { kind: 'simple', key: 'overscrollBehaviorX' },
  { kind: 'simple', key: 'overscrollBehaviorY' },
  ...simple(
    'overscrollBehaviorInline',
    'overscrollBehaviorBlock',
    'overflowAnchor',
  ),

  // ─── INTERACTION ──────────────────────────────────────────────────
  { kind: 'simple', key: 'cursor' },
  { kind: 'simple', key: 'pointerEvents' },
  { kind: 'simple', key: 'userSelect' },
  { kind: 'simple', key: 'touchAction' },
  { kind: 'simple', key: 'scrollbarWidth' },
  { kind: 'simple', key: 'scrollbarColor' },
  { kind: 'simple', key: 'scrollbarGutter' },
  { kind: 'simple', key: 'caretColor' },
  { kind: 'simple', key: 'accentColor' },
  { kind: 'simple', key: 'colorScheme' },

  // ─── OTHER ────────────────────────────────────────────────────────
  { kind: 'simple', key: 'captionSide' },
  { kind: 'simple', key: 'clear' },
  { kind: 'simple', key: 'clip' },
  { kind: 'simple', key: 'clipPath' },
  { kind: 'simple', key: 'content' },
  { kind: 'simple', key: 'contentVisibility' },
  { kind: 'simple', key: 'counterIncrement' },
  { kind: 'simple', key: 'counterReset' },
  ...simple('counterSet'),
  { kind: 'simple', key: 'emptyCells' },
  { kind: 'simple', key: 'zIndex' },
  { kind: 'simple', key: 'overflow' },
  { kind: 'simple', key: 'overflowWrap' },
  { kind: 'simple', key: 'overflowX' },
  { kind: 'simple', key: 'overflowY' },
  ...simple('overflowInline', 'overflowBlock'),
  { kind: 'convert', key: 'perspective' },
  { kind: 'simple', key: 'perspectiveOrigin' },
  { kind: 'simple', key: 'quotes' },
  { kind: 'simple', key: 'tabSize' },
  { kind: 'simple', key: 'tableLayout' },
  { kind: 'simple', key: 'visibility' },
  { kind: 'simple', key: 'appearance' },
  { kind: 'simple', key: 'imageRendering' },
  ...simple('imageOrientation', 'objectViewBox', 'dynamicRangeLimit'),

  // Masks
  { kind: 'simple', key: 'mask' },
  { kind: 'simple', key: 'maskImage' },
  { kind: 'simple', key: 'maskSize' },
  { kind: 'simple', key: 'maskPosition' },
  { kind: 'simple', key: 'maskRepeat' },
  ...simple('maskOrigin', 'maskClip', 'maskComposite', 'maskMode', 'maskType'),

  // Shapes
  { kind: 'simple', key: 'shapeOutside' },
  { kind: 'convert', key: 'shapeMargin' },
  { kind: 'simple', key: 'shapeImageThreshold' },

  // Columns
  { kind: 'simple', key: 'columns' },
  { kind: 'simple', key: 'columnCount' },
  { kind: 'convert', key: 'columnWidth' },
  { kind: 'simple', key: 'columnRule' },
  ...convert('px', 'columnRuleWidth'),
  ...simple('columnRuleStyle', 'columnRuleColor', 'columnFill', 'columnSpan'),

  // Fragmentation
  { kind: 'simple', key: 'breakBefore' },
  { kind: 'simple', key: 'breakAfter' },
  { kind: 'simple', key: 'breakInside' },
  { kind: 'simple', key: 'orphans' },
  { kind: 'simple', key: 'widows' },
  { kind: 'simple', key: 'printColorAdjust' },
  ...simple('page'),

  // Anchor positioning
  ...simple(
    'anchorName',
    'anchorScope',
    'positionAnchor',
    'positionArea',
    'positionTry',
    'positionTryOrder',
    'positionTryFallbacks',
    'positionVisibility',
  ),

  // SVG (unitless numbers are valid for the stroke lengths, not for geometry)
  ...simple(
    'fill',
    'fillOpacity',
    'fillRule',
    'stroke',
    'strokeWidth',
    'strokeOpacity',
    'strokeDasharray',
    'strokeDashoffset',
    'strokeLinecap',
    'strokeLinejoin',
    'strokeMiterlimit',
    'paintOrder',
    'vectorEffect',
    'clipRule',
    'shapeRendering',
    'stopColor',
    'stopOpacity',
    'floodColor',
    'floodOpacity',
    'lightingColor',
    'colorInterpolationFilters',
    'marker',
    'markerStart',
    'markerMid',
    'markerEnd',
    'textAnchor',
    'dominantBaseline',
    'alignmentBaseline',
  ),
  ...convert(undefined, 'baselineShift', 'x', 'y', 'r', 'cx', 'cy', 'rx', 'ry'),

  // ─── CUSTOM ATTRIBUTES ────────────────────────────────────────────
  { kind: 'special', id: 'hideEmpty' },
  { kind: 'special', id: 'clearFix' },
  { kind: 'special', id: 'extendCss' },
]

// One pass at module load: derive the kebab-case CSS property name from
// the camelCase theme key for every `simple`/`convert` descriptor that
// omits it. Mutating the descriptor objects once at init keeps
// `processDescriptor` unchanged — it always sees `css` present.
for (const d of propertyMap) {
  if ((d.kind === 'simple' || d.kind === 'convert') && d.css === undefined) {
    d.css = camelToKebab(d.key)
  }
}

export default propertyMap as PropertyDescriptor[]
