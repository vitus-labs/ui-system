<!-- LOGO:BEGIN -->
<div align="center">
  <a href="https://github.com/vitus-labs/ui-system">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/vitus-labs/ui-system/main/.github/assets/vitus-labs-mark-dark.svg">
      <img alt="vitus·labs" src="https://raw.githubusercontent.com/vitus-labs/ui-system/main/.github/assets/vitus-labs-mark-light.svg" height="64">
    </picture>
  </a>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/vitus-labs/ui-system/main/packages/kinetic-presets/assets/logo-dark.svg">
    <img alt="@vitus-labs/kinetic-presets" src="https://raw.githubusercontent.com/vitus-labs/ui-system/main/packages/kinetic-presets/assets/logo-light.svg" height="64">
  </picture>
</div>
<!-- LOGO:END -->

# @vitus-labs/kinetic-presets

122 animation presets, 5 configurable factories, real springs, and 6 composition utilities for `@vitus-labs/kinetic`.

[![npm](https://img.shields.io/npm/v/@vitus-labs/kinetic-presets)](https://www.npmjs.com/package/@vitus-labs/kinetic-presets)
[![gzip size](https://img.shields.io/badge/gzip-4.4KB-brightgreen)](https://bundlephobia.com/package/@vitus-labs/kinetic-presets)
[![license](https://img.shields.io/npm/l/@vitus-labs/kinetic-presets)](./LICENSE)

All exports are tree-shakeable: importing one preset adds about 0.3 KB. The `presets` object holds all of them, so use it only when you pick presets by name at runtime.

## Install

```bash
npm install @vitus-labs/kinetic-presets @vitus-labs/kinetic
```

## Quick Start

```tsx
import { kinetic } from '@vitus-labs/kinetic'
import { fade, fadeUp, slideUp, bounceIn, createFade, compose, withDuration } from '@vitus-labs/kinetic-presets'

// Use a preset directly
const FadeUp = kinetic('div').preset(fadeUp)

// Use a factory for custom config
const SlowFade = kinetic('div').preset(createFade({ duration: 800, direction: 'up', distance: 24 }))

// Compose presets together
const FadeSlide = kinetic('div').preset(compose(fade, slideUp))

// Override timing
const QuickBounce = kinetic('div').preset(withDuration(bounceIn, 400))
```

## Presets (122 total)

All presets are available as named exports and via the `presets` map object.

```tsx
// Named import
import { fadeUp, scaleIn, bounceIn } from '@vitus-labs/kinetic-presets'

// Map access (useful for dynamic selection)
import { presets } from '@vitus-labs/kinetic-presets'
presets.fadeUp   // same as named fadeUp
```

### Fades (14)

`fade`, `fadeUp`, `fadeDown`, `fadeLeft`, `fadeRight`, `fadeUpBig`, `fadeDownBig`, `fadeLeftBig`, `fadeRightBig`, `fadeScale`, `fadeUpLeft`, `fadeUpRight`, `fadeDownLeft`, `fadeDownRight`

### Slides (8)

`slideUp`, `slideDown`, `slideLeft`, `slideRight`, `slideUpBig`, `slideDownBig`, `slideLeftBig`, `slideRightBig`

Other names for the directional fades (`slideUp` is `fadeUp`).

### Scales (8)

`scaleIn`, `scaleOut`, `scaleUp`, `scaleDown`, `scaleInUp`, `scaleInDown`, `scaleInLeft`, `scaleInRight`

### Zooms (10)

`zoomIn`, `zoomOut`, `zoomInUp`, `zoomInDown`, `zoomInLeft`, `zoomInRight`, `zoomOutUp`, `zoomOutDown`, `zoomOutLeft`, `zoomOutRight`

### Flips (6)

`flipX`, `flipY`, `flipXReverse`, `flipYReverse`, `flipDiagonal`, `flipDiagonalReverse`

### Rotations (8)

`rotateIn`, `rotateInReverse`, `rotateInUp`, `rotateInDown`, `spinIn`, `spinInReverse`, `scaleRotateIn`, `newspaperIn`

### Bounce, Spring & Pop (10)

`bounceIn`, `bounceInUp`, `bounceInDown`, `bounceInLeft`, `bounceInRight`, `springIn`, `popIn`, `rubberIn`, `squishX`, `squishY`

### Blur (6)

`blurIn`, `blurInUp`, `blurInDown`, `blurInLeft`, `blurInRight`, `blurScale`

### Puff (2)

`puffIn`, `puffOut`

### Clip Path (8)

`clipTop`, `clipBottom`, `clipLeft`, `clipRight`, `clipCircle`, `clipCenter`, `clipDiamond`, `clipCorner`

### Perspective (4)

`perspectiveUp`, `perspectiveDown`, `perspectiveLeft`, `perspectiveRight`

### Tilt (4)

`tiltInUp`, `tiltInDown`, `tiltInLeft`, `tiltInRight`

### Swing (4)

`swingInTop`, `swingInBottom`, `swingInLeft`, `swingInRight`

### Slit (2)

`slitHorizontal`, `slitVertical`

### Swirl (2)

`swirlIn`, `swirlInReverse`

### Back (4)

`backInUp`, `backInDown`, `backInLeft`, `backInRight`

### Light Speed (2)

`lightSpeedInLeft`, `lightSpeedInRight`

### Roll (2)

`rollInLeft`, `rollInRight`

### Fly (4)

`flyInUp`, `flyInDown`, `flyInLeft`, `flyInRight`

### Float (4)

`floatUp`, `floatDown`, `floatLeft`, `floatRight`

### Push (2)

`pushInLeft`, `pushInRight`

### Expand (2)

`expandX`, `expandY`

### Skew (4)

`skewIn`, `skewInReverse`, `skewInY`, `skewInYReverse`

### Drop & Rise (2)

`drop`, `rise`

## Factories

Configurable factories for creating custom presets:

```tsx
import { createFade, createSlide, createScale, createRotate, createBlur } from '@vitus-labs/kinetic-presets'
```

### createFade(options?)

```tsx
createFade()                                    // Pure opacity fade
createFade({ direction: 'up', distance: 24 })   // Fade with movement
createFade({ duration: 500, easing: 'ease-in-out' })
```

Options: `direction?` (`'up' | 'down' | 'left' | 'right'`), `distance?` (px, default 16), `duration?` (ms, default 300), `leaveDuration?` (ms, default 200), `easing?` (default: a soft landing, `cubic-bezier(0.25, 1, 0.5, 1)`, with `ease-out` for opacity), `leaveEasing?` (default `'ease-in'`).

### createSlide(options?)

```tsx
createSlide({ direction: 'left', distance: 32 })
```

Options: `direction?` (default `'up'`), `distance?` (default 16), `duration?`, `leaveDuration?`, `easing?`, `leaveEasing?`.

### createScale(options?)

```tsx
createScale({ from: 0.5, duration: 400 })
createScale({ from: 0.8, ...spring() })  // on a spring
```

Options: `from?` (default 0.9), `duration?`, `leaveDuration?`, `easing?`, `leaveEasing?`.

### createRotate(options?)

```tsx
createRotate({ degrees: 30, duration: 400 })
createRotate({ degrees: -90 })  // counter-clockwise
```

Options: `degrees?` (default 15), `duration?`, `leaveDuration?`, `easing?`, `leaveEasing?`.

### createBlur(options?)

```tsx
createBlur({ amount: 12, duration: 400 })
createBlur({ amount: 8, scale: 0.95 })  // blur with scale
```

Options: `amount?` (px, default 8), `scale?` (optional scale factor), `duration?`, `leaveDuration?`, `easing?`, `leaveEasing?`.

## Springs

`spring()` turns a real damped spring into a CSS `linear()` easing. The browser runs it like any other transition, without JavaScript per frame.

```tsx
import { createScale, fadeUp, spring, withSpring } from '@vitus-labs/kinetic-presets'

kinetic('div').preset(withSpring(fadeUp))                          // any preset
kinetic('div').preset(createScale({ from: 0.5, ...spring() }))     // any factory

const { duration, easing } = spring({ bounce: 0.2 })
kinetic('ul').preset(fadeUp).group({ move: `${duration}ms ${easing}` })  // sliding lists
```

Options: `bounce?` from 0 (no overshoot) to 0.9 (very bouncy), default 0.3. `duration?` is the time of one swing in ms, so how fast it feels, default 350. The returned `duration` is longer: it lasts until the spring has settled.

Browsers without `linear()` (before Chrome 113, Safari 17.2 and Firefox 112) get a `cubic-bezier()` with one overshoot.

## Composition Utilities

### compose(...presets)

Merge multiple presets. Styles are merged, the last preset's transitions win.

```tsx
import { compose, presets } from '@vitus-labs/kinetic-presets'

const fadeSlideUp = compose(presets.fade, presets.slideUp)
```

### withDuration(preset, enterMs, leaveMs?)

Override timing.

```tsx
const slow = withDuration(presets.fade, 800, 500)
```

### withEasing(preset, easing)

Override easing function.

```tsx
const smooth = withEasing(presets.scaleIn, 'cubic-bezier(0.4, 0, 0.2, 1)')
```

### withSpring(preset, options?)

Enter on a spring, with the options of [`spring()`](#springs). Leaving stays as it is.

```tsx
const springy = withSpring(presets.scaleIn, { bounce: 0.5 })
```

### withDelay(preset, enterDelayMs, leaveDelayMs?)

Add delay to transitions.

```tsx
const delayed = withDelay(presets.fadeUp, 200, 0)
```

### reverse(preset)

Reverse the motion direction while keeping the visible end state: the element enters from where the original leaves to, and leaves towards where the original enters from. Transitions and enter/leave classes are swapped.

```tsx
const enterUpLeaveDown = {
  enterStyle: { transform: 'translateY(16px)' },
  enterToStyle: { transform: 'none' },
  leaveStyle: { transform: 'none' },
  leaveToStyle: { transform: 'translateY(-16px)' },
}
reverse(enterUpLeaveDown)
// Enters from above (-16px), leaves downward (+16px).
```

The built-in presets are symmetric (they leave back to the state they entered from), so for them `reverse()` only swaps the enter/leave transitions and classes.

> Changed in 2.8: `reverse()` used to swap the enter and leave style objects wholesale, which left the element in its hidden state after entering.

## Custom Presets

A preset is just an object matching the `Preset` type. Create your own:

```tsx
import type { Preset } from '@vitus-labs/kinetic-presets'

const myPreset: Preset = {
  enterStyle: { opacity: 0, transform: 'translateY(20px) scale(0.95)' },
  enterToStyle: { opacity: 1, transform: 'translateY(0) scale(1)' },
  enterTransition: 'all 400ms cubic-bezier(0.34, 1.56, 0.64, 1)',
  leaveStyle: { opacity: 1, transform: 'translateY(0) scale(1)' },
  leaveToStyle: { opacity: 0, transform: 'translateY(-10px) scale(0.98)' },
  leaveTransition: 'all 250ms ease-in',
}
```

Presets also support class-based properties for Tailwind/CSS modules:

```tsx
const twPreset: Preset = {
  enter: 'transition-all duration-300 ease-out',
  enterFrom: 'opacity-0 translate-y-4',
  enterTo: 'opacity-100 translate-y-0',
  leave: 'transition-all duration-200 ease-in',
  leaveFrom: 'opacity-100 translate-y-0',
  leaveTo: 'opacity-0 -translate-y-2',
}
```

## Requirements

- React >= 19
- TypeScript >= 5 (recommended)

## License

MIT
