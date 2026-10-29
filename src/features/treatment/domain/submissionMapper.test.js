import { describe, expect, it } from 'vitest'

import { toSubmission, toSubmissions } from './submissionMapper'

const base = {
  id: 'ex-1',
  clientId: 'c-1',
  clientName: 'Nguyễn V** A',
  title: 'Thought Record 7-cột',
  status: 'submitted',
  submittedAt: '2026-10-02T03:00:00.000Z',
  answer: { situation: 'Bị sếp phê bình', automaticThought: 'Mình vô dụng' },
  gradeScore: null,
  gradeFeedback: null,
}

describe('toSubmission', () => {
  it('bài đã nộp → status pending, giữ nguyên nội dung answer', () => {
    const s = toSubmission(base)
    expect(s).toMatchObject({
      id: 'ex-1',
      clientId: 'c-1',
      client: 'Nguyễn V** A',
      title: 'Thought Record 7-cột',
      status: 'pending',
      submittedAt: '2026-10-02T03:00:00.000Z',
    })
    expect(s.formData).toEqual(base.answer)
  })

  it('bài đã chấm → status graded kèm điểm và nhận xét', () => {
    const s = toSubmission({
      ...base,
      status: 'graded',
      gradeScore: 85,
      gradeFeedback: 'Hoàn thành tốt',
    })
    expect(s.status).toBe('graded')
    expect(s.score).toBe(85)
    expect(s.feedback).toBe('Hoàn thành tốt')
  })

  it('lấy handoutId từ answer và loại nó khỏi formData hiển thị', () => {
    const s = toSubmission({
      ...base,
      answer: { handoutId: 'thought-record-7col', situation: 'x' },
    })
    expect(s.handoutId).toBe('thought-record-7col')
    expect(s.formData).toEqual({ situation: 'x' })
  })

  it('không có handoutId → handoutId null (không chấm rubric tự động)', () => {
    expect(toSubmission(base).handoutId).toBeNull()
  })

  it('answer null → formData null, không ném lỗi', () => {
    expect(toSubmission({ ...base, answer: null }).formData).toBeNull()
  })

  it('thiếu clientName → dùng nhãn dự phòng, không để trống', () => {
    expect(toSubmission({ ...base, clientName: null }).client).toBe('Bệnh nhân')
  })

  it('không mutate dữ liệu đầu vào', () => {
    const input = { ...base, answer: { handoutId: 'h', a: 1 } }
    const snapshot = JSON.parse(JSON.stringify(input))
    toSubmission(input)
    expect(input).toEqual(snapshot)
  })
})

describe('toSubmissions', () => {
  it('map cả danh sách, bỏ qua bài chưa nộp (assigned / in_progress)', () => {
    const list = toSubmissions([
      base,
      { ...base, id: 'ex-2', status: 'assigned' },
      { ...base, id: 'ex-3', status: 'in_progress' },
      { ...base, id: 'ex-4', status: 'graded', gradeScore: 70 },
    ])
    expect(list.map((s) => s.id)).toEqual(['ex-1', 'ex-4'])
  })

  it('đầu vào không phải mảng → mảng rỗng', () => {
    expect(toSubmissions(undefined)).toEqual([])
    expect(toSubmissions(null)).toEqual([])
  })
})
