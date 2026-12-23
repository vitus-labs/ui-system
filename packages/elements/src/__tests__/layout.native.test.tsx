import { render } from '@testing-library/react'

/** Renders with the modules loaded for the given platform. */
const load = async (web: boolean) => {
  vi.stubGlobal('__WEB__', web)
  vi.stubGlobal('__NATIVE__', !web)
  vi.resetModules()
  const { init } = await import('@vitus-labs/core')
  const connector = await import('@vitus-labs/connector-styler')
  init({ ...connector, component: 'div', textComponent: 'span' })
  const { Element, Provider } = await import('../index')
  return (props: any) => {
    const { container } = render(
      <Provider theme={{ rootSize: 16 }}>
        <Element {...props}>text</Element>
      </Provider>,
    )
    return container.firstElementChild as HTMLElement
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

// A parent can align its children to one side. On React Native `block` did
// nothing there.
describe('block', () => {
  it('fills the parent on React Native', async () => {
    const element = await load(false)
    const block = getComputedStyle(element({ block: true }))
    expect(block.alignSelf).toBe('stretch')
    expect(block.width).not.toBe('100%')
    expect(getComputedStyle(element({})).alignSelf).toBe('auto')
  })

  it('fills the parent on the web', async () => {
    const element = await load(true)
    const block = getComputedStyle(element({ block: true }))
    expect([block.alignSelf, block.width]).toEqual(['stretch', '100%'])
    expect(getComputedStyle(element({})).width).toBe('auto')
  })
})

// The slots wrap. React Native packs wrapped lines at the start, which left no
// room for `contentAlignX` and the like.
describe('slots', () => {
  const alignContent = (element: HTMLElement) =>
    [...element.children].map((slot) => getComputedStyle(slot).alignContent)

  it('give their lines the whole space on React Native', async () => {
    const element = await load(false)
    const slots = alignContent(
      element({ beforeContent: 'a', afterContent: 'b' }),
    )
    expect(slots).toEqual(['stretch', 'stretch', 'stretch'])
  })

  // `flex: 1` starts from a zero width there: the content of an Element that is
  // as wide as its content got no room, and the next sibling covered it
  it('keep the width of their content on React Native', async () => {
    const element = await load(false)
    const [, content] = element({ beforeContent: 'a' }).children
    const { flexBasis, flexGrow, flexShrink } = getComputedStyle(
      content as Element,
    )
    expect([flexGrow, flexShrink]).toEqual(['1', '1'])
    expect(flexBasis).not.toMatch(/^0/)
    const [, equal] = element({ beforeContent: 'a', equalCols: true }).children
    expect(getComputedStyle(equal as Element).flexBasis).toMatch(/^0/)
  })

  it('leave it to the default on the web', async () => {
    const element = await load(true)
    const slots = alignContent(
      element({ beforeContent: 'a', afterContent: 'b' }),
    )
    expect(slots).not.toContain('stretch')
  })
})
