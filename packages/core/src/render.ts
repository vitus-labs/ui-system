import type { ComponentType, ReactNode } from 'react'
import { cloneElement, createElement, Fragment, isValidElement } from 'react'
import isEmpty from './isEmpty'

// What `react-is` calls a valid element type, besides strings and functions:
// built-in components (symbols) and wrapped ones (objects tagged `$$typeof`).
// render.types.test.tsx compares this list with React and react-is.
const TYPES = new Set(
  [
    'activity',
    'client.reference',
    'consumer',
    'context',
    'forward_ref',
    'fragment',
    'lazy',
    'memo',
    'profiler',
    'strict_mode',
    'suspense',
    'suspense_list',
    'view_transition',
  ].map((name) => Symbol.for(`react.${name}`)),
)

/** True for anything `createElement` accepts, except tag names. */
export const isComponentType = (value: any): value is ComponentType =>
  typeof value === 'function' ||
  TYPES.has(typeof value === 'object' ? value?.$$typeof : value)

type CreateTypes = Parameters<typeof createElement>[0]
type CloneTypes = Parameters<typeof cloneElement>[0]
type RenderProps<T extends Record<string, unknown> | undefined> = (
  props: Partial<T>,
) => ReactNode

/**
 * Flexible element renderer that handles multiple content types:
 * - Primitives (string, number) — returned as-is
 * - Arrays and fragments — returned as-is
 * - Component types (class/function) — created via `createElement`
 * - Valid elements — cloned with `attachProps` if provided
 * - Falsy values — return null
 */
export type Render = <T extends Record<string, any> | undefined>(
  content?: CreateTypes | CloneTypes | ReactNode | ReactNode[] | RenderProps<T>,
  attachProps?: T,
) => ReturnType<typeof createElement> | ReturnType<typeof cloneElement> | null

const render: Render = (content, attachProps) => {
  if (content == null || content === false || content === '') return null as any

  const t = typeof content
  if (t === 'string' || t === 'number' || t === 'boolean' || t === 'bigint') {
    return content
  }

  if (Array.isArray(content)) return content

  if (isValidElement(content)) {
    return content.type === Fragment || isEmpty(attachProps)
      ? content
      : cloneElement(content, attachProps)
  }

  if (isComponentType(content)) {
    return attachProps
      ? createElement(content, attachProps)
      : createElement(content)
  }

  return content
}

export default render
