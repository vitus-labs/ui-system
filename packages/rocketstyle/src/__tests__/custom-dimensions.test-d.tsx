/**
 * Props of custom dimensions are typed without `as const` on the
 * configuration. Before, every prop, `children` included, had to be the name
 * of a dimension value.
 */
import { Element } from '@vitus-labs/elements'
import rocketstyle from '~/init'

const ds = rocketstyle({
  dimensions: {
    tones: 'tone',
    densities: { propName: 'density', multi: true },
  },
})

const Tag = ds({ name: 'Tag', component: Element })
  .tones({ good: { color: 'green' }, bad: { color: 'red' } })
  .densities({ tight: { padding: 2 }, flat: { margin: 0 } })

const _ok = (
  <Tag tone="good" density={['tight', 'flat']}>
    text
  </Tag>
)
// @ts-expect-error — not a tone
const _wrong = <Tag tone="goood">text</Tag>

/** `null` in a responsive array keeps the value of the breakpoint before it. */
const _responsive = rocketstyle()({ component: Element, name: 'Box' }).theme({
  fontSize: [14, null, 18],
  padding: { xs: 8, md: 16 },
})
