import { describe, expect, it } from 'vitest'

import { notificationLabels, notificationTitle } from './notificationLabels'

describe('notification labels', () => {
  it('có nhãn tiếng Việt cho sự kiện cập nhật / hủy bài tập', () => {
    expect(notificationLabels.exercise_updated).toBe('Bài tập của bạn vừa được cập nhật')
    expect(notificationLabels.exercise_cancelled).toBe('Bài tập của bạn đã bị hủy')
  })

  it('trả về nhãn theo event type', () => {
    expect(notificationTitle('exercise_updated')).toBe('Bài tập của bạn vừa được cập nhật')
    expect(notificationTitle('exercise_cancelled')).toBe('Bài tập của bạn đã bị hủy')
  })

  it('lùi về nhãn chung khi event lạ', () => {
    expect(notificationTitle('unknown_event')).toBe('Cập nhật từ MIND')
  })
})
