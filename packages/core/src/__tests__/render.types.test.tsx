import * as React from 'react'
import { isFragment, isValidElementType } from 'react-is'
import render, { isComponentType } from '../render'

// `react-is` is a dev dependency only: `render` carries its own list of element
// types, and these tests fail when React or react-is learns a new one.

const Fn = () => null
class Cls extends React.Component {}
const Ctx = React.createContext(0)

const types: Record<string, unknown> = {
  function: Fn,
  class: Cls,
  memo: React.memo(Fn),
  forwardRef: React.forwardRef(Fn),
  lazy: React.lazy(async () => ({ default: Fn })),
  context: Ctx,
  consumer: Ctx.Consumer,
  clientReference: { $$typeof: Symbol.for('react.client.reference') },
}
// Every built-in React exports as a symbol (Fragment, Suspense, Activity, ...)
for (const [name, value] of Object.entries(React)) {
  if (typeof value === 'symbol') types[name] = value
}

const others: Record<string, unknown> = {
  element: <div />,
  'fragment element': <></>,
  'memo element': React.createElement(React.memo(Fn)),
  object: {},
  array: [],
  promise: Promise.resolve(),
  symbol: Symbol('x'),
  'null-prototype object': Object.create(null),
  null: null,
  undefined,
  number: 1,
}

describe('isComponentType', () => {
  it('covers the built-ins of this React version', () => {
    expect(Object.keys(types)).toEqual(
      expect.arrayContaining(['Activity', 'Fragment', 'Suspense']),
    )
  })

  it.each(Object.entries(types))('accepts %s', (name, value) => {
    expect(isComponentType(value)).toBe(true)
    // react-is does not know <Activity> yet; everything else must agree
    if (name !== 'Activity') expect(isValidElementType(value)).toBe(true)
  })

  it.each(Object.entries(others))('rejects %s', (_, value) => {
    expect(isComponentType(value)).toBe(false)
    expect(isValidElementType(value)).toBe(false)
  })
})

describe('render', () => {
  it.each(Object.entries(types))('creates an element for %s', (_, type) => {
    const out = render(type as typeof Fn, {
      id: 'x',
    }) as React.ReactElement<any>
    expect(out.type).toBe(type)
    expect(out.props.id).toBe('x')
  })

  it('returns a fragment element untouched, as react-is defines it', () => {
    const fragment = (
      <>
        <i />
      </>
    )
    expect(isFragment(fragment)).toBe(true)
    expect(render(fragment, { id: 'x' })).toBe(fragment)
  })
})
