import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'

import {
  isSettled,
  project,
  rubberband,
  springCoefficients,
  stepSpring,
  velocityFromSamples,
} from './physics'

/** Apple ships these for sheets; the settle uses no bounce. */
const SETTLE = { damping: 1, response: 0.4 }
const DISMISS = { damping: 1, response: 0.3 }
/** A flick carried momentum, so a little overshoot on the way back is earned. */
const FLICK_RETURN = { damping: 0.8, response: 0.3 }
const DRAG_THRESHOLD_PX = 10
const MAX_SUBSTEP_S = 1 / 240
const MAX_SAMPLES = 6

function prefersReducedMotion() {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
}

/**
 * Drives a bottom sheet with spring physics: it rises in on mount, tracks the
 * pointer 1:1 from the handle, rubber-bands above its resting place, and on
 * release projects the flick to decide between dismissing and settling,
 * handing the release velocity to the spring. Any running animation can be
 * grabbed mid-flight because each new motion starts from the live position.
 *
 * With reduced motion the sheet moves instantly and only the scrim fades.
 *
 * @param {{ onClose: () => void }} options
 */
export function useSheetGesture({ onClose }) {
  const sheetRef = useRef(null)
  const scrimRef = useRef(null)
  const motion = useRef({ position: 0, velocity: 0 })
  const frame = useRef(0)
  const drag = useRef(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  const sheetHeight = () => sheetRef.current?.offsetHeight || window.innerHeight

  const render = useCallback((y) => {
    const sheet = sheetRef.current
    if (!sheet) return
    sheet.style.transform = `translate3d(0, ${y}px, 0)`
    if (scrimRef.current) {
      const progress = 1 - Math.max(0, y) / sheetHeight()
      scrimRef.current.style.opacity = String(Math.min(1, Math.max(0, progress)))
    }
  }, [])

  const animateTo = useCallback(
    (target, params, onDone) => {
      cancelAnimationFrame(frame.current)
      if (prefersReducedMotion()) {
        motion.current = { position: target, velocity: 0 }
        render(target)
        onDone?.()
        return
      }
      const coefficients = springCoefficients(params)
      let last = performance.now()
      const tick = (now) => {
        const dt = Math.min((now - last) / 1000, 1 / 30)
        last = now
        const steps = Math.max(1, Math.ceil(dt / MAX_SUBSTEP_S))
        let state = motion.current
        for (let i = 0; i < steps; i++) state = stepSpring(state, target, coefficients, dt / steps)
        if (isSettled(state, target)) {
          motion.current = { position: target, velocity: 0 }
          render(target)
          onDone?.()
          return
        }
        motion.current = state
        render(state.position)
        frame.current = requestAnimationFrame(tick)
      }
      frame.current = requestAnimationFrame(tick)
    },
    [render],
  )

  // Enter from below, along the same path the sheet dismisses to.
  useLayoutEffect(() => {
    if (prefersReducedMotion()) {
      render(0)
      return undefined
    }
    motion.current = { position: sheetHeight(), velocity: 0 }
    render(motion.current.position)
    animateTo(0, SETTLE)
    return () => cancelAnimationFrame(frame.current)
  }, [animateTo, render])

  const requestClose = useCallback(() => {
    animateTo(sheetHeight(), DISMISS, () => onCloseRef.current?.())
  }, [animateTo])

  const onPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return
    // Grabbing stops any motion in flight; the sheet stays where it is.
    cancelAnimationFrame(frame.current)
    motion.current = { position: motion.current.position, velocity: 0 }
    drag.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      origin: motion.current.position,
      active: false,
      samples: [{ t: e.timeStamp, y: e.clientY }],
    }
  }

  const onPointerMove = (e) => {
    const d = drag.current
    if (!d) return
    if (!d.active) {
      if (Math.abs(e.clientY - d.startY) < DRAG_THRESHOLD_PX) return
      // Past the threshold: start tracking from here so the sheet does not jump.
      d.active = true
      d.startY = e.clientY
      // Capture only once dragging, so taps on buttons inside the handle still click.
      e.currentTarget.setPointerCapture?.(d.pointerId)
    }
    const raw = d.origin + (e.clientY - d.startY)
    const y = raw < 0 ? rubberband(raw, sheetHeight()) : raw
    motion.current = { position: y, velocity: 0 }
    d.samples = [...d.samples, { t: e.timeStamp, y: e.clientY }].slice(-MAX_SAMPLES)
    render(y)
  }

  const onPointerEnd = (e) => {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (!d.active) {
      // A tap that never became a drag: return to rest if it interrupted a motion.
      if (motion.current.position !== 0) animateTo(0, SETTLE)
      return
    }
    // The release itself is a sample: holding still before letting go means
    // no momentum, even if the last move was fast.
    const velocity = velocityFromSamples([...d.samples, { t: e.timeStamp, y: e.clientY }])
    const height = sheetHeight()
    const landing = motion.current.position + project(velocity)
    motion.current = { position: motion.current.position, velocity }
    if (landing > height / 2) {
      animateTo(height, DISMISS, () => onCloseRef.current?.())
    } else {
      animateTo(0, Math.abs(velocity) > 300 ? FLICK_RETURN : SETTLE)
    }
  }

  return {
    sheetRef,
    scrimRef,
    requestClose,
    handleProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
      style: { touchAction: 'none' },
    },
  }
}
