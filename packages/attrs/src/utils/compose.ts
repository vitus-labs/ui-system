/**
 * Extracts HOC functions from the `.compose()` configuration and reverses
 * them for correct application order. Setting a key to `null`, `undefined`,
 * or `false` removes a previously defined HOC — only actual functions are kept.
 *
 * `compose(a, b, c)(Component)` applies as `a(b(c(Component)))`, so after
 * the reversal the LAST-defined HOC wraps OUTERMOST (renders first) and the
 * first-defined HOC sits closest to the component. attrs.tsx prepends
 * `attrsHoc`, which therefore stays outside every user HOC.
 */
type CalculateHocsFuncs = (
  options: Record<string, any>,
) => ((arg: any) => any)[]

export const calculateHocsFuncs: CalculateHocsFuncs = (options = {}) =>
  Object.values(options)
    .filter((item) => typeof item === 'function')
    .reverse()
