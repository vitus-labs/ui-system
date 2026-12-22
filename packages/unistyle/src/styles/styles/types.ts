import type { config } from '@vitus-labs/core'
import type { CSSProperties } from 'react'
import type { Color, Defaults, PropertyValue, Size } from '~/types'

export type Func<T> = (...args: any) => T

// `CSSProperties` comes from the app's own version of `csstype`; fall back
// instead of failing where an older one doesn't know a newer property.
type CSSProp<K extends string> = K extends keyof CSSProperties
  ? CSSProperties[K]
  : string | number

export type PrimitiveValue = string | number

export type BorderColor = Color | Defaults

export type BorderImageRepeat =
  'stretch' | 'repeat' | 'round' | 'space' | Defaults

export type GridProperty = 'auto' | number | `span ${number}`

export type BorderStyle =
  | 'none'
  | 'hidden'
  | 'dotted'
  | 'dashed'
  | 'solid'
  | 'double'
  | 'groove'
  | 'ridge'
  | 'inset'
  | 'outset'
  | Defaults

export type FontSize =
  | 'medium'
  | 'xx-small'
  | 'x-small'
  | 'small'
  | 'large'
  | 'x-large'
  | 'xx-large'
  | 'smaller'
  | 'larger'
  | 'initial'
  | 'inherit'
  | PropertyValue

export type ListStyleType =
  | 'disc'
  | 'armenian'
  | 'circle'
  | 'cjk-ideographic'
  | 'decimal'
  | 'decimal-leading-zero'
  | 'georgian'
  | 'hebrew'
  | 'hiragana'
  | 'hiragana-iroha'
  | 'katakana'
  | 'katakana-iroha'
  | 'lower-alpha'
  | 'lower-greek'
  | 'lower-latin'
  | 'lower-roman'
  | 'none'
  | 'square'
  | 'upper-alpha'
  | 'upper-greek'
  | 'upper-latin'
  | 'upper-roman'
  | Defaults

export type Cursor =
  | 'alias'
  | 'all-scroll'
  | 'auto'
  | 'cell'
  | 'context-menu'
  | 'col-resize'
  | 'copy'
  | 'crosshair'
  | 'default'
  | 'e-resize'
  | 'ew-resize'
  | 'grab'
  | 'grabbing'
  | 'help'
  | 'move'
  | 'n-resize'
  | 'ne-resize'
  | 'nesw-resize'
  | 'ns-resize'
  | 'nw-resize'
  | 'nwse-resize'
  | 'no-drop'
  | 'none'
  | 'not-allowed'
  | 'pointer'
  | 'progress'
  | 'row-resize'
  | 's-resize'
  | 'se-resize'
  | 'sw-resize'
  | 'text'
  | 'URL'
  | 'vertical-text'
  | 'w-resize'
  | 'wait'
  | 'zoom-in'
  | 'zoom-out'
  | Defaults

