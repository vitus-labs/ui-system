/**
 * Type-level pin for the `.attrs()` callback helpers: the implementation
 * (rocketstyleAttrsHoc / getDefaultAttrs) passes core's `render` as
 * `helpers.render` — the type must name the same key.
 */
import type { render } from '@vitus-labs/core'
import { expectTypeOf } from 'vitest'
import type { AttrsCb } from '~/types/attrs'

type Helpers = Parameters<AttrsCb<{ label: string }, object>>[2]

expectTypeOf<Helpers['render']>().toEqualTypeOf<typeof render>()
expectTypeOf<Helpers>().not.toHaveProperty('createElement')
