import { describe, expect, it } from 'vitest'

import { backHrefOf, backLabelOf, workHrefOf } from './clientWorkRoute'

describe('clientWorkRoute — link mở/đóng trang làm bài', () => {
  it('gắn vị trí xuất phát vào link làm bài', () => {
    expect(workHrefOf({ id: 'a1' }, '/client/exercises?tab=calendar&cview=week')).toBe(
      '/client/assignments/a1/work?from=%2Fclient%2Fexercises%3Ftab%3Dcalendar%26cview%3Dweek',
    )
  })

  it('không có vị trí xuất phát thì link gọn', () => {
    expect(workHrefOf({ id: 'a1' })).toBe('/client/assignments/a1/work')
  })

  it('quay lại đúng vị trí xuất phát', () => {
    expect(backHrefOf({ from: '/client/exercises?tab=calendar&cview=day&date=2026-12-11' })).toBe(
      '/client/exercises?tab=calendar&cview=day&date=2026-12-11',
    )
  })

  it('bỏ qua đích ngoài hệ thống để không thành open-redirect', () => {
    expect(backHrefOf({ from: 'https://evil.example' })).toBe('/client/exercises')
    expect(backHrefOf({ from: '//evil.example/path' })).toBe('/client/exercises')
    expect(backHrefOf({ from: null })).toBe('/client/exercises')
  })

  it('mở từ trong buổi thì quay lại không gian buổi', () => {
    expect(backHrefOf({ courseId: 'c1', sessionNumber: '3' })).toBe(
      '/client/sessions/courses/c1/workspace?sessionNumber=3&tab=assignments',
    )
  })

  it('nhãn nói đúng nơi sẽ tới', () => {
    expect(backLabelOf('/client/exercises?tab=calendar&date=2026-12-11')).toBe(
      'Quay lại lịch bài tập',
    )
    expect(backLabelOf('/client/sessions/courses/c1/workspace?tab=assignments')).toBe(
      'Quay lại buổi trị liệu',
    )
    expect(backLabelOf('/client/exercises')).toBe('Quay lại danh sách bài tập')
  })
})
