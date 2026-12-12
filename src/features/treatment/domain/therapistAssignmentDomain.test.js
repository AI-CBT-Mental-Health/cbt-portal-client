import { describe, expect, it } from 'vitest'

import {
  assignmentBackHref,
  assignmentDetailHref,
  assignmentTotals,
  isOverdue,
  statusLabelOf,
  statusVariantOf,
} from './therapistAssignmentDomain'

describe('therapistAssignmentDomain', () => {
  describe('statusLabelOf', () => {
    it('trả nhãn tiếng Việt theo trạng thái', () => {
      expect(statusLabelOf({ status: 'assigned' })).toBe('Chờ làm')
      expect(statusLabelOf({ status: 'in_progress' })).toBe('Đang làm')
      expect(statusLabelOf({ status: 'submitted' })).toBe('Cần chấm')
      expect(statusLabelOf({ status: 'graded' })).toBe('Đã chấm')
    })

    it('phân biệt bài đang chờ thân chủ nộp lại', () => {
      expect(statusLabelOf({ status: 'revision_requested' })).toBe('Chờ nộp lại')
      // Bài chờ nộp lại chưa có điểm mới — không hiển thị điểm cũ.
      expect(statusLabelOf({ status: 'revision_requested', gradeScore: 60 })).toBe(
        'Chờ nộp lại',
      )
    })

    it('kèm điểm khi đã chấm và có gradeScore', () => {
      expect(statusLabelOf({ status: 'graded', gradeScore: 85 })).toBe('Đã chấm · 85/100')
      expect(statusLabelOf({ status: 'graded', gradeScore: 0 })).toBe('Đã chấm · 0/100')
      expect(statusLabelOf({ status: 'graded', gradeScore: null })).toBe('Đã chấm')
    })

    it('không gắn điểm cho trạng thái khác dù có gradeScore', () => {
      expect(statusLabelOf({ status: 'submitted', gradeScore: 70 })).toBe('Cần chấm')
    })

    it('rơi về "Chờ làm" khi thiếu hoặc lạ trạng thái', () => {
      expect(statusLabelOf({})).toBe('Chờ làm')
      expect(statusLabelOf(null)).toBe('Chờ làm')
      expect(statusLabelOf({ status: 'unknown' })).toBe('Chờ làm')
    })
  })

  describe('statusVariantOf', () => {
    it('ánh xạ variant Badge theo trạng thái', () => {
      expect(statusVariantOf({ status: 'assigned' })).toBe('outline')
      expect(statusVariantOf({ status: 'in_progress' })).toBe('brand')
      expect(statusVariantOf({ status: 'submitted' })).toBe('warning')
      expect(statusVariantOf({ status: 'graded' })).toBe('success')
      expect(statusVariantOf({ status: 'revision_requested' })).toBe('warning')
    })

    it('rơi về variant outline khi trạng thái thiếu', () => {
      expect(statusVariantOf(undefined)).toBe('outline')
    })
  })

  describe('assignmentTotals', () => {
    it('gộp assigned + in_progress thành nhóm chờ làm', () => {
      expect(
        assignmentTotals({ assigned: 2, in_progress: 3, submitted: 4, graded: 5 }),
      ).toEqual({ all: 14, waiting: 5, grading: 4, graded: 5 })
    })

    it('trả toàn số 0 khi chưa có counts', () => {
      expect(assignmentTotals()).toEqual({ all: 0, waiting: 0, grading: 0, graded: 0 })
    })

    it('bỏ qua trạng thái lạ không nằm trong counts', () => {
      expect(assignmentTotals({ assigned: 1, expired: 9 })).toEqual({
        all: 1,
        waiting: 1,
        grading: 0,
        graded: 0,
      })
    })

    it('gộp revision_requested vào nhóm chờ làm, không phải cần chấm', () => {
      expect(
        assignmentTotals({ assigned: 1, in_progress: 1, submitted: 2, graded: 3, revision_requested: 4 }),
      ).toEqual({ all: 11, waiting: 6, grading: 2, graded: 3 })
    })
  })

  describe('isOverdue', () => {
    const now = new Date('2026-12-12T10:00:00+07:00').getTime()

    it('quá hạn khi hạn nộp đã qua và chưa nộp', () => {
      expect(isOverdue({ status: 'assigned', dueDate: '2026-12-01' }, now)).toBe(true)
    })

    it('không quá hạn khi còn hạn', () => {
      expect(isOverdue({ status: 'assigned', dueDate: '2026-12-20' }, now)).toBe(false)
    })

    it('không quá hạn khi đã nộp dù hạn đã qua', () => {
      expect(isOverdue({ status: 'submitted', dueDate: '2026-12-01' }, now)).toBe(false)
      expect(isOverdue({ status: 'graded', dueDate: '2026-12-01' }, now)).toBe(false)
    })

    it('không quá hạn khi tham vấn viên đã yêu cầu nộp lại', () => {
      // Hạn cũ đã qua nhưng thân chủ vẫn được nộp bù — không báo "Quá hạn".
      expect(isOverdue({ status: 'revision_requested', dueDate: '2026-12-01' }, now)).toBe(false)
    })

    it('không quá hạn khi không có hạn nộp', () => {
      expect(isOverdue({ status: 'assigned', dueDate: null }, now)).toBe(false)
    })

    it('so sánh tới 23:59 giờ Việt Nam của ngày hạn', () => {
      // 23:59 ngày 12/12 vẫn còn hạn; 00:00 ngày 13/12 thì đã quá hạn.
      expect(isOverdue({ status: 'assigned', dueDate: '2026-12-12' }, now)).toBe(false)
      expect(
        isOverdue({ status: 'assigned', dueDate: '2026-12-12' }, new Date('2026-12-13T00:00:01+07:00').getTime()),
      ).toBe(true)
    })
  })

  describe('assignmentDetailHref', () => {
    it('mã hoá exerciseId', () => {
      expect(assignmentDetailHref({ id: 'a/b c' })).toBe('/therapist/assignments/a%2Fb%20c')
    })

    it('gắn vị trí quay lại khi có from', () => {
      expect(assignmentDetailHref({ id: 'ex-1' }, '/therapist/assignments?page=2')).toBe(
        '/therapist/assignments/ex-1?from=%2Ftherapist%2Fassignments%3Fpage%3D2',
      )
    })
  })

  describe('assignmentBackHref', () => {
    it('giữ from nội bộ', () => {
      expect(assignmentBackHref('/therapist/assignments?page=3')).toBe(
        '/therapist/assignments?page=3',
      )
    })

    it('chặn open redirect từ URL sửa tay', () => {
      expect(assignmentBackHref('https://evil.example')).toBe('/therapist/assignments')
      expect(assignmentBackHref('//evil.example')).toBe('/therapist/assignments')
      expect(assignmentBackHref('/client/dashboard')).toBe('/therapist/assignments')
      expect(assignmentBackHref(null)).toBe('/therapist/assignments')
    })
  })
})
