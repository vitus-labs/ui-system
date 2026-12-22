import { type ForwardedRef, useCallback } from 'react'

type UseRocketstyleRef = (props: {
  $rocketstyleRef?: ForwardedRef<unknown>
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
 * Unifies two forwarded refs (the outer consumer ref and the internal
 * rocketstyle HOC ref) into a single merged CALLBACK ref.
 *
 * React re-invokes a callback ref on every attach/detach, so both forwarded
 * refs always track the live node — including across host remounts (e.g. a
 * `tag` change). The previous `useImperativeHandle(ref, () =>
 * internalRef.current, [])` snapshotted `.current` once at mount, leaving
 * consumers holding the detached old node after a remount.
 */
const useRocketstyleRef: UseRocketstyleRef = ({ $rocketstyleRef, ref }) => {
  const merged = useCallback(
    (node: unknown) => {
      const cleanups = [$rocketstyleRef, ref].map((r) => r && attach(r, node))
      return () => {
        for (const cleanup of cleanups) cleanup?.()
      }
    },
    [$rocketstyleRef, ref],
  )
  // Almost always there is just one: React handles it natively
  return $rocketstyleRef && ref ? merged : ($rocketstyleRef ?? ref ?? null)
}

export default useRocketstyleRef
