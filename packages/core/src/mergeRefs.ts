import type { Ref } from 'react'

type AnyRef = NonNullable<Ref<any>>

// Attach one ref and return what detaches it. React 19: a callback ref may
// return its own cleanup, which then replaces the call with `null`.
const attach = (target: AnyRef, node: unknown) => {
  if (typeof target === 'function') {
    const cleanup: unknown = target(node)
    return typeof cleanup === 'function' ? cleanup : () => target(null)
  }
  target.current = node
  return () => {
    target.current = null
  }
}

// The merged ref depends on nothing but the pair, so it needs no hook: the
// same two refs always give the same callback.
const pairs = new WeakMap<AnyRef, WeakMap<AnyRef, Ref<any>>>()

// One ref for two. With both given, a callback ref that keeps both on the live
// node, also when React replaces the DOM element (e.g. a `tag` change). With
// one or none, that ref itself: React handles it natively.
const mergeRefs = (
  first: Ref<any> | undefined,
  second: Ref<any> | undefined,
): Ref<any> | undefined => {
  if (!first || !second) return first || second || undefined
  let bySecond = pairs.get(first)
  if (!bySecond) pairs.set(first, (bySecond = new WeakMap()))
  let merged = bySecond.get(second)
  if (!merged) {
    merged = (node: unknown) => {
      const detachFirst = attach(first, node)
      const detachSecond = attach(second, node)
      return () => {
        detachFirst()
        detachSecond()
      }
    }
    bySecond.set(second, merged)
  }
  return merged
}

export default mergeRefs
