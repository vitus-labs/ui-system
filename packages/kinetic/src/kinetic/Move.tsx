import { Component, type ReactNode, type RefObject } from 'react'
import { devWarn, MOVE_ID } from '../utils'

type MoveProps = {
  /** The element whose children are animated. */
  box: RefObject<HTMLElement | null>
  /** Changes when a child is added, removed or reordered. */
  order: string
  /** `<duration> <easing>`, or `false` to let children jump. */
  move: string | false
  children: ReactNode
}

type Rects = Map<Element, DOMRect>

const measure = (box: HTMLElement | null): Rects =>
  new Map(
    Array.from(box?.children ?? [], (e) => [e, e.getBoundingClientRect()]),
  )

const TIMING = /^\s*([\d.]+)(m?s)\s*(.*)$/

const onScreen = (r: DOMRect) => r.bottom > 0 && r.top < window.innerHeight

type Step = { el: Element; x: number; y: number; add: boolean }

// Reads only, so that starting the animations can't force a layout in between
const plan = (before: Rects, after: Rects): Step[] => {
  const steps: Step[] = []
  for (const [el, to] of after) {
    const from = before.get(el)
    // New, or not laid out before (`display: none`)
    if (!from || !(from.width || from.height)) continue
    const x = from.left - to.left
    const y = from.top - to.top
    if (!(x || y) || !(onScreen(from) || onScreen(to))) continue
    steps.push({ el, x, y, add: getComputedStyle(el).translate !== 'none' })
  }
  return steps
}

const start = ({ el, x, y, add }: Step, move: string) => {
  const [, time, unit, easing] = TIMING.exec(move) ?? []
  el.animate?.(
    { translate: [`${x}px ${y}px`, '0px 0px'] },
    {
      id: MOVE_ID,
      duration: Number(time) * (unit === 's' ? 1000 : 1),
      easing: easing || 'ease',
      // Adding continues an unfinished slide smoothly and keeps the element's
      // own `translate`, but browsers run it on the main thread. So only when
      // there is something to add to.
      composite: add ? 'add' : 'replace',
    },
  )
}

/**
 * Slides children to their new place when a sibling enters, leaves or the
 * order changes, instead of letting them jump there. It animates `translate`,
 * which leaves the element's own `transform` alone.
 *
 * A class, because only `getSnapshotBeforeUpdate` can read the old positions
 * right before React changes the DOM. Positions remembered from an earlier
 * commit would be wrong after a scroll or resize.
 */
class Move extends Component<MoveProps> {
  override getSnapshotBeforeUpdate(prev: MoveProps): Rects | null {
    const { box, move, order } = this.props
    return move && prev.order !== order ? measure(box.current) : null
  }

  override componentDidUpdate(_p: MoveProps, _s: object, before: Rects | null) {
    if (!before?.size) return
    const { box, move } = this.props
    try {
      for (const step of plan(before, measure(box.current)))
        start(step, move as string)
    } catch {
      devWarn(`Invalid \`move\` "${move}", expected e.g. "300ms ease".`)
    }
  }

  override render() {
    return this.props.children
  }
}

export default Move
