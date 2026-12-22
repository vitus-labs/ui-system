import contentKey from '../responsive/contentKey'

describe('contentKey', () => {
  it('is equal for equal content and ignores undefined properties', () => {
    expect(contentKey({ a: 1, b: { xs: 'x' }, c: undefined })).toBe(
      contentKey({ a: 1, b: { xs: 'x' } }),
    )
  })

  it.each([
    [{ a: 1 }, { a: '1' }],
    [{ a: '' }, { a: null }],
    [{ a: true }, { a: 't' }],
    [{ a: ['1', '2'] }, { a: ['12'] }],
    [{ a: [1, 2] }, { a: [12] }],
    [{ a: 'x', b: 'y' }, { a: 'xs1:y' }],
    [{ a: '1:bs1:y' }, { a: '', b: 'y' }],
    [{ ab: 'c' }, { a: 'bc' }],
    [{ a: {} }, { a: [] }],
    [{ a: { b: 1 } }, { a: {}, b: 1 }],
    [[undefined], [null]],
  ])('differs for %j and %j', (a, b) => {
    expect(contentKey(a)).not.toBe(contentKey(b))
  })

  const cycle: Record<string, unknown> = {}
  cycle.self = cycle

  it.each([
    ['function', () => 1],
    ['nested function', { b: [() => 1] }],
    ['class instance', new Date(0)],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['bigint', 1n],
    ['symbol', Symbol('s')],
    ['cycle', cycle],
  ])('is null for %s', (_, value) => {
    expect(contentKey({ a: value })).toBeNull()
  })

  it('accepts objects without a prototype', () => {
    expect(contentKey(Object.assign(Object.create(null), { a: 1 }))).toBe(
      contentKey({ a: 1 }),
    )
  })
})