export type ITheme = {
  // ─── INSET & POSITION ───────────────────────────────────────────
  inset: PropertyValue
  insetX: PropertyValue
  insetY: PropertyValue
  top: PropertyValue
  bottom: PropertyValue
  left: PropertyValue
  right: PropertyValue

  // ─── SIZING ─────────────────────────────────────────────────────
  width: PropertyValue | Size
  height: PropertyValue | Size
  size: PropertyValue | Size
  minWidth: PropertyValue | Size
  minHeight: PropertyValue | Size
  minSize: PropertyValue | Size
  maxWidth: PropertyValue | Size
  maxHeight: PropertyValue | Size
  maxSize: PropertyValue | Size
  aspectRatio: CSSProperties['aspectRatio']

  // ─── SPACING ────────────────────────────────────────────────────
  margin: PropertyValue
  marginTop: PropertyValue
  marginBottom: PropertyValue
  marginLeft: PropertyValue
  marginRight: PropertyValue
  marginX: PropertyValue
  marginY: PropertyValue
  padding: PropertyValue
  paddingTop: PropertyValue
  paddingBottom: PropertyValue
  paddingLeft: PropertyValue
  paddingRight: PropertyValue
  paddingX: PropertyValue
  paddingY: PropertyValue
  gap: PropertyValue

  // ─── LAYOUT ─────────────────────────────────────────────────────
  alignContent: CSSProperties['alignContent']
  alignItems: CSSProperties['alignItems']
  alignSelf: CSSProperties['alignSelf']
  all: CSSProperties['all']
  display: CSSProperties['display']
  position: CSSProperties['position']
  boxSizing: CSSProperties['boxSizing']
  float: CSSProperties['float']

  // ─── CONTAINER QUERIES ──────────────────────────────────────────
  contain: CSSProperties['contain']
  containerType: CSSProperties['containerType']
  containerName: CSSProperties['containerName']
  container: CSSProperties['container']

  // ─── FLEX ───────────────────────────────────────────────────────
  flex: CSSProperties['flex']
  flexBasis: CSSProperties['flexBasis']
  flexDirection: CSSProperties['flexDirection']
  flexFlow: CSSProperties['flexFlow']
  flexGrow: CSSProperties['flexGrow']
  flexShrink: CSSProperties['flexShrink']
  flexWrap: CSSProperties['flexWrap']
  justifyContent: CSSProperties['justifyContent']
  justifyItems: CSSProperties['justifyItems']
  justifySelf: CSSProperties['justifySelf']
  placeItems: CSSProperties['placeItems']
  placeContent: CSSProperties['placeContent']
  placeSelf: CSSProperties['placeSelf']
  rowGap: PropertyValue
  columnGap: PropertyValue

  // ─── GRID ───────────────────────────────────────────────────────
  grid: CSSProperties['grid']
  gridArea: CSSProperties['gridArea']
  gridAutoColumns: CSSProperties['gridAutoColumns']
  gridAutoFlow: CSSProperties['gridAutoFlow']
  gridAutoRows: CSSProperties['gridAutoRows']
  gridColumn: number | `${'auto' | string | number} / ${GridProperty}`
  gridColumnEnd: GridProperty
  gridColumnGap: PropertyValue
  gridColumnStart: GridProperty
  gridGap: PropertyValue
  gridRow: number | `${'auto' | string | number} / ${GridProperty}`
  gridRowStart: GridProperty
  gridRowEnd: GridProperty
  gridRowGap: PropertyValue
  gridTemplate: CSSProperties['gridTemplate']
  gridTemplateAreas: CSSProperties['gridTemplateAreas']
  gridTemplateColumns: CSSProperties['gridTemplateColumns']
  gridTemplateRows: CSSProperties['gridTemplateRows']

  // ─── POSITIONING ────────────────────────────────────────────────
  objectFit: CSSProperties['objectFit']
  objectPosition: CSSProperties['objectPosition']
  order: CSSProperties['order']
  opacity: CSSProperties['opacity']
  resize: CSSProperties['resize']
  verticalAlign: CSSProperties['verticalAlign']

  // ─── FONT & TEXT ────────────────────────────────────────────────
  lineHeight: CSSProperties['lineHeight']
  font: CSSProperties['font']
  fontFamily: CSSProperties['fontFamily']
  fontSize: FontSize
  fontSizeAdjust: CSSProperties['fontSizeAdjust']
  fontStretch: CSSProperties['fontStretch']
  fontStyle: CSSProperties['fontStyle']
  fontVariant: CSSProperties['fontVariant']
  fontWeight:
    | 'normal'
    | 'bold'
    | 'bolder'
    | 'lighter'
    | 100
    | 200
    | 300
    | 400
    | 500
    | 600
    | 700
    | 800
    | 900
    | Defaults
  fontKerning: CSSProperties['fontKerning']
  fontFeatureSettings: CSSProperties['fontFeatureSettings']
  fontVariationSettings: CSSProperties['fontVariationSettings']
  fontOpticalSizing: CSSProperties['fontOpticalSizing']
  textAlign: CSSProperties['textAlign']
  textAlignLast: CSSProperties['textAlignLast']
  textTransform: CSSProperties['textTransform']
  textDecoration: CSSProperties['textDecoration']
  textDecorationColor: CSSProperties['textDecorationColor']
  textDecorationLine: CSSProperties['textDecorationLine']
  textDecorationStyle: CSSProperties['textDecorationStyle']
  textDecorationThickness: CSSProperties['textDecorationThickness']
  textUnderlineOffset: CSSProperties['textUnderlineOffset']
  textEmphasis: CSSProperties['textEmphasis']
  textEmphasisColor: CSSProperties['textEmphasisColor']
  textEmphasisStyle: CSSProperties['textEmphasisStyle']
  letterSpacing: CSSProperties['letterSpacing']
  wordSpacing: CSSProperties['wordSpacing']
  textIndent: CSSProperties['textIndent']
  textJustify: CSSProperties['textJustify']
  textOverflow: CSSProperties['textOverflow']
  textShadow: CSSProperties['textShadow']
  textWrap: CSSProperties['textWrap']
  textRendering: CSSProperties['textRendering']
  whiteSpace: CSSProperties['whiteSpace']
  wordBreak: CSSProperties['wordBreak']
  wordWrap: CSSProperties['wordWrap']
  writingMode: CSSProperties['writingMode']
  direction: CSSProperties['direction']
  hyphens: CSSProperties['hyphens']

  // ─── LIST ───────────────────────────────────────────────────────
  listStyle: CSSProperties['listStyle']
  listStyleImage: CSSProperties['listStyleImage']
  listStylePosition: CSSProperties['listStylePosition']
  listStyleType: ListStyleType

  // ─── BACKGROUND & COLORS ───────────────────────────────────────
  color: Color
  background: string
  backgroundColor: Color
  backgroundImage: string | 'none' | Defaults
  backgroundAttachment: CSSProperties['backgroundAttachment']
  backgroundClip: CSSProperties['backgroundClip']
  backgroundOrigin: CSSProperties['backgroundOrigin']
  backgroundPosition: CSSProperties['backgroundPosition']
  backgroundRepeat: CSSProperties['backgroundRepeat']
  backgroundSize: 'auto' | PropertyValue | 'cover' | 'contain' | Defaults

  // ─── BORDERS ────────────────────────────────────────────────────
  border: string
  borderTop: string
  borderBottom: string
  borderLeft: string
  borderRight: string
  borderWidth: PropertyValue
  borderWidthX: PropertyValue
  borderWidthY: PropertyValue
  borderWidthTop: PropertyValue
  borderWidthBottom: PropertyValue
  borderWidthLeft: PropertyValue
  borderWidthRight: PropertyValue
  borderStyle: BorderStyle
  borderStyleX: BorderStyle
  borderStyleY: BorderStyle
  borderStyleTop: BorderStyle
  borderStyleBottom: BorderStyle
  borderStyleLeft: BorderStyle
  borderStyleRight: BorderStyle
  borderColor: BorderColor
  borderColorX: BorderColor
  borderColorY: BorderColor
  borderColorTop: BorderColor
  borderColorBottom: BorderColor
  borderColorLeft: BorderColor
  borderColorRight: BorderColor
  borderCollapse: 'separate' | 'collapse' | Defaults
  borderImage: string
  borderImageOutset: string
  borderImageRepeat:
    | `${BorderImageRepeat}`
    | `${BorderImageRepeat} ${BorderImageRepeat}`
  borderImageSlice: PropertyValue
  borderImageSource: string
  borderImageWidth: string
  borderSpacing: string
  borderRadius: PropertyValue
  borderRadiusTopLeft: PropertyValue
  borderRadiusLeft: PropertyValue
  borderRadiusTop: PropertyValue
  borderRadiusTopRight: PropertyValue
  borderRadiusRight: PropertyValue
  borderRadiusBottomLeft: PropertyValue
  borderRadiusBottom: PropertyValue
  borderRadiusBottomRight: PropertyValue

  // ─── VISUAL EFFECTS ─────────────────────────────────────────────
  backfaceVisibility: CSSProperties['backfaceVisibility']
  boxShadow: CSSProperties['boxShadow']
  filter: CSSProperties['filter']
  backdropFilter: CSSProperties['backdropFilter']
  mixBlendMode: CSSProperties['mixBlendMode']
  backgroundBlendMode: CSSProperties['backgroundBlendMode']
  isolation: CSSProperties['isolation']
  outline: CSSProperties['outline']
  outlineColor: CSSProperties['outlineColor']
  outlineOffset: CSSProperties['outlineOffset']
  outlineStyle: CSSProperties['outlineStyle']
  outlineWidth: CSSProperties['outlineWidth']

  // ─── ANIMATIONS ─────────────────────────────────────────────────
  animation: CSSProperties['animation']
  keyframe: any
  animationName: CSSProperties['animationName']
  animationDuration: CSSProperties['animationDuration']
  animationTimingFunction: CSSProperties['animationTimingFunction']
  animationDelay: CSSProperties['animationDelay']
  animationIterationCount: CSSProperties['animationIterationCount']
  animationDirection: CSSProperties['animationDirection']
  animationFillMode: CSSProperties['animationFillMode']
  animationPlayState: CSSProperties['animationPlayState']
  transition: CSSProperties['transition']
  transitionDelay: CSSProperties['transitionDelay']
  transitionDuration: CSSProperties['transitionDuration']
  transitionProperty: CSSProperties['transitionProperty']
  transitionTimingFunction:
    | CSSProperties['transitionTimingFunction']
    | `cubic-bezier(${number},${number},${number},${number})`
    | `cubic-bezier(${number}, ${number}, ${number}, ${number})`

  // ─── TRANSFORM ──────────────────────────────────────────────────
  transform: CSSProperties['transform']
  transformOrigin: CSSProperties['transformOrigin']
  transformStyle: CSSProperties['transformStyle']
  translate: CSSProperties['translate']
  rotate: CSSProperties['rotate']
  scale: CSSProperties['scale']
  willChange: CSSProperties['willChange']

  // ─── SCROLL ─────────────────────────────────────────────────────
  scrollBehavior: CSSProperties['scrollBehavior']
  scrollSnapType: CSSProperties['scrollSnapType']
  scrollSnapAlign: CSSProperties['scrollSnapAlign']
  scrollSnapStop: CSSProperties['scrollSnapStop']
  scrollMargin: CSSProperties['scrollMargin']
  scrollPadding: CSSProperties['scrollPadding']
  overscrollBehavior: CSSProperties['overscrollBehavior']
  overscrollBehaviorX: CSSProperties['overscrollBehaviorX']
  overscrollBehaviorY: CSSProperties['overscrollBehaviorY']

  // ─── INTERACTION ────────────────────────────────────────────────
  cursor: Cursor
  pointerEvents: CSSProperties['pointerEvents']
  userSelect: CSSProperties['userSelect']
  touchAction: CSSProperties['touchAction']
  scrollbarWidth: CSSProperties['scrollbarWidth']
  scrollbarColor: CSSProperties['scrollbarColor']
  scrollbarGutter: CSSProperties['scrollbarGutter']
  caretColor: CSSProperties['caretColor']
  accentColor: CSSProperties['accentColor']
  colorScheme: CSSProperties['colorScheme']

  // ─── LOGICAL PROPERTIES ─────────────────────────────────────────
  inlineSize: PropertyValue | Size
  blockSize: PropertyValue | Size
  minInlineSize: PropertyValue | Size
  minBlockSize: PropertyValue | Size
  maxInlineSize: PropertyValue | Size
  maxBlockSize: PropertyValue | Size
  marginInline: PropertyValue
  marginInlineStart: PropertyValue
  marginInlineEnd: PropertyValue
  marginBlock: PropertyValue
  marginBlockStart: PropertyValue
  marginBlockEnd: PropertyValue
  paddingInline: PropertyValue
  paddingInlineStart: PropertyValue
  paddingInlineEnd: PropertyValue
  paddingBlock: PropertyValue
  paddingBlockStart: PropertyValue
  paddingBlockEnd: PropertyValue
  borderInline: string
  borderBlock: string
  borderInlineStart: string
  borderInlineEnd: string
  borderBlockStart: string
  borderBlockEnd: string
  insetInline: PropertyValue
  insetInlineStart: PropertyValue
  insetInlineEnd: PropertyValue
  insetBlock: PropertyValue
  insetBlockStart: PropertyValue
  insetBlockEnd: PropertyValue

  // ─── OTHER ──────────────────────────────────────────────────────
  captionSide: CSSProperties['captionSide']
  clear: CSSProperties['clear']
  clip: CSSProperties['clip']
  clipPath: CSSProperties['clipPath']
  content: CSSProperties['content']
  contentVisibility: CSSProperties['contentVisibility']
  counterIncrement: CSSProperties['counterIncrement']
  counterReset: CSSProperties['counterReset']
  emptyCells: CSSProperties['emptyCells']
  zIndex: CSSProperties['zIndex']
  overflow: CSSProperties['overflow']
  overflowWrap: CSSProperties['overflowWrap']
  overflowX: CSSProperties['overflowX']
  overflowY: CSSProperties['overflowY']
  perspective: CSSProperties['perspective']
  perspectiveOrigin: CSSProperties['perspectiveOrigin']
  quotes: CSSProperties['quotes']
  tabSize: CSSProperties['tabSize']
  tableLayout: CSSProperties['tableLayout']
  visibility: CSSProperties['visibility']
  appearance: CSSProperties['appearance']
  imageRendering: CSSProperties['imageRendering']

  // ─── MASKS ──────────────────────────────────────────────────────
  maskImage: CSSProperties['maskImage']
  maskSize: CSSProperties['maskSize']
  maskPosition: CSSProperties['maskPosition']
  maskRepeat: CSSProperties['maskRepeat']

  // ─── SHAPES ─────────────────────────────────────────────────────
  shapeOutside: CSSProperties['shapeOutside']
  shapeMargin: CSSProperties['shapeMargin']
  shapeImageThreshold: CSSProperties['shapeImageThreshold']

  // ─── COLUMNS ────────────────────────────────────────────────────
  columnCount: CSSProperties['columnCount']
  columnWidth: CSSProperties['columnWidth']
  columnRule: CSSProperties['columnRule']
  columns: CSSProperties['columns']

  // ─── FRAGMENTATION ──────────────────────────────────────────────
  breakBefore: CSSProperties['breakBefore']
  breakAfter: CSSProperties['breakAfter']
  breakInside: CSSProperties['breakInside']
  orphans: CSSProperties['orphans']
  widows: CSSProperties['widows']
  printColorAdjust: CSSProperties['printColorAdjust']

  // ─── NEWER AND LESS COMMON CSS ──────────────────────────────────
  containIntrinsicSize: CSSProp<'containIntrinsicSize'>
  containIntrinsicWidth: CSSProp<'containIntrinsicWidth'>
  containIntrinsicHeight: CSSProp<'containIntrinsicHeight'>
  containIntrinsicInlineSize: CSSProp<'containIntrinsicInlineSize'>
  containIntrinsicBlockSize: CSSProp<'containIntrinsicBlockSize'>
  fieldSizing: CSSProp<'fieldSizing'>
  interpolateSize: CSSProp<'interpolateSize'>
  zoom: CSSProp<'zoom'>
  marginTrim: CSSProp<'marginTrim'>
  fontPalette: CSSProp<'fontPalette'>
  fontSynthesis: CSSProp<'fontSynthesis'>
  fontSynthesisWeight: CSSProp<'fontSynthesisWeight'>
  fontSynthesisStyle: CSSProp<'fontSynthesisStyle'>
  fontSynthesisSmallCaps: CSSProp<'fontSynthesisSmallCaps'>
  fontVariantAlternates: CSSProp<'fontVariantAlternates'>
  fontVariantCaps: CSSProp<'fontVariantCaps'>
  fontVariantEastAsian: CSSProp<'fontVariantEastAsian'>
  fontVariantLigatures: CSSProp<'fontVariantLigatures'>
  fontVariantNumeric: CSSProp<'fontVariantNumeric'>
  fontVariantPosition: CSSProp<'fontVariantPosition'>
  textDecorationSkipInk: CSSProp<'textDecorationSkipInk'>
  textDecorationInset: CSSProp<'textDecorationInset'>
  textUnderlinePosition: CSSProp<'textUnderlinePosition'>
  textEmphasisPosition: CSSProp<'textEmphasisPosition'>
  whiteSpaceCollapse: CSSProp<'whiteSpaceCollapse'>
  textWrapMode: CSSProp<'textWrapMode'>
  textWrapStyle: CSSProp<'textWrapStyle'>
  textBox: CSSProp<'textBox'>
  textBoxTrim: CSSProp<'textBoxTrim'>
  textBoxEdge: CSSProp<'textBoxEdge'>
  textAutospace: CSSProp<'textAutospace'>
  textOrientation: CSSProp<'textOrientation'>
  textCombineUpright: CSSProp<'textCombineUpright'>
  lineBreak: CSSProp<'lineBreak'>
  unicodeBidi: CSSProp<'unicodeBidi'>
  rubyAlign: CSSProp<'rubyAlign'>
  rubyOverhang: CSSProp<'rubyOverhang'>
  rubyPosition: CSSProp<'rubyPosition'>
  mathDepth: CSSProp<'mathDepth'>
  mathShift: CSSProp<'mathShift'>
  mathStyle: CSSProp<'mathStyle'>
  hyphenateCharacter: CSSProp<'hyphenateCharacter'>
  hyphenateLimitChars: CSSProp<'hyphenateLimitChars'>
  backgroundPositionX: CSSProp<'backgroundPositionX'>
  backgroundPositionY: CSSProp<'backgroundPositionY'>
  borderTopWidth: PropertyValue
  borderRightWidth: PropertyValue
  borderBottomWidth: PropertyValue
  borderLeftWidth: PropertyValue
  borderTopStyle: BorderStyle
  borderRightStyle: BorderStyle
  borderBottomStyle: BorderStyle
  borderLeftStyle: BorderStyle
  borderTopColor: BorderColor
  borderRightColor: BorderColor
  borderBottomColor: BorderColor
  borderLeftColor: BorderColor
  borderTopLeftRadius: PropertyValue
  borderTopRightRadius: PropertyValue
  borderBottomRightRadius: PropertyValue
  borderBottomLeftRadius: PropertyValue
  borderStartStartRadius: PropertyValue
  borderStartEndRadius: PropertyValue
  borderEndStartRadius: PropertyValue
  borderEndEndRadius: PropertyValue
  cornerShape: CSSProp<'cornerShape'>
  cornerTopShape: CSSProp<'cornerTopShape'>
  cornerRightShape: CSSProp<'cornerRightShape'>
  cornerBottomShape: CSSProp<'cornerBottomShape'>
  cornerLeftShape: CSSProp<'cornerLeftShape'>
  cornerBlockStartShape: CSSProp<'cornerBlockStartShape'>
  cornerBlockEndShape: CSSProp<'cornerBlockEndShape'>
  cornerInlineStartShape: CSSProp<'cornerInlineStartShape'>
  cornerInlineEndShape: CSSProp<'cornerInlineEndShape'>
  cornerTopLeftShape: CSSProp<'cornerTopLeftShape'>
  cornerTopRightShape: CSSProp<'cornerTopRightShape'>
  cornerBottomRightShape: CSSProp<'cornerBottomRightShape'>
  cornerBottomLeftShape: CSSProp<'cornerBottomLeftShape'>
  cornerStartStartShape: CSSProp<'cornerStartStartShape'>
  cornerStartEndShape: CSSProp<'cornerStartEndShape'>
  cornerEndStartShape: CSSProp<'cornerEndStartShape'>
  cornerEndEndShape: CSSProp<'cornerEndEndShape'>
  borderInlineWidth: PropertyValue
  borderInlineStartWidth: PropertyValue
  borderInlineEndWidth: PropertyValue
  borderBlockWidth: PropertyValue
  borderBlockStartWidth: PropertyValue
  borderBlockEndWidth: PropertyValue
  borderInlineStyle: BorderStyle
  borderInlineStartStyle: BorderStyle
  borderInlineEndStyle: BorderStyle
  borderBlockStyle: BorderStyle
  borderBlockStartStyle: BorderStyle
  borderBlockEndStyle: BorderStyle
  borderInlineColor: BorderColor
  borderInlineStartColor: BorderColor
  borderInlineEndColor: BorderColor
  borderBlockColor: BorderColor
  borderBlockStartColor: BorderColor
  borderBlockEndColor: BorderColor
  animationComposition: CSSProp<'animationComposition'>
  animationTimeline: CSSProp<'animationTimeline'>
  animationRange: CSSProp<'animationRange'>
  animationRangeStart: CSSProp<'animationRangeStart'>
  animationRangeEnd: CSSProp<'animationRangeEnd'>
  scrollTimeline: CSSProp<'scrollTimeline'>
  scrollTimelineName: CSSProp<'scrollTimelineName'>
  scrollTimelineAxis: CSSProp<'scrollTimelineAxis'>
  viewTimeline: CSSProp<'viewTimeline'>
  viewTimelineName: CSSProp<'viewTimelineName'>
  viewTimelineAxis: CSSProp<'viewTimelineAxis'>
  viewTimelineInset: CSSProp<'viewTimelineInset'>
  timelineScope: CSSProp<'timelineScope'>
  transitionBehavior: CSSProp<'transitionBehavior'>
  viewTransitionName: CSSProp<'viewTransitionName'>
  viewTransitionClass: CSSProp<'viewTransitionClass'>
  transformBox: CSSProp<'transformBox'>
  offset: CSSProp<'offset'>
  offsetPath: CSSProp<'offsetPath'>
  offsetDistance: CSSProp<'offsetDistance'>
  offsetRotate: CSSProp<'offsetRotate'>
  offsetAnchor: CSSProp<'offsetAnchor'>
  offsetPosition: CSSProp<'offsetPosition'>
  scrollMarginTop: CSSProp<'scrollMarginTop'>
  scrollMarginRight: CSSProp<'scrollMarginRight'>
  scrollMarginBottom: CSSProp<'scrollMarginBottom'>
  scrollMarginLeft: CSSProp<'scrollMarginLeft'>
  scrollMarginInline: CSSProp<'scrollMarginInline'>
  scrollMarginInlineStart: CSSProp<'scrollMarginInlineStart'>
  scrollMarginInlineEnd: CSSProp<'scrollMarginInlineEnd'>
  scrollMarginBlock: CSSProp<'scrollMarginBlock'>
  scrollMarginBlockStart: CSSProp<'scrollMarginBlockStart'>
  scrollMarginBlockEnd: CSSProp<'scrollMarginBlockEnd'>
  scrollPaddingTop: CSSProp<'scrollPaddingTop'>
  scrollPaddingRight: CSSProp<'scrollPaddingRight'>
  scrollPaddingBottom: CSSProp<'scrollPaddingBottom'>
  scrollPaddingLeft: CSSProp<'scrollPaddingLeft'>
  scrollPaddingInline: CSSProp<'scrollPaddingInline'>
  scrollPaddingInlineStart: CSSProp<'scrollPaddingInlineStart'>
  scrollPaddingInlineEnd: CSSProp<'scrollPaddingInlineEnd'>
  scrollPaddingBlock: CSSProp<'scrollPaddingBlock'>
  scrollPaddingBlockStart: CSSProp<'scrollPaddingBlockStart'>
  scrollPaddingBlockEnd: CSSProp<'scrollPaddingBlockEnd'>
  overscrollBehaviorInline: CSSProp<'overscrollBehaviorInline'>
  overscrollBehaviorBlock: CSSProp<'overscrollBehaviorBlock'>
  overflowAnchor: CSSProp<'overflowAnchor'>
  counterSet: CSSProp<'counterSet'>
  overflowInline: CSSProp<'overflowInline'>
  overflowBlock: CSSProp<'overflowBlock'>
  imageOrientation: CSSProp<'imageOrientation'>
  objectViewBox: CSSProp<'objectViewBox'>
  dynamicRangeLimit: CSSProp<'dynamicRangeLimit'>
  maskOrigin: CSSProp<'maskOrigin'>
  maskClip: CSSProp<'maskClip'>
  maskComposite: CSSProp<'maskComposite'>
  maskMode: CSSProp<'maskMode'>
  maskType: CSSProp<'maskType'>
  columnRuleWidth: CSSProp<'columnRuleWidth'>
  columnRuleStyle: CSSProp<'columnRuleStyle'>
  columnRuleColor: CSSProp<'columnRuleColor'>
  columnFill: CSSProp<'columnFill'>
  columnSpan: CSSProp<'columnSpan'>
  page: CSSProp<'page'>
  anchorName: CSSProp<'anchorName'>
  anchorScope: CSSProp<'anchorScope'>
  positionAnchor: CSSProp<'positionAnchor'>
  positionArea: CSSProp<'positionArea'>
  positionTry: CSSProp<'positionTry'>
  positionTryOrder: CSSProp<'positionTryOrder'>
  positionTryFallbacks: CSSProp<'positionTryFallbacks'>
  positionVisibility: CSSProp<'positionVisibility'>
  fill: CSSProp<'fill'>
  fillOpacity: CSSProp<'fillOpacity'>
  fillRule: CSSProp<'fillRule'>
  stroke: CSSProp<'stroke'>
  strokeWidth: CSSProp<'strokeWidth'>
  strokeOpacity: CSSProp<'strokeOpacity'>
  strokeDasharray: CSSProp<'strokeDasharray'>
  strokeDashoffset: CSSProp<'strokeDashoffset'>
  strokeLinecap: CSSProp<'strokeLinecap'>
  strokeLinejoin: CSSProp<'strokeLinejoin'>
  strokeMiterlimit: CSSProp<'strokeMiterlimit'>
  paintOrder: CSSProp<'paintOrder'>
  vectorEffect: CSSProp<'vectorEffect'>
  clipRule: CSSProp<'clipRule'>
  shapeRendering: CSSProp<'shapeRendering'>
  stopColor: CSSProp<'stopColor'>
  stopOpacity: CSSProp<'stopOpacity'>
  floodColor: CSSProp<'floodColor'>
  floodOpacity: CSSProp<'floodOpacity'>
  lightingColor: CSSProp<'lightingColor'>
  colorInterpolationFilters: CSSProp<'colorInterpolationFilters'>
  marker: CSSProp<'marker'>
  markerStart: CSSProp<'markerStart'>
  markerMid: CSSProp<'markerMid'>
  markerEnd: CSSProp<'markerEnd'>
  textAnchor: CSSProp<'textAnchor'>
  dominantBaseline: CSSProp<'dominantBaseline'>
  alignmentBaseline: CSSProp<'alignmentBaseline'>
  baselineShift: CSSProp<'baselineShift'>
  x: CSSProp<'x'>
  y: CSSProp<'y'>
  r: CSSProp<'r'>
  cx: CSSProp<'cx'>
  cy: CSSProp<'cy'>
  rx: CSSProp<'rx'>
  ry: CSSProp<'ry'>
  mask: CSSProp<'mask'>

  // ─── CUSTOM ─────────────────────────────────────────────────────
  hideEmpty: boolean
  clearFix: boolean
  fullScreen: boolean
  extendCss: ReturnType<typeof config.css> | string
}

export type InnerTheme = {
  [I in keyof ITheme]: ITheme[I] | null | undefined
}

export type Theme = {
  [I in keyof ITheme]: ITheme[I] | Func<ITheme[I]> | null | undefined
}
