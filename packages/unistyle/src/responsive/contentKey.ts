// Deeper data is not worth encoding; also stops at cycles.
const MAX_DEPTH = 8

let plainData = true

// Lengths make the encoding unambiguous without escaping: no two different
// values share a key. `undefined` properties are skipped, as if absent.
const encode = (value: unknown, depth: number): string => {
  switch (typeof value) {
    case 'string':
      return `s${value.length}:${value}`
    case 'number':
      if (!Number.isFinite(value)) plainData = false
      return `n${value};`
    case 'boolean':
      return value ? 't' : 'f'
    case 'undefined':
      return 'u'
    case 'object':
      return value === null ? 'z' : encodeObject(value, depth)
    default:
      plainData = false
      return ''
  }
}

const encodeObject = (value: object, depth: number): string => {
  if (depth === MAX_DEPTH) plainData = false
  if (!plainData) return ''
  if (Array.isArray(value)) {
    let out = '['
    for (const item of value) out += encode(item, depth + 1)
    return `${out}]`
  }
  const proto = Object.getPrototypeOf(value)
  if (proto !== Object.prototype && proto !== null) {
    plainData = false
    return ''
  }
  let out = '{'
  for (const key in value) {
    const item = (value as Record<string, unknown>)[key]
    if (item !== undefined)
      out += `${key.length}:${key}${encode(item, depth + 1)}`
  }
  return `${out}}`
}

/**
 * Content key for plain-data themes (primitives, arrays, plain objects) —
 * null for anything else (functions, CSS results, class instances, NaN /
 * Infinity, cycles, bigint, symbols): two such themes could look equal yet
 * render differently. Runs once per mounted element, so it does not go
 * through `JSON.stringify` with a replacer (a callback per property).
 */
const contentKey = (theme: unknown): string | null => {
  plainData = true
  const key = encode(theme, 0)
  return plainData ? key : null
}

export default contentKey
