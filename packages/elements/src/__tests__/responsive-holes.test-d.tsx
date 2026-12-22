/** `null` in a responsive array keeps the value of the breakpoint before it. */
import { Element } from '../index'

const _gap = <Element gap={[12, null, 24]} />
const _direction = <Element contentDirection={['rows', null, 'inline']} />
const _align = (
  <Element alignX={['center', null, 'left']} alignY={[null, 'top']} />
)
const _block = <Element block={[true, null, false]} />
// @ts-expect-error — not a direction
const _wrong = <Element contentDirection={['rows', null, 'sideways']} />
