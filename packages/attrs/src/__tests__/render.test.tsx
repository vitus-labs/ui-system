import { render } from '@testing-library/react'
import { attrs } from '../index'

it('attrs components run the cleanup of a ref callback', () => {
  const Button = attrs({ name: 'Button', component: 'button' as any })
  const cleanup = vi.fn()
  const { unmount } = render(<Button ref={(() => cleanup) as any} />)
  unmount()
  expect(cleanup).toHaveBeenCalledTimes(1)
})

describe.each([
  ['without composed HOCs', undefined],
  [
    'with a composed HOC',
    { pass: (Component: any) => (props: any) => <Component {...props} /> },
  ],
])('%s', (_, hocs) => {
  const setup = () => {
    const rendered = vi.fn()
    const Leaf = ({ label, ...props }: any) => {
      rendered(label)
      return <div {...props} />
    }
    const chain = attrs({ name: 'Leaf', component: Leaf })
    const Comp: any = (hocs ? chain.compose(hocs as any) : chain).attrs(
      (p: any) => ({ label: `<${p.text}>` }),
      { filter: ['text'] },
    )
    return { Comp, rendered }
  }

  it('renders the component again only when a prop has changed', () => {
    const { Comp, rendered } = setup()
    const { rerender } = render(<Comp text="a" style={{ color: 'red' }} />)
    rerender(<Comp text="a" style={{ color: 'red' }} />)
    expect(rendered.mock.calls).toEqual([['<a>']])
    rerender(<Comp text="b" style={{ color: 'red' }} />)
    expect(rendered.mock.calls).toEqual([['<a>'], ['<b>']])
  })

  it('attaches a new ref, and filters props', () => {
    const { Comp } = setup()
    const first = { current: null as any }
    const second = { current: null as any }
    const { container, rerender } = render(<Comp text="a" ref={first} />)
    expect(first.current).toBe(container.firstChild)
    expect(container.firstElementChild?.hasAttribute('text')).toBe(false)
    rerender(<Comp text="a" ref={second} />)
    expect(first.current).toBeNull()
    expect(second.current).toBe(container.firstChild)
  })
})
