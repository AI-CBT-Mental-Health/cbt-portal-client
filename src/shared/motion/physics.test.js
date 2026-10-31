import { describe, expect, it } from 'vitest'

import {
  isSettled,
  project,
  rubberband,
  springCoefficients,
  stepSpring,
  velocityFromSamples,
} from './physics'

function simulate(params, { from, to, velocity = 0, seconds = 2 }) {
  const coefficients = springCoefficients(params)
  const dt = 1 / 240
  let state = { position: from, velocity }
  let peak = from
  for (let i = 0; i < seconds / dt; i++) {
    state = stepSpring(state, to, coefficients, dt)
    peak = Math.max(peak, state.position)
  }
  return { state, peak }
}

describe('project', () => {
  it('matches Apple projection for a 1000px/s flick', () => {
    expect(project(1000)).toBeCloseTo(499, 0)
  })

  it('keeps the sign of the velocity', () => {
    expect(project(-1500)).toBeLessThan(0)
    expect(project(0)).toBe(0)
  })

  it('projects less with a snappier deceleration rate', () => {
    expect(Math.abs(project(1000, 0.99))).toBeLessThan(Math.abs(project(1000)))
  })
})

describe('rubberband', () => {
  it('follows less than 1:1 and approaches but never exceeds the dimension', () => {
    const r = rubberband(200, 400)
    expect(r).toBeGreaterThan(0)
    expect(r).toBeLessThan(200)
    expect(rubberband(100000, 400)).toBeLessThan(400)
  })

  it('resists progressively more the further it is pulled', () => {
    const near = rubberband(50, 400) / 50
    const far = rubberband(300, 400) / 300
    expect(far).toBeLessThan(near)
  })

  it('preserves sign and handles a zero dimension', () => {
    expect(rubberband(-80, 400)).toBeLessThan(0)
    expect(rubberband(80, 0)).toBe(0)
  })
})

describe('spring', () => {
  it('a critically damped spring settles without overshoot', () => {
    const { state, peak } = simulate({ damping: 1, response: 0.4 }, { from: 0, to: 100 })
    expect(isSettled(state, 100)).toBe(true)
    expect(peak).toBeLessThanOrEqual(100.01)
  })

  it('an under-damped spring overshoots, then settles', () => {
    const { state, peak } = simulate({ damping: 0.6, response: 0.3 }, { from: 0, to: 100 })
    expect(peak).toBeGreaterThan(101)
    expect(isSettled(state, 100)).toBe(true)
  })

  it('carries initial velocity forward (velocity handoff)', () => {
    const coefficients = springCoefficients({ damping: 1, response: 0.4 })
    const still = stepSpring({ position: 0, velocity: 0 }, 0, coefficients, 1 / 60)
    const moving = stepSpring({ position: 0, velocity: 2000 }, 0, coefficients, 1 / 60)
    expect(still.position).toBe(0)
    expect(moving.position).toBeGreaterThan(0)
  })

  it('returns a new state object', () => {
    const state = { position: 0, velocity: 0 }
    const next = stepSpring(state, 10, springCoefficients({ damping: 1, response: 0.4 }), 1 / 60)
    expect(next).not.toBe(state)
    expect(state).toEqual({ position: 0, velocity: 0 })
  })
})

describe('velocityFromSamples', () => {
  it('measures px/s across the recent window', () => {
    const samples = [
      { t: 0, y: 0 },
      { t: 50, y: 50 },
      { t: 100, y: 100 },
    ]
    expect(velocityFromSamples(samples)).toBeCloseTo(1000)
  })

  it('ignores samples older than the window', () => {
    const samples = [
      { t: 0, y: 0 },
      { t: 500, y: 0 },
      { t: 550, y: -50 },
    ]
    expect(velocityFromSamples(samples)).toBeCloseTo(-1000)
  })

  it('reads zero after the pointer rests before release', () => {
    const samples = [
      { t: 0, y: 0 },
      { t: 50, y: 200 },
      { t: 300, y: 200 },
    ]
    expect(velocityFromSamples(samples)).toBe(0)
  })

  it('returns 0 without enough data', () => {
    expect(velocityFromSamples([])).toBe(0)
    expect(velocityFromSamples([{ t: 0, y: 5 }])).toBe(0)
    expect(
      velocityFromSamples([
        { t: 10, y: 0 },
        { t: 10, y: 9 },
      ]),
    ).toBe(0)
  })
})
