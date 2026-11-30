/**
 * Type-level pin: values that `value()` passes through unchanged at runtime
 * (custom properties, CSS math functions, `ch` & other absolute units) must
 * be accepted by the theme property types.
 */
import { expectTypeOf } from 'vitest'
import type { ITheme } from '~/styles/styles/types'
import type { Color, PropertyValue } from '~/types'

expectTypeOf<'var(--space-2)'>().toExtend<PropertyValue>()
expectTypeOf<'clamp(1rem, 2vw, 3rem)'>().toExtend<PropertyValue>()
expectTypeOf<'min(10px, 2rem)'>().toExtend<PropertyValue>()
expectTypeOf<'max(10px, 2rem)'>().toExtend<PropertyValue>()
expectTypeOf<'calc(100% - 2rem)'>().toExtend<PropertyValue>()
expectTypeOf<'60ch'>().toExtend<PropertyValue>()
expectTypeOf<'var(--brand)'>().toExtend<Color>()

expectTypeOf<'var(--space-2)'>().toExtend<ITheme['padding']>()
expectTypeOf<'60ch'>().toExtend<ITheme['maxWidth']>()
expectTypeOf<'clamp(1rem, 2vw, 3rem)'>().toExtend<ITheme['fontSize']>()
expectTypeOf<'var(--brand)'>().toExtend<ITheme['color']>()

// still rejects arbitrary strings
expectTypeOf<'banana'>().not.toExtend<PropertyValue>()
