import { describe, expect, it } from 'vitest'

import {
  describeReview,
  materialExtension,
  materialKind,
  REVIEW_GRADE_OPTIONS,
} from './sessionStudy'

describe('materialExtension', () => {
  it('ưu tiên MIME vì URL Cloudinary raw không có đuôi', () => {
    expect(
      materialExtension({
        mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        name: 'Slide buổi 1',
      }),
    ).toBe('pptx')
  })

  it('MIME lạ thì lấy đuôi từ tên file', () => {
    expect(materialExtension({ mime: 'application/octet-stream', name: 'Bang.XLSX' })).toBe('xlsx')
  })

  it('không có gì thì trả chuỗi rỗng', () => {
    expect(materialExtension({ name: 'tai lieu' })).toBe('')
    expect(materialExtension(undefined)).toBe('')
  })
})

describe('materialKind', () => {
  it.each([
    [{ mime: 'image/png', name: 'a.png' }, 'image'],
    [{ mime: 'video/mp4', name: 'a.mp4' }, 'video'],
    [{ mime: 'application/pdf', name: 'a' }, 'document'],
    [{ mime: 'application/msword', name: 'a' }, 'document'],
    [{ mime: 'application/vnd.ms-excel', name: 'a' }, 'document'],
    [{ mime: null, name: 'notes.docx' }, 'document'],
    [{ mime: 'application/zip', name: 'a.zip' }, 'other'],
  ])('%o → %s', (material, kind) => {
    expect(materialKind(material)).toBe(kind)
  })
})

describe('REVIEW_GRADE_OPTIONS', () => {
  it('khớp 4 mức FSRS ở BE theo thứ tự', () => {
    expect(REVIEW_GRADE_OPTIONS.map((g) => g.value)).toEqual(['again', 'hard', 'good', 'easy'])
  })
})

describe('describeReview', () => {
  const now = new Date('2026-10-31T00:00:00Z')

  it('chưa ôn lần nào', () => {
    expect(describeReview(undefined, now)).toEqual({ tone: 'new', label: 'Chưa ôn', percent: null })
  })

  it('đến hạn thì nhắc ôn và báo % còn nhớ', () => {
    expect(
      describeReview({ dueAt: '2026-10-30T00:00:00Z', retrievability: 0.874, isDue: true }, now),
    ).toEqual({ tone: 'due', label: 'Đến lúc ôn lại', percent: 87 })
  })

  it('chưa đến hạn thì báo số ngày còn lại (làm tròn lên)', () => {
    expect(
      describeReview({ dueAt: '2026-11-03T06:00:00Z', retrievability: 0.98, isDue: false }, now),
    ).toEqual({ tone: 'ok', label: 'Ôn lại sau 4 ngày', percent: 98 })
  })

  it('hạn ôn trong vòng 1 ngày (vừa chọn "Quên rồi") thì nhắc ôn trong hôm nay', () => {
    expect(
      describeReview({ dueAt: '2026-10-31T00:10:00Z', retrievability: 0.95, isDue: false }, now),
    ).toEqual({ tone: 'due', label: 'Ôn lại trong hôm nay', percent: 95 })
  })

  it('retrievability ngoài [0,1] bị kẹp lại', () => {
    expect(
      describeReview({ dueAt: '2026-11-01T00:00:00Z', retrievability: 1.7, isDue: false }, now)
        .percent,
    ).toBe(100)
  })
})
