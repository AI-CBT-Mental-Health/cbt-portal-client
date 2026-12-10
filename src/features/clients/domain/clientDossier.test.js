import { describe, expect, it } from 'vitest'

import {
  assignmentsForClient,
  buildClientDossier,
  buildRiskFlags,
  sessionsForClient,
} from './clientDossier'

const CLIENT = { id: 'c-001', fullName: 'Nguyễn Minh Anh', severity: 'moderate' }

const NOW = new Date('2026-10-05T00:00:00Z')

describe('sessionsForClient', () => {
  it('khớp theo clientId khi có', () => {
    const rows = [
      { id: 'a', clientId: 'c-001', scheduledAt: '2026-10-01T09:00:00Z' },
      { id: 'b', clientId: 'c-002', scheduledAt: '2026-10-02T09:00:00Z' },
    ]
    expect(sessionsForClient(rows, CLIENT).map((s) => s.id)).toEqual(['a'])
  })

  /**
   * REGRESSION: trước đây dùng `isSameClient` nên `client-001` khớp `c-001` vì
   * cùng số thứ tự. Nay BE seed đã gộp 1 hệ id nên `client-001` là người
   * KHÁC — hàm phải loại nó, nếu không hồ sơ bệnh nhân lẫn dữ liệu của nhau.
   */
  it('KHÔNG khớp id khác hệ (client-001 ≠ c-001)', () => {
    const rows = [
      { id: 'a', clientId: 'client-001', scheduledAt: '2026-10-01T09:00:00Z' },
      { id: 'b', clientId: 'c-001', scheduledAt: '2026-10-02T09:00:00Z' },
    ]
    expect(sessionsForClient(rows, CLIENT).map((s) => s.id)).toEqual(['b'])
  })

  it('khớp theo tên khi bản ghi không có clientId', () => {
    const rows = [
      { id: 'a', clientName: 'Nguyễn Minh Anh', scheduledAt: '2026-10-01T09:00:00Z' },
      { id: 'b', clientName: 'Trần Quốc Bảo', scheduledAt: '2026-10-02T09:00:00Z' },
    ]
    expect(sessionsForClient(rows, CLIENT).map((s) => s.id)).toEqual(['a'])
  })

  it('sắp xếp mới nhất trước và không mutate input', () => {
    const rows = [
      { id: 'old', clientName: 'Nguyễn Minh Anh', scheduledAt: '2026-01-01T09:00:00Z' },
      { id: 'new', clientName: 'Nguyễn Minh Anh', scheduledAt: '2026-09-30T09:00:00Z' },
    ]
    const out = sessionsForClient(rows, CLIENT)
    expect(out.map((s) => s.id)).toEqual(['new', 'old'])
    expect(rows.map((s) => s.id)).toEqual(['old', 'new'])
  })

  it('trả mảng rỗng khi không có client', () => {
    expect(sessionsForClient([{ id: 'x' }], null)).toEqual([])
  })
})

describe('assignmentsForClient', () => {
  it('so khớp clientId trực tiếp', () => {
    const rows = [
      { id: 'a1', clientId: 'c-001' },
      { id: 'a2', clientId: 'client-001' },
      { id: 'a3', clientId: 'c-002' },
    ]
    expect(assignmentsForClient(rows, CLIENT).map((a) => a.id)).toEqual(['a1'])
  })
})

describe('buildRiskFlags', () => {
  it('cảnh báo mức nặng khi severity từ vừa–nặng trở lên', () => {
    const { level, items } = buildRiskFlags(
      { ...CLIENT, severity: 'moderately-severe' },
      [],
      [],
      NOW,
    )
    expect(level).toBe('danger')
    expect(items.some((i) => i.id === 'severity-high')).toBe(true)
  })

  it('không cảnh báo mức độ ở mức nhẹ', () => {
    const { items } = buildRiskFlags({ ...CLIENT, severity: 'mild' }, [], [], NOW)
    expect(items.some((i) => i.id === 'severity-high')).toBe(false)
  })

  it('báo bỏ trị liệu khi > 21 ngày chưa gặp', () => {
    // 2026-09-01T09:00Z → 2026-10-05T00:00Z = 33.6 ngày, floor ra 33.
    const sessions = [{ scheduledAt: '2026-09-01T09:00:00Z', status: 'completed' }]
    const { items } = buildRiskFlags(CLIENT, sessions, [], NOW)
    const flag = items.find((i) => i.id === 'inactive')
    expect(flag).toBeTruthy()
    expect(flag.text).toContain('33 ngày')
  })

  it('không báo bỏ trị liệu khi vừa gặp trong 21 ngày', () => {
    const sessions = [{ scheduledAt: '2026-09-28T14:00:00Z', status: 'completed' }]
    const { items } = buildRiskFlags(CLIENT, sessions, [], NOW)
    expect(items.some((i) => i.id === 'inactive')).toBe(false)
  })

  it('báo khi chưa có phiên điều trị nào', () => {
    const { items } = buildRiskFlags(CLIENT, [], [], NOW)
    expect(items.some((i) => i.id === 'no-session')).toBe(true)
  })

  it('đếm bài quá hạn và nâng lên danger', () => {
    const assignments = [
      { status: 'pending', dueDate: '2026-09-01T00:00:00Z' },
      { status: 'completed', dueDate: '2026-09-01T00:00:00Z' },
    ]
    const { level, items } = buildRiskFlags(CLIENT, [], assignments, NOW)
    expect(items.find((i) => i.id === 'overdue').text).toContain('1 bài tập')
    expect(level).toBe('danger')
  })

  it('bài chưa tới hạn không bị tính là quá hạn', () => {
    const assignments = [{ status: 'pending', dueDate: '2026-12-01T00:00:00Z' }]
    const { items } = buildRiskFlags(CLIENT, [], assignments, NOW)
    expect(items.some((i) => i.id === 'overdue')).toBe(false)
  })
})

describe('buildClientDossier', () => {
  it('tính điểm trung bình chỉ trên bài đã nộp', () => {
    const assignments = [
      { id: '1', clientId: 'c-001', status: 'completed', score: 80, assignedAt: '2026-09-01' },
      { id: '2', clientId: 'c-001', status: 'completed', score: 100, assignedAt: '2026-09-10' },
      { id: '3', clientId: 'c-001', status: 'pending', score: null, assignedAt: '2026-09-20' },
    ]
    const d = buildClientDossier({ client: CLIENT, assignments }, NOW)
    expect(d.completedCount).toBe(2)
    expect(d.avgScore).toBe(90)
  })

  it('trả null khi không có client', () => {
    expect(buildClientDossier({ client: null }, NOW)).toBeNull()
  })

  it('gắn chương trình giảng dạy có phiên điều trị tương ứng', () => {
    const sessions = [
      { id: 's1', clientName: 'Nguyễn Minh Anh', courseId: 'curriculum-depression-001' },
    ]
    const curricula = [
      { id: 'curriculum-depression-001', title: 'Trầm cảm' },
      { id: 'curriculum-anxiety-001', title: 'Lo âu' },
    ]
    const d = buildClientDossier({ client: CLIENT, sessions, curricula }, NOW)
    expect(d.courses.map((c) => c.id)).toEqual(['curriculum-depression-001'])
  })
})
