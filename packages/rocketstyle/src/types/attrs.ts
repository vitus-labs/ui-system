import type { render } from '@vitus-labs/core'
import type { ThemeModeKeys } from './theme'

export type AttrsCb<A, T> = (
  props: Partial<A>,
  theme: T,
  helpers: {
    mode?: ThemeModeKeys
    isDark?: boolean
    isLight?: boolean
    render: typeof render
  },
) => Partial<A>
