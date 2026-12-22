import { act, fireEvent, render, screen } from '@testing-library/react'
import { breakpoints, Provider } from '@vitus-labs/unistyle'
import { createRef, type ReactNode } from 'react'
import Element from '../Element'
import OverlayComponent from '../Overlay/component'
import Text from '../Text'

const wrapper = ({ children }: { children: ReactNode }) => (
  <Provider theme={breakpoints}>{children}</Provider>
)

describe('React 19 ref cleanup', () => {
  it.each([
    ['Element', Element],
    ['Text', Text],
  ] as const)('%s runs the cleanup a ref callback returns', (_, Tag) => {
    const cleanup = vi.fn()
    const ref = vi.fn(() => cleanup)
    const { unmount } = render(<Tag ref={ref as any}>x</Tag>, { wrapper })
    expect(ref).toHaveBeenCalledTimes(1)
    unmount()
    expect(cleanup).toHaveBeenCalledTimes(1)
    expect(ref).not.toHaveBeenCalledWith(null)
  })
})

describe('Overlay keeps what the consumer set on its elements', () => {
  const open = async () => {
    await act(async () => {
      fireEvent.click(screen.getByText('trigger'))
    })
  }

  it('role, id and aria-haspopup', async () => {
    render(
      <OverlayComponent
        type="dropdown"
        trigger={
          <button type="button" aria-haspopup="listbox">
            trigger
          </button>
        }
      >
        <div id="fruits" role="listbox">
          content
        </div>
      </OverlayComponent>,
      { wrapper },
    )
    await open()
    const content = screen.getByText('content')
    expect(content).toHaveAttribute('role', 'listbox')
    expect(content).toHaveAttribute('id', 'fruits')
    const trigger = screen.getByText('trigger')
    expect(trigger).toHaveAttribute('aria-controls', 'fruits')
    expect(trigger).toHaveAttribute('aria-haspopup', 'listbox')
  })

  it('role of a modal', async () => {
    render(
      <OverlayComponent
        type="modal"
        trigger={<button type="button">trigger</button>}
      >
        <div role="alertdialog">content</div>
      </OverlayComponent>,
      { wrapper },
    )
    await open()
    expect(screen.getByText('content')).toHaveAttribute('role', 'alertdialog')
    expect(screen.getByText('content')).toHaveAttribute('aria-modal', 'true')
  })

  it('aria-describedby of a tooltip trigger', async () => {
    render(
      <OverlayComponent
        type="tooltip"
        trigger={
          <button type="button" aria-describedby="hint">
            trigger
          </button>
        }
      >
        <div id="tip">content</div>
      </OverlayComponent>,
      { wrapper },
    )
    const trigger = screen.getByText('trigger')
    expect(trigger).toHaveAttribute('aria-describedby', 'hint')
    await open()
    expect(trigger).toHaveAttribute('aria-describedby', 'hint tip')
  })

  it('refs', async () => {
    const triggerRef = createRef<HTMLButtonElement>()
    const cleanup = vi.fn()
    const contentRef = vi.fn((_: HTMLElement | null) => cleanup)
    render(
      <OverlayComponent
        trigger={
          <button type="button" ref={triggerRef}>
            trigger
          </button>
        }
      >
        <div ref={contentRef}>content</div>
      </OverlayComponent>,
      { wrapper },
    )
    expect(triggerRef.current).toBe(screen.getByText('trigger'))
    await open()
    expect(contentRef).toHaveBeenCalledTimes(1)
    expect(contentRef).toHaveBeenCalledWith(screen.getByText('content'))
    await open()
    expect(screen.queryByText('content')).not.toBeInTheDocument()
    expect(cleanup).toHaveBeenCalledTimes(1)
  })
})
