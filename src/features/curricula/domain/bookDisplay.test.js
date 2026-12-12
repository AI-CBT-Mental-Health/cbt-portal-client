import { describe, expect, it } from 'vitest'

import { withoutBookPages } from './bookDisplay'

/**
 * Người dùng làm việc với bài tập, không tra cứu số trang in của sách — mọi
 * dấu trang phải biến mất khỏi tiêu đề, mô tả và nguồn trích dẫn.
 */
describe('withoutBookPages', () => {
  it('removes page markers inside parentheses', () => {
    expect(withoutBookPages('Bản ghi nhận suy nghĩ (Thought Record) — 7 cột (tr.145, 147)')).toBe(
      'Bản ghi nhận suy nghĩ (Thought Record) — 7 cột',
    )
    expect(withoutBookPages('Đánh giá tâm trạng (tr.158)')).toBe('Đánh giá tâm trạng')
    expect(withoutBookPages('Vấn đề cụ thể (tr.117–118, 152)')).toBe('Vấn đề cụ thể')
    expect(withoutBookPages('Nguồn: *(tr. 138–159)*')).toBe('Nguồn:')
  })

  it('removes "trang" and English "p." page markers too', () => {
    expect(withoutBookPages('Danh sách tâm trạng (trang 158)')).toBe('Danh sách tâm trạng')
    expect(withoutBookPages('Danh sách tâm trạng (trang. 158)')).toBe('Danh sách tâm trạng')
    expect(withoutBookPages('Bảng (p. 158) và (pp. 117–118)')).toBe('Bảng và')
    expect(withoutBookPages('Thư giãn (p.12)')).toBe('Thư giãn')
  })

  it('keeps text that looks like a range or a rating rather than a page', () => {
    expect(withoutBookPages('Tâm trạng (0–100)')).toBe('Tâm trạng (0–100)')
    expect(withoutBookPages('10–15 phút')).toBe('10–15 phút')
  })

  it('removes bare page markers inside a sentence', () => {
    expect(withoutBookPages('Provider Guide 2021, tr. 7–8; Therapist Guide 2008, tr. 6–7')).toBe(
      'Provider Guide 2021; Therapist Guide 2008',
    )
    expect(withoutBookPages('Bảng ba cột (tr.146).')).toBe('Bảng ba cột.')
  })

  it('keeps text that merely contains a "tr" word', () => {
    expect(withoutBookPages('Kỹ năng trị liệu trong buổi')).toBe('Kỹ năng trị liệu trong buổi')
    expect(withoutBookPages('')).toBe('')
  })
})
