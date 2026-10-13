/**
 * @file conflictMessages.test.js — test pure helper formatConflictReason.
 *
 * Tại sao test pure function này:
 *   - Tất cả UI conflict (banner, save error, read mode) đều dựa vào nó
 *     → nếu message sai → 3 chỗ sai cùng lúc.
 *   - Pure, không phụ thuộc React, vitest chạy 0.05s.
 *   - Là tài liệu sống cho UX: ví dụ rõ ràng format cuối cùng.
 */

import { describe, expect, it } from 'vitest'

import { formatConflictReason } from '@/features/schedule/domain/conflictMessages'

const make = (overrides = {}) => {
  const baseSession = {
    title: 'Buổi 3 — Nhận diện suy nghĩ tự động',
    clientName: 'Nguyễn Văn A',
    scheduledAt: '2026-10-12T09:00:00+07:00',
    duration: 50,
  }
  // session: cho phép override từng field, các field không liệt kê giữ base.
  // overlapMin: mặc định 30 nếu caller không truyền.
  const session = { ...baseSession, ...(overrides.session || {}) }
  return { overlapMin: 30, ...overrides, session }
}

describe('formatConflictReason', () => {
  it('formats conflict with full info (title + clientName + time + overlap)', () => {
    const out = formatConflictReason(make())
    expect(out).toBe(
      'Trùng với buổi "Buổi 3 — Nhận diện suy nghĩ tự động" của Nguyễn Văn A (09:00–09:50), chồng 30 phút.',
    )
  })

  it('omits "của …" khi session không có clientName', () => {
    const out = formatConflictReason(make({ session: { clientName: null } }))
    expect(out).not.toContain('của')
    expect(out).toContain('Trùng với buổi "Buổi 3')
    expect(out).toContain('(09:00–09:50), chồng 30 phút.')
  })

  it('uses "một buổi khác" khi không có title', () => {
    const out = formatConflictReason(make({ session: { title: null } }))
    expect(out).toContain('Trùng với một buổi khác')
    expect(out).toContain('của Nguyễn Văn A')
  })

  it('uses "một buổi khác" khi title rỗng/whitespace', () => {
    const out = formatConflictReason(make({ session: { title: '   ' } }))
    expect(out).toContain('Trùng với một buổi khác')
  })

  it('rounds overlap minutes', () => {
    const out = formatConflictReason(make({ overlapMin: 30.6 }))
    expect(out).toContain('chồng 31 phút')
  })

  it('falls back to 60-min duration khi thiếu duration', () => {
    const out = formatConflictReason(
      make({ session: { duration: undefined, scheduledAt: '2026-10-12T14:00:00+07:00' } }),
    )
    expect(out).toContain('(14:00–15:00)')
  })

  it('luôn kết thúc bằng dấu chấm', () => {
    const out = formatConflictReason(make())
    expect(out.endsWith('.')).toBe(true)
  })
})
