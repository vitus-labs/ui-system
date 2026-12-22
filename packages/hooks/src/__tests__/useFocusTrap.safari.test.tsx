import { fireEvent, render } from '@testing-library/react'
import { type ReactNode, useRef } from 'react'
import useFocusTrap from '../useFocusTrap'

const Trap = ({ children }: { children: ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null)
  useFocusTrap(ref)
  return <div ref={ref}>{children}</div>
}

const active = () => document.activeElement as HTMLElement
/** Presses Tab; `true` when the trap moved focus instead of the browser. */
const tab = (shiftKey = false) =>
  !fireEvent.keyDown(active(), { key: 'Tab', shiftKey })
const use = (vendor: string) =>
  vi.spyOn(navigator, 'vendor', 'get').mockReturnValue(vendor)

afterEach(() => vi.restoreAllMocks())

// Safari's Tab skips buttons by default, so from the field in a dialog its own
// move leaves the dialog.
describe('useFocusTrap in Safari', () => {
  const dialog = (
    <Trap>
      <input id="a" />
      <button type="button" id="b" />
      <button type="button" id="c" />
    </Trap>
  )

  it('walks every element, both ways', () => {
    use('Apple Computer, Inc.')
    render(dialog)
    const seen = [active().id]
    for (let i = 0; i < 3; i++) if (tab()) seen.push(active().id)
    for (let i = 0; i < 3; i++) if (tab(true)) seen.push(active().id)
    expect(seen.join('')).toBe('abcacba')
  })

  it('leaves the move to other browsers', () => {
    use('Google Inc.')
    render(dialog)
    expect(tab()).toBe(false)
    expect(active().id).toBe('a')
  })

  it('leaves the parts of a date field to the browser', () => {
    use('Apple Computer, Inc.')
    render(
      <Trap>
        <button type="button" />
        <input type="date" id="date" />
        <button type="button" />
      </Trap>,
    )
    expect(tab()).toBe(true)
    expect(active().id).toBe('date')
    expect(tab()).toBe(false)
  })

  it('enters a radio group at the checked radio', () => {
    use('Apple Computer, Inc.')
    render(
      <Trap>
        <input id="a" />
        <input type="radio" name="g" id="r1" />
        <input type="radio" name="g" id="r2" defaultChecked />
        <input type="radio" name="g" id="r3" />
        <button type="button" id="b" />
      </Trap>,
    )
    tab()
    expect(active().id).toBe('r2')
    tab()
    expect(active().id).toBe('b')
  })
})

it('passes over an edge element that does not take focus', () => {
  use('Google Inc.')
  const { container } = render(
    <Trap>
      <button type="button" id="hidden" />
      <button type="button" id="a" />
      <button type="button" id="b" />
    </Trap>,
  )
  // jsdom has no layout: what `display: none` does to focus() in a browser
  ;(container.querySelector('#hidden') as HTMLElement).focus = () => {}
  ;(container.querySelector('#b') as HTMLElement).focus()
  expect(tab()).toBe(true)
  expect(active().id).toBe('a')
})
