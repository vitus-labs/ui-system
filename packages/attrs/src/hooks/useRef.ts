import { type ForwardedRef, useCallback } from 'react'

type UseAttrsRef = (props: {
  $attrsRef?: ForwardedRef<unknown>
  ref?: ForwardedRef<unknown>
}) => ForwardedRef<unknown>

// Attach one ref and return what detaches it. React 19: a callback ref may
// return its own cleanup, which then replaces the call with `null`.
const attach = (target: NonNullable<ForwardedRef<unknown>>, node: unknown) => {
  if (typeof target === 'function') {
    const cleanup: unknown = target(node)
    return typeof cleanup === 'function' ? cleanup : () => target(null)
  }
  target.current = node
  return () => {
    target.current = null
  }
}

/**
 * Unifies two ref sources into a single merged callback ref.
 *
 * The attrs HOC chain creates two refs that both need to reach the same DOM node:
 * - `$attrsRef`: the consumer's original ref, forwarded through attrsHoc
 * - `ref`: a ref from any intermediate HOC added via `.compose()`
 *
 * A CALLBACK ref (not `useImperativeHandle`) is essential here: React
 * re-invokes it on every attach/detach, so both forwarded refs always track
 * the live node — including across host remounts (e.g. a `tag` change from
 * `div` to `button`). The previous `useImperativeHandle(ref, () =>
 * internalRef.current, [])` implementation snapshotted `.current` once at
 * mount, leaving consumers holding the detached old node after a remount.
 *
 * Deps on the forwarded refs: if a consumer passes a new ref identity,
 * React detaches the old callback and attaches the new one, keeping both ref
 * generations correct.
 */
const useAttrsStyleRef: UseAttrsRef = ({ $attrsRef, ref }) => {
  const merged = useCallback(
    (node: unknown) => {
      const cleanups = [$attrsRef, ref].map((r) => r && attach(r, node))
      return () => {
        for (const cleanup of cleanups) cleanup?.()
      }
    },
    [$attrsRef, ref],
  )
  // Almost always there is just one: React handles it natively
  return $attrsRef && ref ? merged : ($attrsRef ?? ref ?? null)
}

export default useAttrsStyleRef
