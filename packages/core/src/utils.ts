// --------------------------------------------------------
// omit — create a new object without the specified keys.
// Accepts nullable input for convenience (returns `{}`).
// Uses a Set for O(1) key lookup.
//
// `keys` may be an array OR a prebuilt `ReadonlySet`. Hot callers whose key
// list is stable across renders (e.g. a component's reserved-prop list) should
// pass a memoized/module-scope Set so we skip rebuilding it on every call —
// the Set construction otherwise dominates the cost when `obj` is small.
// --------------------------------------------------------
export const omit = <T extends Record<string, any>>(
  obj: T | null | undefined,
  keys?: readonly (string | keyof T)[] | ReadonlySet<string | keyof T>,
): Partial<T> => {
  if (obj == null) return {} as Partial<T>
  if (!keys) return { ...obj }

  const keysSet: ReadonlySet<unknown> =
    keys instanceof Set ? keys : new Set(keys as readonly unknown[])
  if (keysSet.size === 0) return { ...obj }

  const result: Record<string, any> = {}

  for (const key in obj) {
    if (Object.hasOwn(obj, key) && !keysSet.has(key)) {
      result[key] = obj[key]
    }
  }

  return result as Partial<T>
}

// --------------------------------------------------------
// pick — create a new object with only the specified keys.
// Accepts nullable input for convenience (returns `{}`).
// When no keys given, returns a shallow copy of the whole object.
// --------------------------------------------------------
export const pick = <T extends Record<string, any>>(
  obj: T | null | undefined,
  keys?: readonly (string | keyof T)[],
): Partial<T> => {
  if (obj == null) return {} as Partial<T>
  if (!keys || keys.length === 0) return { ...obj }

  const result: Record<string, any> = {}

  for (const key of keys) {
    const k = key as string
    if (Object.hasOwn(obj, k)) {
      result[k] = obj[k]
    }
  }

  return result as Partial<T>
}

// --------------------------------------------------------
// get — retrieve a nested value by dot/bracket path.
// e.g. get(obj, 'a.b.c') or get(obj, 'a.children[0]')
// Returns `defaultValue` when any segment is null/undefined.
// --------------------------------------------------------
const PATH_RE = /[^.[\]]+/g

/** Split a dot/bracket path string into individual key tokens. */
const parsePath = (path: string | string[]): string[] => {
  if (Array.isArray(path)) return path
  const parts = path.match(PATH_RE)
  return parts ?? []
}

// --------------------------------------------------------
// Blocked keys for prototype-pollution prevention.
// Used by both get() and set().
// --------------------------------------------------------
const isUnsafeKey = (key: string): boolean =>
  key === '__proto__' || key === 'prototype' || key === 'constructor'

export const get = (
  obj: any,
  path: string | string[],
  defaultValue?: any,
): any => {
  const keys = parsePath(path)
  let result = obj

  for (const key of keys) {
    if (result == null || isUnsafeKey(key)) return defaultValue
    result = result[key]
  }

  return result === undefined ? defaultValue : result
}

// --------------------------------------------------------
// set — set a nested value by path (mutates the object).
// Auto-creates intermediate objects/arrays as needed.
// Blocks prototype-pollution keys (__proto__, constructor, prototype).
// --------------------------------------------------------

export const set = (
  obj: Record<string, any>,
  path: string | string[],
  value: any,
): Record<string, any> => {
  const keys = parsePath(path)

  let current = obj
  for (let i = 0; i < keys.length - 1; i++) {
    // biome-ignore lint/style/noNonNullAssertion: loop bound `i < keys.length - 1` guarantees keys[i] and keys[i+1] exist
    const key = keys[i]!
    if (isUnsafeKey(key)) return obj

    // biome-ignore lint/style/noNonNullAssertion: loop bound `i < keys.length - 1` guarantees keys[i+1] exists
    const nextKey = keys[i + 1]!
    if (isUnsafeKey(nextKey)) return obj

    if (current[key] == null) {
      // create array if next key is numeric, otherwise object
      current[key] = /^\d+$/.test(nextKey) ? [] : {}
    }

    current = current[key]
  }

  const lastKey = keys[keys.length - 1]
  if (lastKey != null && !isUnsafeKey(lastKey)) {
    current[lastKey] = value
  }

  return obj
}

// --------------------------------------------------------
// throttle — limit function execution to at most once per `wait` ms.
// By default both leading and trailing calls are enabled.
// Set `leading: false` to skip the immediate invocation.
// Set `trailing: false` to skip the deferred trailing invocation.
// Returns a throttled function with a `.cancel()` method to clear
// any pending trailing call.
// --------------------------------------------------------
export const throttle = <T extends (...args: any[]) => any>(
  fn: T,
  wait: number = 0,
  options?: { leading?: boolean; trailing?: boolean },
): T & { cancel: () => void } => {
  const leading = options?.leading !== false
  const trailing = options?.trailing !== false

  let lastCallTime: number | undefined
  let timeoutId: ReturnType<typeof setTimeout> | undefined
  let lastArgs: any[] | undefined

  const invoke = (args: any[]) => {
    lastCallTime = Date.now()
    fn(...args)
  }

  const startTrailingTimer = (args: any[], delay: number) => {
    lastArgs = args
    if (timeoutId !== undefined) return
    timeoutId = setTimeout(() => {
      timeoutId = undefined
      if (!lastArgs) return
      // Cleared first: `fn` may call the throttled function again
      const pending = lastArgs
      lastArgs = undefined
      invoke(pending)
    }, delay)
  }

  const clearTrailing = () => {
    clearTimeout(timeoutId)
    timeoutId = undefined
    lastArgs = undefined
  }

  const throttled = (...args: any[]) => {
    const now = Date.now()
    const elapsed = lastCallTime === undefined ? wait : now - lastCallTime

    // Negative when the system clock was set back
    if (elapsed >= wait || elapsed < 0) {
      if (leading) {
        // A trailing call can be overdue on a busy main thread; its older
        // arguments must not arrive after these.
        clearTrailing()
        invoke(args)
      } else {
        lastCallTime = now
        if (trailing) startTrailingTimer(args, wait)
      }
    } else if (trailing) {
      startTrailingTimer(args, wait - elapsed)
    }
  }

  throttled.cancel = () => {
    clearTrailing()
    lastCallTime = undefined
  }

  return throttled as T & { cancel: () => void }
}

// --------------------------------------------------------
// merge — deep merge objects (source wins, arrays replaced wholesale).
// Only plain objects are recursed into; class instances and arrays
// are assigned by reference. Blocks prototype-pollution keys.
// --------------------------------------------------------
const isPlainObject = (value: unknown): value is Record<string, any> =>
  value !== null &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  Object.getPrototypeOf(value) === Object.prototype

export const merge = <T extends Record<string, any>>(
  target: T,
  ...sources: Record<string, any>[]
): T => {
  for (const source of sources) {
    if (source == null) continue

    for (const key of Object.keys(source)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype')
        continue

      const targetVal = (target as any)[key]
      const sourceVal = source[key]

      if (isPlainObject(targetVal) && isPlainObject(sourceVal)) {
        ;(target as any)[key] = merge({ ...targetVal }, sourceVal)
      } else {
        ;(target as any)[key] = sourceVal
      }
    }
  }

  return target
}
