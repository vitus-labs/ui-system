import compose from '~/compose'
import config, { init } from '~/config'
import Provider, { context } from '~/context'
import createSharedValue from '~/createSharedValue'
import hoistNonReactStatics from '~/hoistNonReactStatics'
import type {
  HTMLElementAttrs,
  HTMLTagAttrsByTag,
  HTMLTags,
  HTMLTextTags,
} from '~/html'
import { HTML_TAGS, HTML_TEXT_TAGS } from '~/html'
import type { IsEmpty } from '~/isEmpty'
import isEmpty from '~/isEmpty'
import isEqual from '~/isEqual'
import mergeRefs from '~/mergeRefs'
import type { Render } from '~/render'
import render from '~/render'
import type { BreakpointKeys, Breakpoints } from '~/types'
import useStableValue from '~/useStableValue'
import { get, merge, omit, pick, set, throttle } from '~/utils'

export type {
  CSSEngineConnector,
  CSSEngineResult,
  PlatformConfig,
} from '~/config'

export type {
  BreakpointKeys,
  Breakpoints,
  HTMLElementAttrs,
  HTMLTagAttrsByTag,
  HTMLTags,
  HTMLTextTags,
  IsEmpty,
  Render,
}

export {
  compose,
  config,
  context,
  createSharedValue,
  get,
  HTML_TAGS,
  HTML_TEXT_TAGS,
  hoistNonReactStatics,
  init,
  isEmpty,
  isEqual,
  merge,
  mergeRefs,
  omit,
  Provider,
  pick,
  render,
  set,
  throttle,
  useStableValue,
}
