import type { ExtendCss } from './types'

export const IS_DEVELOPMENT = process.env.NODE_ENV !== 'production'

// Whether two elements can share what this `css` gives. A callback can read
// more than its arguments, so its result stays with one element.
export const isPlainCss = (css: ExtendCss | null | undefined): boolean =>
  css == null || typeof css === 'string'
