/**
 * @file useQuizTimer.test.js — pure engine tests for createTimerEngine.
 * Target: timer state machine + onExpire callback + cleanup.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'

import { createTimerEngine } from './useQuizTimer'

describe('createTimerEngine (pure)', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('emits initial value immediately', () => {
    vi.useFakeTimers()
    const onTick = vi.fn()
    createTimerEngine({ initialTime: 5, onTick, onExpire: vi.fn() })
    expect(onTick).toHaveBeenCalledWith(5)
  })

  it('decrements once per tick', () => {
    vi.useFakeTimers()
    const onTick = vi.fn()
    createTimerEngine({ initialTime: 5, onTick, onExpire: vi.fn() })
    onTick.mockClear()
    vi.advanceTimersByTime(3100)
    expect(onTick.mock.calls.map((c) => c[0])).toEqual([4, 3, 2])
  })

  it('calls onExpire when timer reaches 0', () => {
    vi.useFakeTimers()
    const onExpire = vi.fn()
    const onTick = vi.fn()
    createTimerEngine({ initialTime: 3, onTick, onExpire })
    vi.advanceTimersByTime(3500)
    expect(onExpire).toHaveBeenCalledTimes(1)
    const lastTick = onTick.mock.calls[onTick.mock.calls.length - 1][0]
    expect(lastTick).toBe(0)
  })

  it('does not call onExpire more than once', () => {
    vi.useFakeTimers()
    const onExpire = vi.fn()
    createTimerEngine({ initialTime: 2, onTick: vi.fn(), onExpire })
    vi.advanceTimersByTime(5000)
    expect(onExpire).toHaveBeenCalledTimes(1)
  })

  it('clears interval on stop()', () => {
    vi.useFakeTimers()
    const onTick = vi.fn()
    const stop = createTimerEngine({ initialTime: 10, onTick, onExpire: vi.fn() })
    onTick.mockClear()
    stop()
    vi.advanceTimersByTime(3000)
    expect(onTick).not.toHaveBeenCalled()
  })

  it('works with custom tickMs', () => {
    vi.useFakeTimers()
    const onTick = vi.fn()
    createTimerEngine({ initialTime: 4, onTick, onExpire: vi.fn(), tickMs: 500 })
    onTick.mockClear()
    vi.advanceTimersByTime(1600)
    expect(onTick.mock.calls.map((c) => c[0])).toEqual([3, 2, 1])
  })

  it('does not fire extra ticks after expiry', () => {
    vi.useFakeTimers()
    const onExpire = vi.fn()
    const onTick = vi.fn()
    createTimerEngine({ initialTime: 1, onTick, onExpire })
    vi.advanceTimersByTime(5000)
    // Initial tick (1) + decrement tick (0) → no further ticks after expiry
    expect(onTick.mock.calls.map((c) => c[0])).toEqual([1, 0])
    expect(onExpire).toHaveBeenCalledTimes(1)
  })
})