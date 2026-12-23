// React Native can't read `rem`: spacing has to come out in px, like all the
// other sizes.
describe('edge on React Native', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  const side = { x: null, y: null, top: null, left: null, right: null }

  it.each([
    ['padding', 'padding: 8px;'],
    ['margin', 'margin: 8px;'],
    ['inset', 'inset: 8px;'],
  ] as const)('writes %s in px', async (property, expected) => {
    vi.stubGlobal('__WEB__', false)
    vi.resetModules()
    const { default: edge } = await import('~/styles/shorthands/edge')
    expect(edge(16)(property, { ...side, bottom: null, full: 8 })).toBe(
      expected,
    )
    expect(edge(16)(property, { ...side, bottom: 4, full: null })).toMatch(
      /bottom: 4px;$/,
    )
  })

  it('keeps rem on the web', async () => {
    const { default: edge } = await import('~/styles/shorthands/edge')
    expect(edge(16)('padding', { ...side, bottom: null, full: 8 })).toBe(
      'padding: 0.5rem;',
    )
  })
})
