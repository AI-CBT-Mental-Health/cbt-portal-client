/**
 * @file useQuizTimer — countdown hook cho QuizPlayer.
 *
 * Mirror react-tailwind-quiz-app/hooks/useTimer.ts:
 * - setInterval decrement mỗi 1000ms
 * - Khi timer <= 0: gọi onExpire, set timer = 0
 * - Cleanup interval khi unmount
 *
 * Phân tách pure logic (`createTimerEngine`) + React wrapper để dễ unit test.
 *
 * @example
 *   useQuizTimer({
 *     initialTime: quiz.timeLimitSec,
 *     onExpire: () => setShowTimeoutModal(true),
 *     active: !submitted,
 *     onTick: setTimer,
 *   })
 */
import { useEffect, useEffectEvent } from 'react'

/**
 * Pure countdown engine — không phụ thuộc React, dùng cho unit test.
 *
 * @param {object} params
 * @param {number} params.initialTime
 * @param {(timeLeft: number) => void} params.onTick
 * @param {() => void} params.onExpire
 * @param {number} [params.tickMs=1000]
 * @returns {() => void} stop function
 */
export function createTimerEngine({ initialTime, onTick, onExpire, tickMs = 1000 }) {
  let remaining = initialTime
  let expired = false
  if (onTick) onTick(remaining)
  const intervalId = setInterval(() => {
    remaining -= 1
    if (onTick) onTick(remaining)
    if (remaining <= 0 && !expired) {
      expired = true
      clearInterval(intervalId)
      if (onExpire) onExpire()
    }
  }, tickMs)
  return () => clearInterval(intervalId)
}

/**
 * @param {object} params
 * @param {number} params.initialTime - seconds ban đầu (vd: quiz.timeLimitSec)
 * @param {() => void} params.onExpire - callback khi timer = 0 (fire 1 lần)
 * @param {boolean} params.active - false để pause countdown
 * @param {(timeLeft: number) => void} [params.onTick] - gọi mỗi giây với timeLeft
 */
export function useQuizTimer({ initialTime, onExpire, active, onTick }) {
  // `useEffectEvent` là API chính thức của React 19 cho "callback luôn mới nhất,
  // nhưng không phải dependency của effect". Bản cũ gán `ref.current` trong
  // render — React cấm (`react-hooks/refs`) vì render có thể bị bỏ dở, khiến ref
  // chứa callback của render chưa bao giờ commit. Sửa bằng `useEffect` cũng bị
  // chặn (`react-hooks/immutability`) vì effect không được sửa giá trị mà các
  // render khác đang đọc.
  const handleTick = useEffectEvent((timeLeft) => onTick?.(timeLeft))
  const handleExpire = useEffectEvent(() => onExpire?.())

  useEffect(() => {
    if (!active || !Number.isFinite(initialTime) || initialTime <= 0) return undefined
    return createTimerEngine({
      initialTime,
      onTick: handleTick,
      onExpire: handleExpire,
    })
  }, [active, initialTime])
}