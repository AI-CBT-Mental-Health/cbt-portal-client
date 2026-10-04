/**
 * @file idBridge.test.js — unit test cho các quy tắc bridge id.
 *
 * Trọng tâm: chứng minh 3 hệ id khác nhau trong mock data vẫn được coi là
 * cùng một thực thể. Nếu hỏng, tab "Lịch khả dụng" sẽ lọc ra 0 buổi và
 * `useMyAssignments` sẽ không thấy bài nào của bệnh nhân.
 */

import { describe, expect, it } from 'vitest'

import {
  clientOrdinal,
  counselorOrdinal,
  curriculumIdForCourseId,
  findCurriculumForSession,
  isSameClient,
  isSameCounselor,
} from '@/core/idBridge'

describe('counselorOrdinal', () => {
  it('chuẩn hoá cả 2 hệ id về cùng số thứ tự', () => {
    // `t-001` → "1" chứ không phải "001", nếu không sẽ không khớp với
    // `counselor-1` và tab Lịch khả dụng lọc ra 0 buổi.
    expect(counselorOrdinal('t-001')).toBe('1')
    expect(counselorOrdinal('counselor-1')).toBe('1')
  })

  it('trả chuỗi rỗng khi không có số', () => {
    expect(counselorOrdinal('counselor')).toBe('')
  })
})

describe('isSameCounselor', () => {
  it('so khớp t-001 với counselor-1', () => {
    // Đây chính là cặp id gây lỗi "lịch khả dụng luôn trống" trước đây.
    expect(isSameCounselor('t-001', 'counselor-1')).toBe(true)
  })

  it('từ chối khác số thứ tự', () => {
    expect(isSameCounselor('t-001', 'counselor-2')).toBe(false)
  })

  it('trả false khi thiếu 1 phía', () => {
    expect(isSameCounselor('t-001', undefined)).toBe(false)
    expect(isSameCounselor(null, null)).toBe(false)
  })

  it('không khớp khi cả hai đều không có số', () => {
    expect(isSameCounselor('therapist-a', 'therapist-b')).toBe(false)
  })
})

describe('clientOrdinal / isSameClient', () => {
  it('so khớp c-001 với client-001', () => {
    expect(clientOrdinal('c-001')).toBe('1')
    expect(clientOrdinal('client-001')).toBe('1')
    expect(isSameClient('c-001', 'client-001')).toBe(true)
  })

  it('từ chối khác số', () => {
    expect(isSameClient('c-001', 'client-002')).toBe(false)
  })
})

describe('curriculumIdForCourseId', () => {
  it('ánh xạ đúng 3 courseId có trong schedule.json', () => {
    expect(curriculumIdForCourseId('depression-cbt')).toBe('curriculum-depression-001')
    expect(curriculumIdForCourseId('anxiety-cbt')).toBe('curriculum-anxiety-001')
    expect(curriculumIdForCourseId('ptsd-cbt')).toBe('curriculum-panic-ptsd-001')
  })

  it('trả null cho courseId lạ', () => {
    expect(curriculumIdForCourseId('khong-ton-tai')).toBeNull()
  })
})

describe('findCurriculumForSession', () => {
  const curriculaData = {
    curricula: [
      { id: 'curriculum-depression-001', title: 'Trầm cảm' },
      { id: 'curriculum-anxiety-001', title: 'Lo âu' },
    ],
  }

  it('tìm thấy curriculum theo courseId của buổi hẹn', () => {
    const found = findCurriculumForSession({ courseId: 'anxiety-cbt' }, curriculaData)
    expect(found?.title).toBe('Lo âu')
  })

  it('trả null khi buổi hẹn không gắn course', () => {
    expect(findCurriculumForSession({}, curriculaData)).toBeNull()
    expect(findCurriculumForSession({ courseId: 'depression-cbt' }, undefined)).toBeNull()
  })
})
