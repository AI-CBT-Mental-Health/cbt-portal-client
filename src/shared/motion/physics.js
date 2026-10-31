/**
 * Pure motion physics, after Apple's "Designing Fluid Interfaces" (WWDC 2018).
 * Springs use Apple's designer parameters (damping ratio + response) instead
 * of mass/stiffness/damping. Units: px and px/s, time in seconds.
 */

/**
 * Distance a flick travels before coming to rest, using scroll-view
 * deceleration (exponential decay, not v^2 / 2a).
 * @param {number} velocity - px/s
 * @param {number} [decelerationRate] - 0.998 normal, 0.99 snappier
 */
export function project(velocity, decelerationRate = 0.998) {
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate)
}

/**
 * Progressive resistance past a boundary: the further the overshoot, the less
 * the element follows. Keeps the sign of `overshoot`.
 * @param {number} overshoot - px past the bound
 * @param {number} dimension - size of the element along the axis
 */
export function rubberband(overshoot, dimension, constant = 0.55) {
  if (dimension <= 0) return 0
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot))
}

/** Converts damping ratio + response (seconds) into unit-mass coefficients. */
export function springCoefficients({ damping, response }) {
  const omega = (2 * Math.PI) / response
  return { stiffness: omega * omega, friction: 2 * damping * omega }
}

/**
 * One semi-implicit Euler step. Returns a new state.
 * @param {{ position: number, velocity: number }} state
 */
export function stepSpring(state, target, coefficients, dt) {
  const acceleration =
    -coefficients.stiffness * (state.position - target) - coefficients.friction * state.velocity
  const velocity = state.velocity + acceleration * dt
  return { position: state.position + velocity * dt, velocity }
}

export function isSettled(state, target, positionEpsilon = 0.5, velocityEpsilon = 5) {
  return (
    Math.abs(state.position - target) < positionEpsilon &&
    Math.abs(state.velocity) < velocityEpsilon
  )
}

/** Release velocity window: only the last stretch of the gesture counts. */
export const VELOCITY_WINDOW_MS = 100

/**
 * Velocity (px/s) from pointer samples, using samples inside the last
 * `VELOCITY_WINDOW_MS`.
 * @param {Array<{ t: number, y: number }>} samples - t in ms, oldest first
 */
export function velocityFromSamples(samples) {
  if (samples.length < 2) return 0
  const last = samples[samples.length - 1]
  const first = samples.find((s) => last.t - s.t <= VELOCITY_WINDOW_MS) ?? last
  const elapsed = last.t - first.t
  if (elapsed <= 0) return 0
  return ((last.y - first.y) / elapsed) * 1000
}
