// Order-independent deep equality for plain objects, arrays, and primitives.
// Handles null, undefined, nested structures, and circular references via
// cycle detection. Non-plain objects (Date, RegExp, Map, Set, class instances) are
// compared by reference.

// Cycle detection needs a WeakMap per comparison, which costs far more than
// comparing ordinary props. It starts only once a comparison has walked this
// many object pairs: real props stay below it, and a cycle always gets there.
const UNTRACKED_PAIRS = 64

type State = {
  pairs: number
  seen: WeakMap<object, WeakSet<object>> | undefined
}

// True when this `(a, b)` pair was already met. It then counts as equal: the
// in-progress walk still returns false at any genuinely differing leaf. Every
// `b` is tracked per `a`, so asymmetric cycles (e.g. `a.next = a` vs
// `b1.next = b2; b2.next = b1`) terminate cleanly.
//
// Without this, real consumer code triggers stack overflow — observed when
// props include React internals (fiber owners, refs back to elements) or
// context-shaped back-references, passed through `useStableValue`.
const wasSeen = (a: object, b: object, state: State): boolean => {
  if (++state.pairs <= UNTRACKED_PAIRS) return false
  state.seen ??= new WeakMap()
  const bSet = state.seen.get(a)
  if (!bSet) {
    state.seen.set(a, new WeakSet([b]))
    return false
  }
  if (bSet.has(b)) return true
  bSet.add(b)
  return false
}

const isArrayEqual = (a: unknown[], b: unknown[], state: State): boolean => {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (!isEqualInner(a[i], b[i], state)) return false
  }
  return true
}

const isObjectEqual = (
  a: Record<string, unknown>,
  b: Record<string, unknown>,
  state: State,
): boolean => {
  // for-in instead of `Object.keys`: no key arrays. Plain objects only, so
  // there is nothing inherited to skip.
  let count = 0
  for (const key in a) {
    if (!Object.hasOwn(b, key)) return false
    if (!isEqualInner(a[key], b[key], state)) return false
    count++
  }
  for (const _ in b) count--
  return count === 0
}

const isPlain = (value: object): boolean => {
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

const isEqualInner = (a: unknown, b: unknown, state: State): boolean => {
  if (Object.is(a, b)) return true
  if (
    a == null ||
    b == null ||
    typeof a !== 'object' ||
    typeof b !== 'object'
  ) {
    return false
  }

  if (wasSeen(a, b, state)) return true

  if (Array.isArray(a)) {
    return Array.isArray(b) && isArrayEqual(a, b, state)
  }

  // Non-plain objects (Date, Map, Set, RegExp, class instances) have no
  // comparable own keys — fall back to reference equality (already failed
  // `Object.is` above) rather than reporting distinct instances as equal.
  return (
    !Array.isArray(b) &&
    isPlain(a) &&
    isPlain(b) &&
    isObjectEqual(
      a as Record<string, unknown>,
      b as Record<string, unknown>,
      state,
    )
  )
}

const isEqual = (a: unknown, b: unknown): boolean =>
  isEqualInner(a, b, { pairs: 0, seen: undefined })

export default isEqual
