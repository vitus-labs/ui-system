import { render } from '@testing-library/react'

const alignContentOfRow = async (web: boolean) => {
  vi.stubGlobal('__WEB__', web)
  vi.stubGlobal('__NATIVE__', !web)
  vi.resetModules()
  const { init } = await import('@vitus-labs/core')
  const connector = await import('@vitus-labs/connector-styler')
  init({ ...connector, component: 'div', textComponent: 'span' })
  const { default: Styled } = await import('../Row/styled')
  const { container } = render(<Styled $coolgrid={{}} />)
  return getComputedStyle(container.firstElementChild as Element).alignContent
}

// A row wraps. React Native packs wrapped lines at the start, so columns did
// not fill a row with a height of its own.
describe('Row lines', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('fill the row on React Native', async () => {
    expect(await alignContentOfRow(false)).toBe('stretch')
  })

  it('use the default on the web', async () => {
    expect(await alignContentOfRow(true)).not.toBe('stretch')
  })
})
