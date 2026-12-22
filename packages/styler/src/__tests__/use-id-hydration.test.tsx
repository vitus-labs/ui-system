/**
 * `useId` encodes the position in the React tree, so the server and the
 * client render of a styled component must have the same shape. The server
 * adds a <style> next to the element; when the client returned the element
 * alone, every id below a styled component differed after hydration.
 */
import { act, createElement as h, useId } from 'react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Styler = typeof import('../styled')

/** Import styler as the server sees it (`document` missing at module load). */
const onServer = async <T,>(fn: (m: Styler) => T): Promise<T> => {
  vi.resetModules()
  const original = globalThis.document
  // @ts-expect-error - SSR simulation
  delete globalThis.document
  try {
    return fn(await import('../styled'))
  } finally {
    globalThis.document = original
  }
}

const Field = ({ label = 'Name' }: { label?: string }) => {
  const id = useId()
  return h('p', null, h('label', { htmlFor: id }, label), h('input', { id }))
}

/** Every way a styled component can be built, as `m => element tree`. */
const cases: Record<string, (m: Styler, $on?: boolean) => any> = {
  static: ({ styled }) => {
    const Box = styled('div')`color: red;`
    return h(Box, null, h(Field))
  },
  'static with props': ({ styled }) => {
    const Box = styled('div')`color: red;`
    return h(Box, { title: 'x' }, h(Field), h(Field))
  },
  dynamic: ({ styled }, $on = true) => {
    const Box = styled('div')`color: ${(p: any) => (p.$on ? 'red' : 'blue')};`
    return h(Box, { $on }, h(Field))
  },
  'dynamic without css': ({ styled }) => {
    const Box = styled('div')`${() => ''}`
    return h(Box, null, h(Field))
  },
  'static without css': ({ styled }) => {
    const Box = styled('div')``
    return h(Box, null, h(Field))
  },
  'static over static': ({ styled }) => {
    const Box = styled(styled('div')`color: red;`)`margin: 0;`
    return h(Box, null, h(Field))
  },
  'empty over static': ({ styled }) => {
    const Box = styled(styled('div')`color: red;`)``
    return h(Box, null, h(Field))
  },
  'dynamic over static': ({ styled }) => {
    const Box = styled(styled('div')`color: red;`)`margin: ${() => 0};`
    return h(Box, null, h(Field))
  },
  'dynamic over dynamic': ({ styled }) => {
    const Base = styled('div')`color: ${() => 'red'};`
    const Box = styled(Base)`margin: ${() => 0};`
    return h(Box, null, h(Field))
  },
  'over a plain component': ({ styled }) => {
    const Plain = (p: any) => h('section', p)
    const Box = styled(Plain)`color: red;`
    return h(Box, null, h(Field))
  },
  nested: ({ styled }) => {
    const A = styled('div')`color: red;`
    const B = styled('div')`color: ${() => 'blue'};`
    return h(A, null, h('i'), h(B, null, h(A, null, h(Field)), h(Field)))
  },
}

describe('useId below styled components survives hydration', () => {
  let root: Root | undefined
  let host: HTMLDivElement
  let error: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    ;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
    host = document.createElement('div')
    document.body.append(host)
    error = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    act(() => root?.unmount())
    root = undefined
    host.remove()
    error.mockRestore()
    for (const el of document.querySelectorAll('style')) el.remove()
    vi.resetModules()
  })

  it.each(Object.keys(cases))('%s', async (name) => {
    const build = cases[name]!
    host.innerHTML = await onServer((m) =>
      renderToString(h('main', null, build(m))),
    )
    // Styles are hoisted to <head> by React; here they sit in the markup.
    for (const el of host.querySelectorAll('style')) document.head.append(el)
    const ids = [...host.querySelectorAll('input')].map((el) => el.id)
    expect(ids.length).toBeGreaterThan(0)

    vi.resetModules()
    const client = await import('../styled')
    const recovered = vi.fn()
    act(() => {
      root = hydrateRoot(host, h('main', null, build(client)), {
        onRecoverableError: recovered,
      })
    })

    expect(error.mock.calls.map((c: unknown[]) => String(c[0]))).toEqual([])
    expect(recovered).not.toHaveBeenCalled()
    expect([...host.querySelectorAll('input')].map((el) => el.id)).toEqual(ids)
  })

  it('keeps the element when css comes and goes', async () => {
    const { styled } = await import('../styled')
    const Box = styled('div')`${(p: any) => (p.$on ? 'color: red;' : '')}`
    host.innerHTML = ''
    const { createRoot } = await import('react-dom/client')
    root = createRoot(host)
    act(() => root!.render(h(Box, { $on: false }, h('input'))))
    const input = host.querySelector('input')!
    act(() => root!.render(h(Box, { $on: true }, h('input'))))
    expect(host.querySelector('input')).toBe(input)
    act(() => root!.render(h(Box, { $on: false }, h('input'))))
    expect(host.querySelector('input')).toBe(input)
  })
})
