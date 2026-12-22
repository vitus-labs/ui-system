import type { Preset, SpringOptions } from './types'

/** Fast start, soft landing. Default for everything that moves. */
const MOTION = 'cubic-bezier(0.25, 1, 0.5, 1)'

/** Overshoots once; used where the browser has no `linear()`. */
const OVERSHOOT = 'cubic-bezier(0.34, 1.56, 0.64, 1)'

/**
 * Enter transition for presets that move. Opacity gets its own plain easing:
 * on a motion curve or a spring the element would be visible almost at once.
 */
export const motion = (
  duration: string,
  easing: string = MOTION,
  fade: string = duration,
): string => `all ${duration} ${easing}, opacity ${fade} ease-out`

/**
 * A real spring as CSS: the curve of a damped spring, sampled into the
 * `linear()` easing function, so the browser runs it without JavaScript.
 * The result fits every factory, and `duration` is how long it takes to settle.
 *
 * @param options.duration Time of one swing in ms, how fast it feels (350)
 * @param options.bounce 0 (no overshoot) to 0.9 (very bouncy) (0.3)
 *
 * @example
 * createScale({ from: 0.5, ...spring() })
 * createSlide({ direction: 'left', ...spring({ bounce: 0.5 }) })
 */
export const spring = ({
  duration = 350,
  bounce = 0.3,
}: SpringOptions = {}): { duration: number; easing: string } => {
  // Just under 1 (critically damped), where the formula would divide by zero
  const damping = Math.min(1 - Math.min(bounce, 0.9), 0.999)
  const speed = (2 * Math.PI) / duration
  const decay = damping * speed
  const root = Math.sqrt(1 - damping * damping)
  const swing = speed * root
  // Settled once at most 0.1% of the way is left
  const settle = Math.ceil(Math.log(1000 / root) / decay)

  // `CSS` is missing on the server and in React Native
  if (
    typeof CSS !== 'undefined' &&
    CSS.supports &&
    !CSS.supports('transition-timing-function', 'linear(0, 1)')
  )
    return { duration: settle, easing: bounce > 0 ? OVERSHOOT : MOTION }

  const steps = Math.min(Math.ceil(settle / 16), 100)
  const points = [0]
  for (let i = 1; i < steps; i++) {
    const t = (settle * i) / steps
    const left =
      Math.exp(-decay * t) *
      (Math.cos(swing * t) + (damping / root) * Math.sin(swing * t))
    points.push(Math.round((1 - left) * 1e4) / 1e4)
  }
  return { duration: settle, easing: `linear(${points.join(', ')}, 1)` }
}

/** Enter transition that moves on a spring and fades in quickly. */
export const springTransition = (options?: SpringOptions): string => {
  const { duration, easing } = spring(options)
  return motion(`${duration}ms`, easing, '200ms')
}

/**
 * Enter on a spring. Leaving stays as it is: a spring on the way out would
 * only delay the exit.
 *
 * @example
 * withSpring(fadeUp)
 * withSpring(scaleIn, { bounce: 0.5 })
 */
export const withSpring = (
  preset: Preset,
  options?: SpringOptions,
): Preset => ({
  ...preset,
  enterTransition: springTransition(options),
})
