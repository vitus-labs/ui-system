import { useRef } from 'react'

type Key = Record<string, unknown>
type Entry<K, V> = { key: K; value: V }

const isSame = (a: Key, b: Key): boolean => {
  for (const name in a) if (a[name] !== b[name]) return false
  return true
}

// Creates a hook like `useMemo`, except that components share the results: with
// the same `key` values, every instance gets the same object. Caches keyed by
// object identity then work across instances, on the first render as well as
// on the server. Always pass a key with the same set of properties.
//
// An instance keeps its own last result, so it never depends on what others
// render. The last `size` results are there for the instances to come, except
// for keys `canShare` rejects: those stay with their instance.
const createSharedValue = <K extends Key, V>(
  create: (key: K) => V,
  {
    size = 16,
    canShare,
  }: { size?: number; canShare?: (key: K) => boolean } = {},
): ((key: K) => V) => {
  const recent: Entry<K, V>[] = []
  let position = 0

  const getEntry = (key: K): Entry<K, V> => {
    if (canShare?.(key) === false) return { key, value: create(key) }
    for (const entry of recent) if (isSame(entry.key, key)) return entry
    const entry = { key, value: create(key) }
    recent[position] = entry
    position = (position + 1) % size
    return entry
  }

  // Runs on every render: the rest is in `getEntry` to keep this small
  return (key) => {
    const ref = useRef<Entry<K, V> | null>(null)
    let entry = ref.current
    if (!entry || !isSame(entry.key, key)) ref.current = entry = getEntry(key)
    return entry.value
  }
}

export default createSharedValue
