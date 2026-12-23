/** One scenario of components.mjs: runs in the browser and reports its times. */
import attrs from '@vitus-labs/attrs'
import * as connector from '@vitus-labs/connector-styler'
import { Col, Container, Row } from '@vitus-labs/coolgrid'
import { init } from '@vitus-labs/core'
import { Element, Overlay, Text } from '@vitus-labs/elements'
import { kinetic } from '@vitus-labs/kinetic'
import { fadeUp } from '@vitus-labs/kinetic-presets'
import rocketstyle, { Provider } from '@vitus-labs/rocketstyle'
import {
  makeItResponsive,
  styles,
  Provider as UnistyleProvider,
} from '@vitus-labs/unistyle'
import { createElement as h } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

init({ ...connector, component: 'div', textComponent: 'span' })

const theme = {
  rootSize: 16,
  breakpoints: { xs: 0, sm: 576, md: 768, lg: 992, xl: 1200 },
  grid: { columns: 12, container: { xs: '100%', lg: 960 } },
}
const themed = (css) =>
  css`${makeItResponsive({ key: '$rocketstyle', css, styles })};`

const Button = rocketstyle()({ name: 'Button', component: Element })
  .attrs({ tag: 'button', direction: 'inline', alignY: 'center' })
  .attrs(({ disabled }) => ({ 'aria-disabled': disabled || undefined }))
  .theme((_, m) => ({
    fontSize: 15,
    borderRadius: 8,
    color: m('#111', '#fff'),
    hover: { opacity: 0.9 },
  }))
  .states({
    primary: { backgroundColor: '#1e88e5', color: '#fff' },
    danger: { backgroundColor: 'red' },
    ghost: { backgroundColor: 'transparent' },
  })
  .sizes({
    sm: { fontSize: 13, paddingX: 12, paddingY: 8 },
    md: { paddingX: { xs: 14, md: 18 }, paddingY: 12 },
    lg: { fontSize: 17, paddingX: 24, paddingY: 16 },
  })
  .styles(themed)
const Card = rocketstyle()({ name: 'Card', component: Element })
  .attrs({ direction: 'rows', block: true })
  .theme({ padding: { xs: 16, md: 24 }, borderRadius: 12, gap: 12 })
  .styles(themed)
const Title = rocketstyle()({ name: 'Title', component: Text })
  .attrs({ tag: 'h3' })
  .theme({ fontSize: { xs: 18, md: 22 }, fontWeight: 600 })
  .styles(themed)
const Copy = rocketstyle()({ name: 'Copy', component: Text })
  .attrs({ tag: 'p' })
  .theme({ fontSize: 14, lineHeight: 1.5 })
  .styles(themed)
const Label = attrs({ name: 'Label', component: Element })
  .attrs({ direction: 'inline' })
  .attrs(({ label }) => ({ title: label }))
const Fade = kinetic('div').preset(fadeUp)
const Trigger = ({ ref, title }) => h('button', { ref, title, type: 'button' }, 'x')

const STATES = ['primary', 'danger', 'ghost']
const SIZES = ['sm', 'md', 'lg']

// `t` changes a prop of every item
const items = {
  Text: (key, t) => h(Text, { key, title: (key + t) % 3 }, 'x'),
  Element: (key, t) =>
    h(Element, { key, direction: 'inline', title: (key + t) % 3 }, 'x'),
  'attrs component': (key, t) => h(Label, { key, label: (key + t) % 3 }, 'x'),
  'rocketstyle button': (key, t) =>
    h(Button, { key, state: STATES[(key + t) % 3], size: SIZES[key % 3] }, 'x'),
  'closed Overlay': (key, t) =>
    h(Overlay, { key, trigger: h(Trigger, { title: (key + t) % 3 }) }, 'x'),
  'Kinetic element': (key, t) =>
    h(Fade, { key, show: true, title: (key + t) % 3 }, 'x'),
}
const card = (key, t) =>
  h(
    Col,
    { key, size: { xs: 12, md: 6, lg: 4 } },
    h(
      Card,
      null,
      h(Title, null, `Title ${key}`),
      h(Copy, null, 'Some text'),
      h(
        Button,
        { state: STATES[(key + t) % 3], size: 'md', beforeContent: 'i' },
        'Buy',
      ),
    ),
  )

const list = (count, item, t) =>
  Array.from({ length: count }, (_, key) => item(key, t))

export const run = (scenario) => {
  const item = items[scenario]
  const tree = (t) =>
    h(
      Provider,
      { theme, mode: 'light', provider: UnistyleProvider },
      item
        ? h('main', null, list(300, item, t))
        : h(Container, null, h(Row, { gap: 16 }, list(100, card, t))),
    )

  const mount = () => {
    const el = document.body.appendChild(document.createElement('div'))
    const root = createRoot(el)
    flushSync(() => root.render(tree(0)))
    return { el, root }
  }
  const remove = ({ el, root }) => {
    root.unmount()
    el.remove()
  }
  // Browser clocks tick every 0.1–1 ms, so only whole batches are timed.
  const time = (count, step) => {
    const start = performance.now()
    for (let i = 0; i < count; i++) step(i)
    return (performance.now() - start) / count
  }

  for (let i = 0; i < 15; i++) remove(mount())
  const mounted = []
  const mountTime = time(30, () => mounted.push(mount()))
  mounted.forEach(remove)

  const page = mount()
  const update = (i) => flushSync(() => page.root.render(tree(i % 3)))
  time(60, update)
  const updateTime = time(100, update)
  return { mount: mountTime, update: updateTime, html: page.el.innerHTML }
}
