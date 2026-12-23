type Func = (...args: any) => Record<string, unknown>
type Obj = Record<string, unknown>

// --------------------------------------------------------
// Chain Options
// --------------------------------------------------------
/**
 * Appends a new option (function or plain object) to an existing chain
 * of option callbacks. Objects are wrapped in a thunk for uniform handling.
 */
type ChainOptions = (
  opts: Obj | Func | undefined,
  defaultOpts: Func[],
) => Func[]

export const chainOptions: ChainOptions = (opts, defaultOpts = []) => {
  const result = [...defaultOpts]

  if (typeof opts === 'function') result.push(opts)
  else if (typeof opts === 'object') result.push(() => opts)

  return result
}
