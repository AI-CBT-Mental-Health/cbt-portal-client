import { describe, expect, it } from 'vitest'

import { roadmapState } from './roadmap'

const sessions = Array.from({ length: 8 }, (_, i) => ({ number: i + 1, title: `Buổi ${i + 1}` }))

describe('roadmapState', () => {
  it('chưa học gì thì buổi hiện tại là buổi đầu', () => {
    expect(roadmapState(sessions, 0)).toMatchObject({
      total: 8,
      percent: 0,
      completedCount: 0,
      isComplete: false,
      current: sessions[0],
    })
  })

  it('suy số buổi đã xong từ phần trăm, làm tròn gần nhất', () => {
    expect(roadmapState(sessions, 25)).toMatchObject({ completedCount: 2, current: sessions[2] })
    expect(roadmapState(sessions, 50)).toMatchObject({ completedCount: 4, current: sessions[4] })
  })

  it('đủ 100% thì hoàn thành và không còn buổi hiện tại', () => {
    expect(roadmapState(sessions, 100)).toMatchObject({
      completedCount: 8,
      isComplete: true,
      current: null,
    })
  })

  it('kẹp phần trăm ngoài khoảng 0-100', () => {
    expect(roadmapState(sessions, 250).percent).toBe(100)
    expect(roadmapState(sessions, -10).percent).toBe(0)
  })

  it('progress thiếu hoặc không phải số thì coi như 0', () => {
    expect(roadmapState(sessions, undefined).percent).toBe(0)
    expect(roadmapState(sessions, 'abc').percent).toBe(0)
    expect(roadmapState(sessions, null).percent).toBe(0)
  })

  it('không có buổi nào thì không bao giờ "hoàn thành"', () => {
    expect(roadmapState([], 100)).toEqual({
      total: 0,
      percent: 100,
      completedCount: 0,
      current: null,
      isComplete: false,
    })
    expect(roadmapState(undefined, 50).total).toBe(0)
  })

  it('không phụ thuộc số thứ tự bắt đầu từ 1', () => {
    const zeroBased = [{ number: 0 }, { number: 1 }, { number: 2 }, { number: 3 }]
    expect(roadmapState(zeroBased, 50).current).toBe(zeroBased[2])
  })
})
