import isEqual from '~/isEqual'

describe('isEqual', () => {
  // Primitives
  it('should return true for identical primitives', () => {
    expect(isEqual(1, 1)).toBe(true)
    expect(isEqual('a', 'a')).toBe(true)
    expect(isEqual(true, true)).toBe(true)
  })

  it('should return false for different primitives', () => {
    expect(isEqual(1, 2)).toBe(false)
    expect(isEqual('a', 'b')).toBe(false)
    expect(isEqual(true, false)).toBe(false)
  })

  it('should handle NaN', () => {
    expect(isEqual(NaN, NaN)).toBe(true)
  })

  it('should distinguish 0 and -0', () => {
    expect(isEqual(0, -0)).toBe(false)
  })

  // Null / undefined
  it('should return true for null === null and undefined === undefined', () => {
    expect(isEqual(null, null)).toBe(true)
    expect(isEqual(undefined, undefined)).toBe(true)
  })

  it('should return false for null vs undefined', () => {
    expect(isEqual(null, undefined)).toBe(false)
  })

  it('should return false for null vs object', () => {
    expect(isEqual(null, {})).toBe(false)
    expect(isEqual({}, null)).toBe(false)
  })

  // Objects
  it('should return true for deeply equal objects', () => {
    expect(isEqual({ a: 1, b: 2 }, { a: 1, b: 2 })).toBe(true)
  })

  it('should return true regardless of key order', () => {
    expect(isEqual({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true)
  })

  it('should return false for objects with different values', () => {
    expect(isEqual({ a: 1 }, { a: 2 })).toBe(false)
  })

  it('should return false for objects with different keys', () => {
    expect(isEqual({ a: 1 }, { b: 1 })).toBe(false)
  })

  it('should return false for objects with different key counts', () => {
    expect(isEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false)
  })

  // Nested objects
  it('should deeply compare nested objects', () => {
    const a = { a: { b: { c: 1 } } }
    expect(isEqual(a, { a: { b: { c: 1 } } })).toBe(true)
    expect(isEqual(a, { a: { b: { c: 2 } } })).toBe(false)
  })

  it('should handle nested key order differences', () => {
    expect(
      isEqual({ x: { b: 2, a: 1 }, y: 3 }, { y: 3, x: { a: 1, b: 2 } }),
    ).toBe(true)
  })

  // Arrays
  it('should return true for identical arrays', () => {
    expect(isEqual([1, 2, 3], [1, 2, 3])).toBe(true)
  })

  it('should return false for arrays with different values', () => {
    expect(isEqual([1, 2], [1, 3])).toBe(false)
  })

  it('should return false for arrays with different lengths', () => {
    expect(isEqual([1, 2], [1, 2, 3])).toBe(false)
  })

  it('should not treat array and object as equal', () => {
    expect(isEqual([1], { 0: 1 })).toBe(false)
    expect(isEqual({ 0: 1 }, [1])).toBe(false)
  })

  // Mixed nested
  it('should deeply compare arrays of objects', () => {
    expect(isEqual([{ a: 1 }, { b: 2 }], [{ a: 1 }, { b: 2 }])).toBe(true)
    expect(isEqual([{ a: 1 }], [{ a: 2 }])).toBe(false)
  })

  it('should deeply compare objects with array values', () => {
    expect(isEqual({ a: [1, 2] }, { a: [1, 2] })).toBe(true)
    expect(isEqual({ a: [1, 2] }, { a: [1, 3] })).toBe(false)
  })

  // Same reference
  it('should return true for the same reference', () => {
    const obj = { a: 1 }
    expect(isEqual(obj, obj)).toBe(true)
  })

  // Type mismatches
  it('should return false for different types', () => {
    expect(isEqual(1, '1')).toBe(false)
    expect(isEqual([], {})).toBe(false)
    expect(isEqual(0, false)).toBe(false)
  })

  // Cycle detection — regression for "Maximum call stack size exceeded"
  // observed when consumer apps pass props with self/mutual references
  // (e.g. React internals: fiber owners, refs back to elements) through
  // `useStableValue`.
  it('handles self-referential objects without stack overflow', () => {
    const a: Record<string, unknown> = { x: 1 }
    a.self = a
    const b: Record<string, unknown> = { x: 1 }
    b.self = b
    expect(isEqual(a, b)).toBe(true)
  })

  it('handles mutually-referential object pairs', () => {
    const a1: Record<string, unknown> = {}
    const b1: Record<string, unknown> = {}
    a1.other = b1
    b1.other = a1
    const a2: Record<string, unknown> = {}
    const b2: Record<string, unknown> = {}
    a2.other = b2
    b2.other = a2
    expect(isEqual(a1, a2)).toBe(true)
  })

  it('still detects differences inside cyclic structures', () => {
    const a: Record<string, unknown> = { x: 1 }
    a.self = a
    const b: Record<string, unknown> = { x: 2 }
    b.self = b
    expect(isEqual(a, b)).toBe(false)
  })

  it('handles self-referential arrays', () => {
    const a: unknown[] = [1, 2]
    a.push(a)
    const b: unknown[] = [1, 2]
    b.push(b)
    expect(isEqual(a, b)).toBe(true)
  })

  // Asymmetric cycle — `a` cycles to itself; `b1` and `b2` cycle to each
  // other. Naive seen-by-`a`-only tracking overwrites between
  // `(a, b1)` and `(a, b2)` and infinite-recurses. Real consumer-side
  // graphs hit this (React internals back-refs, mutually-referential
  // contexts). We accept treating these as "equal" — structural
  // inequality in cyclic graphs is graph isomorphism (NP-hard); the
  // contract is "do not crash".
  it('handles asymmetric cycles without stack overflow', () => {
    const a: Record<string, unknown> = {}
    a.next = a
    const b1: Record<string, unknown> = {}
    const b2: Record<string, unknown> = {}
    b1.next = b2
    b2.next = b1
    expect(() => isEqual(a, b1)).not.toThrow()
  })

  it('handles long cyclic chains', () => {
    const head1: Record<string, unknown> = {}
    let cur1 = head1
    const head2: Record<string, unknown> = {}
    let cur2 = head2
    for (let i = 0; i < 50; i++) {
      const next1: Record<string, unknown> = { i }
      cur1.next = next1
      cur1 = next1
      const next2: Record<string, unknown> = { i }
      cur2.next = next2
      cur2 = next2
    }
    cur1.next = head1
    cur2.next = head2
    expect(isEqual(head1, head2)).toBe(true)
  })

  it('compares non-plain objects by reference', () => {
    expect(isEqual(new Date(2000), new Date(1000))).toBe(false)
    expect(isEqual(new Map([[1, 2]]), new Map())).toBe(false)
    expect(isEqual(new Set([1]), new Set([2]))).toBe(false)
    const d = new Date(1000)
    expect(isEqual({ d }, { d })).toBe(true)
    expect(isEqual({ d: new Date(1) }, { d: new Date(2) })).toBe(false)
  })

  it('still compares React-element-like plain objects deeply', () => {
    const el = (t: string) => ({
      $$typeof: Symbol.for('react.element'),
      type: t,
      props: { a: 1 },
    })
    expect(isEqual(el('div'), el('div'))).toBe(true)
    expect(isEqual(el('div'), el('span'))).toBe(false)
  })

  // Every node links to its parent, siblings and children: without cycle
  // detection the number of paths explodes long before the stack does.
  it('walks a large graph with links in all directions once', () => {
    type Node = { value: number; parent?: Node; children: Node[] }
    const build = (depth: number, last: number, parent?: Node): Node => {
      const node: Node = { value: depth || last, parent, children: [] }
      if (depth)
        for (let i = 0; i < 3; i++)
          node.children.push(build(depth - 1, last, node))
      return node
    }
    expect(isEqual(build(6, 1), build(6, 1))).toBe(true)
    expect(isEqual(build(6, 1), build(6, 2))).toBe(false)
  })

  it('finds a difference behind more objects than it starts tracking at', () => {
    const list = (last: string) =>
      Array.from({ length: 200 }, (_, i) => ({ id: i === 199 ? last : i }))
    expect(isEqual(list('a'), list('a'))).toBe(true)
    expect(isEqual(list('a'), list('b'))).toBe(false)
  })

  it('compares the number of keys in both directions', () => {
    expect(isEqual({ a: 1 }, { a: 1, b: undefined })).toBe(false)
    expect(isEqual({ a: 1, b: undefined }, { a: 1 })).toBe(false)
  })
})
