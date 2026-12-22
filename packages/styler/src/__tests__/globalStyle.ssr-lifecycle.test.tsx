import { render } from '@testing-library/react'
import type { FC } from 'react'
import { hash } from '../hash'

// SSR ships globals as <style data-precedence data-href="g-a g-b">, which
// React merges per precedence. The client must own them after hydration: a
// page-level global has to go when its page unmounts.

const LANDING = 'body{background:rgb(1, 1, 1);}h1{color:rgb(2, 2, 2);}'
const LAYOUT = 'main{color:rgb(3, 3, 3);}'
const DARK = 'body{background:rgb(4, 4, 4);}html{color-scheme:dark;}'
const LIGHT = 'body{background:rgb(5, 5, 5);}'

const rulesInEffect = () =>
  [...document.styleSheets].flatMap((s) =>
    [...s.cssRules].map((r) => r.cssText.replace(/\s+/g, '')),
  )
const has = (css: string) => rulesInEffect().includes(css.replace(/\s+/g, ''))

// Loads styler after the server markup is in place, as a real page does
const hydrateWith = async (...css: string[]) => {
  document.head.innerHTML = ''
  const el = document.createElement('style')
  el.setAttribute('data-precedence', 'low')
  el.setAttribute('data-href', css.map((c) => `g-${hash(c)}`).join(' '))
  el.textContent = css.join('')
  document.head.append(el)
  vi.resetModules()
  return (await import('../globalStyle')).createGlobalStyle
}

describe('server-rendered global styles', () => {
  it('are not duplicated on hydration and go with their component', async () => {
    const createGlobalStyle = await hydrateWith(LAYOUT, LANDING)
    const Landing = createGlobalStyle`${LANDING}`
    const Layout = createGlobalStyle`${LAYOUT}`
    const App: FC<{ landing: boolean }> = ({ landing }) => (
      <>
        <Layout />
        {landing && <Landing />}
      </>
    )
    const { rerender } = render(<App landing />)
    expect(rulesInEffect()).toHaveLength(3)

    rerender(<App landing={false} />)
    expect(has('h1{color:rgb(2,2,2);}')).toBe(false)
    expect(has('body{background:rgb(1,1,1);}')).toBe(false)
    expect(has('main{color:rgb(3,3,3);}')).toBe(true)

    rerender(<App landing />)
    expect(has('h1{color:rgb(2,2,2);}')).toBe(true)
    expect(rulesInEffect()).toHaveLength(3)
  })

  it('are replaced when a dynamic global changes value', async () => {
    const createGlobalStyle = await hydrateWith(DARK)
    const Theme = createGlobalStyle`${(p: any) => (p.dark ? DARK : LIGHT)}`
    const T = Theme as FC<{ dark: boolean }>
    const { rerender } = render(<T dark />)
    rerender(<T dark={false} />)
    expect(has('html{color-scheme:dark;}')).toBe(false)
    expect(rulesInEffect()).toEqual(['body{background:rgb(5,5,5);}'])
    rerender(<T dark />)
    expect(rulesInEffect()).toHaveLength(2)
  })
})
