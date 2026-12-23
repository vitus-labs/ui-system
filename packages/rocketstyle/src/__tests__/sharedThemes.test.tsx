/**
 * What a component calculates from its chain is calculated once and shared by
 * all of its instances (2026-12 performance work).
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { styled } from '@vitus-labs/styler'
import createThemeResolver, { step } from '../cache/themeResolver'
import { Provider } from '../index'
import rocketstyle from '../init'

const theme = { rootSize: 16, color: 'red' }
const Host = (p: any) => <i className={p.className} />
const wrapper = ({ children }: any) => (
  <Provider theme={theme}>{children}</Provider>
)

/** Records what the rendered component gets, per `id`. */
const createLeaf = () => {
  const seen: Record<string, any> = {}
  const renders: string[] = []
  const Leaf = ({ id, children, $rocketstyle, $rocketstate, ...rest }: any) => {
    seen[id] = { $rocketstyle, $rocketstate, rest }
    renders.push(id)
    return <div data-testid={id}>{children}</div>
  }
  return { Leaf, seen, renders }
}

// `styled: false`: the leaf gets the props itself
const create = (Leaf: any, options?: any): any =>
  rocketstyle(options)({ name: 'Shared', component: Leaf }).config({
    styled: false,
  } as any)

describe('themes shared by instances', () => {
  it('calculates each combination of styling props once', () => {
    const { Leaf, seen } = createLeaf()
    const Comp = create(Leaf)
      .theme({ color: 'black', nested: { a: 1 } })
      .states({ primary: { color: 'blue' }, danger: { color: 'red' } })
      .sizes({ sm: { size: 1 }, 2: { size: 2 } })
    render(
      <>
        <Comp id="a" state="primary" size="sm" />
        <Comp id="b" state="primary" size="sm" />
        <Comp id="boolean" primary sm />
        <Comp id="c" state="danger" size="sm" />
        <Comp id="none" />
        <Comp id="number" size={2} />
        <Comp id="string" size="2" />
        <Comp id="off" primary={false} state={null} />
      </>,
      { wrapper },
    )
    expect(seen.b.$rocketstyle).toBe(seen.a.$rocketstyle)
    expect(seen.boolean.$rocketstyle).toEqual(seen.a.$rocketstyle)
    expect(seen.boolean.$rocketstate).toEqual(seen.a.$rocketstate)
    expect(seen.a.$rocketstyle).toEqual({
      color: 'blue',
      nested: { a: 1 },
      size: 1,
    })
    expect(seen.c.$rocketstyle.color).toBe('red')
    expect(seen.none.$rocketstyle).toEqual({ color: 'black', nested: { a: 1 } })
    expect(seen.off.$rocketstyle).toBe(seen.none.$rocketstyle)
    expect(seen.number.$rocketstyle.size).toBe(2)
    expect(seen.number.$rocketstate.size).toBe(2)
    expect(seen.string.$rocketstate.size).toBe('2')
    expect(seen.a.rest).toEqual({ 'data-rocketstyle': 'Shared' })
  })

  it('tells multi-value combinations apart', () => {
    const { Leaf, seen } = createLeaf()
    const Comp = create(Leaf, {
      dimensions: { mods: { propName: 'mod', multi: true }, states: 'state' },
      useBooleans: false,
    })
      .mods({ a: { a: 1 }, b: { b: 1 }, 'a,b': { both: 1 } })
      .states({ a: { state: 'a' } })
    render(
      <>
        <Comp id="ab" mod={['a', 'b']} />
        <Comp id="again" mod={['a', 'b']} />
        <Comp id="a" mod={['a']} state="a" />
        <Comp id="one" mod="a,b" />
        <Comp id="empty" mod={[]} />
      </>,
      { wrapper },
    )
    expect(seen.ab.$rocketstyle).toEqual({ a: 1, b: 1 })
    expect(seen.again.$rocketstyle).toBe(seen.ab.$rocketstyle)
    expect(seen.a.$rocketstyle).toEqual({ a: 1, state: 'a' })
    expect(seen.one.$rocketstyle).toEqual({ both: 1 })
    expect(seen.empty.$rocketstyle).toEqual({})
  })

  it('keeps the modes and app themes apart', () => {
    const { Leaf, seen } = createLeaf()
    const Comp = create(Leaf).theme((t: any, mode: any) => ({
      color: mode(t.color, 'white'),
    }))
    render(
      <>
        <Provider theme={theme} mode="light">
          <Comp id="light" />
        </Provider>
        <Provider theme={theme} mode="dark">
          <Comp id="dark" />
        </Provider>
        <Provider theme={{ ...theme, color: 'green' }}>
          <Comp id="green" />
        </Provider>
      </>,
    )
    expect(seen.light.$rocketstyle.color).toBe('red')
    expect(seen.dark.$rocketstyle.color).toBe('white')
    expect(seen.green.$rocketstyle.color).toBe('green')
  })

  it('collects pseudo state from props, without passing `hover` on', () => {
    const { Leaf, seen } = createLeaf()
    const Comp = create(Leaf)
    render(
      <>
        <Comp id="a" hover disabled />
        <Comp id="b" pseudo={{ focus: true }} hover={false} />
        <Comp id="c" />
      </>,
      { wrapper },
    )
    expect(seen.a.$rocketstate.pseudo).toEqual({ hover: true, disabled: true })
    expect(seen.a.rest.disabled).toBe(true)
    expect('hover' in seen.a.rest).toBe(false)
    expect(seen.b.$rocketstate.pseudo).toEqual({ focus: true, hover: false })
    expect('pseudo' in seen.b.rest).toBe(false)
    expect(seen.c.$rocketstate.pseudo).toEqual({})
  })

  it('stays correct with any number of values', () => {
    const { Leaf, seen } = createLeaf()
    const Comp = create(Leaf).states({ a: { color: 'blue' } })
    const values = Array.from({ length: 1100 }, (_, i) => `v${i}`)
    render(
      <>
        <Comp id="before" state="a" />
        {values.map((value) => (
          <Comp key={value} id={value} state={value} />
        ))}
        <Comp id="after" state="a" />
      </>,
      { wrapper },
    )
    for (const value of values) expect(seen[value].$rocketstyle).toEqual({})
    expect(seen.before.$rocketstyle).toEqual({ color: 'blue' })
    expect(seen.after.$rocketstyle).toEqual({ color: 'blue' })
  })

  it('keeps a bounded number of values', () => {
    const { getEntry } = createThemeResolver({
      multiKeys: {},
      dimensions: {},
    } as any)
    const entry = getEntry(theme, 'light')
    expect(getEntry(theme, 'light')).toBe(entry)
    expect(getEntry(theme, 'dark')).not.toBe(entry)

    const { root } = entry
    let most = 0
    for (let i = 0; i < 2500; i++) {
      step(entry, entry.root, 'state', `v${i}`)
      most = Math.max(most, entry.root.next.get('state')?.size ?? 0)
    }
    expect(most).toBe(1000)
    expect(entry.root).not.toBe(root)
    expect(step(entry, entry.root, 'state', 'v2499')).toBe(
      step(entry, entry.root, 'state', 'v2499'),
    )
  })
})

