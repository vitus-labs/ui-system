/**
 * Dynamic templates skip the CSS work when their interpolations return what
 * they returned before. That must never hide a change.
 */
import { render } from '@testing-library/react'
import { css } from '../css'
import { styled } from '../styled'
import { ThemeProvider } from '../ThemeProvider'

const color = (el: Element | null) => getComputedStyle(el as Element).color

describe('reused interpolation results', () => {
  it('a function inside a shared result still sees the props', () => {
    const shared = css`color: ${(p: any) => p.$color};`
    const list = [shared]
    const nested = css`${css`color: ${(p: any) => p.$color};`}`
    for (const value of [shared, list, nested, [[list]]]) {
      const Box: any = styled('div')`
        ${() => value as any};
      `
      const { container, rerender } = render(<Box $color="rgb(1, 1, 1)" />)
      expect(color(container.firstElementChild)).toBe('rgb(1, 1, 1)')
      rerender(<Box $color="rgb(2, 2, 2)" />)
      expect(color(container.firstElementChild)).toBe('rgb(2, 2, 2)')
      rerender(<Box $color="rgb(1, 1, 1)" />)
      expect(color(container.firstElementChild)).toBe('rgb(1, 1, 1)')
    }
  })

  it('a function returned by an interpolation still sees the props', () => {
    const inner = (p: any) => p.$color
    const Box: any = styled('div')`color: ${() => inner};`
    const { container, rerender } = render(<Box $color="rgb(1, 1, 1)" />)
    rerender(<Box $color="rgb(3, 3, 3)" />)
    expect(color(container.firstElementChild)).toBe('rgb(3, 3, 3)')
  })

  it('an object is asked for its text on every render', () => {
    let text = 'rgb(1, 1, 1)'
    const value = { toString: () => text }
    const Box: any = styled('div')`color: ${() => value as any};`
    const { container, rerender } = render(<Box />)
    expect(color(container.firstElementChild)).toBe('rgb(1, 1, 1)')
    text = 'rgb(4, 4, 4)'
    rerender(<Box title="again" />)
    expect(color(container.firstElementChild)).toBe('rgb(4, 4, 4)')
  })

  it('follows the theme, also back to an earlier one', () => {
    const Box = styled('div')`color: ${(p: any) => p.theme.color};`
    const ui = (value: string) => (
      <ThemeProvider theme={{ color: value }}>
        <Box />
      </ThemeProvider>
    )
    const { container, rerender } = render(ui('rgb(1, 1, 1)'))
    for (const value of ['rgb(2, 2, 2)', 'rgb(1, 1, 1)', 'rgb(5, 5, 5)']) {
      rerender(ui(value))
      expect(color(container.firstElementChild)).toBe(value)
    }
  })

  it('gives instances with equal results the same class, more kinds than it remembers', () => {
    const Box: any = styled('div')`color: rgb(${(p: any) => p.$n}, 0, 0);`
    const numbers = [...Array.from({ length: 20 }, (_, i) => i), 0, 19]
    const { container } = render(
      numbers.map((n, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: fixed list
        <Box key={i} $n={n} />
      )),
    )
    const boxes = [...container.children]
    boxes.forEach((box, i) => {
      expect(color(box)).toBe(`rgb(${numbers[i]}, 0, 0)`)
    })
    expect(boxes[20]?.className).toBe(boxes[0]?.className)
    expect(boxes[21]?.className).toBe(boxes[19]?.className)
  })
})