describe('renders', () => {
  it('a hovered parent does not re-render children that do not consume it', () => {
    const parent = createLeaf()
    const child = createLeaf()
    const Parent = rocketstyle()({
      name: 'Parent',
      component: ({ $rocketstyle, $rocketstate, id, ...props }: any) => (
        <div data-testid="parent" {...props} />
      ),
    }).config({ provider: true }) as any
    const Plain = create(child.Leaf)
    const Consumer = create(parent.Leaf).config({
      consumer: (ctx: any) => ctx(({ pseudo }: any) => ({ pseudo })),
    })
    render(
      <Parent>
        <Plain id="plain" />
        <Consumer id="consumer" />
      </Parent>,
      { wrapper },
    )
    fireEvent.mouseEnter(screen.getByTestId('parent'))
    expect(parent.renders).toEqual(['consumer', 'consumer'])
    expect(parent.seen.consumer.$rocketstate.pseudo.hover).toBe(true)
    expect(child.renders).toEqual(['plain'])
  })

  it('equal props do not render the component again', () => {
    const { Leaf, renders } = createLeaf()
    const Comp = create(Leaf).attrs({ role: 'button' })
    const { rerender } = render(<Comp id="a" style={{ top: 1 }} />, { wrapper })
    rerender(<Comp id="a" style={{ top: 1 }} />)
    expect(renders).toEqual(['a'])
    rerender(<Comp id="a" style={{ top: 2 }} />)
    expect(renders).toEqual(['a', 'a'])
  })

  it('runs `.styles()` where it is chained, not again for later calls', () => {
    const styles = vi.fn((css: any) => css`color: red;`)
    const Base = rocketstyle()({ name: 'Styled', component: Host }).styles(
      styles as any,
    )
    expect(styles).toHaveBeenCalledTimes(1)
    const Comp: any = Base.theme({ a: 1 }).states({ b: { a: 2 } })
    const { container } = render(
      <>
        <Comp />
        <Comp state="b" />
      </>,
      { wrapper },
    )
    expect(styles).toHaveBeenCalledTimes(1)
    expect(container.querySelector('i')?.className).toMatch(/^vl-/)
  })

  it('styles defined later win, also when they are rendered first', () => {
    const Base: any = rocketstyle()({
      name: 'Base',
      component: Host,
    }).styles(((css: any) => css`color: red; left: 1px;`) as any)
    const Later: any = styled(Base, { boost: true })`color: blue; left: 2px;`
    const { container } = render(<Later />, { wrapper })
    const { color, left } = getComputedStyle(container.firstElementChild as any)
    expect([color, left]).toEqual(['rgb(0, 0, 255)', '2px'])
  })

  it('restyles when the component or the styles change', () => {
    const Base: any = rocketstyle()({ name: 'Base', component: Host }).styles(
      ((css: any) => css`color: red;`) as any,
    )
    const Other: any = Base.config({
      component: (p: any) => <b className={p.className} />,
    })
    const More: any = Base.styles(((css: any) => css`top: 3px;`) as any)
    const Plain: any = Base.config({ styled: false })
    const { container } = render(
      <>
        <Other />
        <More />
        <Plain />
      </>,
      { wrapper },
    )
    const [other, more, plain] = [...container.children] as HTMLElement[]
    expect(other?.tagName).toBe('B')
    expect(getComputedStyle(other as any).color).toBe('rgb(255, 0, 0)')
    expect(getComputedStyle(more as any).top).toBe('3px')
    expect(getComputedStyle(more as any).color).toBe('rgb(255, 0, 0)')
    expect(plain?.className).toBe('')
  })

  it('does not share a list that belongs to the consumer', () => {
    const { Leaf, seen } = createLeaf()
    const Comp = create(Leaf, {
      dimensions: { multiple: { propName: 'multiple', multi: true } },
    }).multiple({ a: { x: 1 }, b: { y: 1 } })
    const list = ['a']
    render(<Comp id="one" multiple={list} />, { wrapper })
    list.push('b')
    render(<Comp id="two" multiple={['a']} />, { wrapper })
    expect(seen.two.$rocketstate.multiple).toEqual(['a'])
  })
})
