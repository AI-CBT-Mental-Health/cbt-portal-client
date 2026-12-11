/**
 * @file Tests for `toCurriculumApiBody` — gửi giáo án + tài liệu buổi học lên BE.
 */
import { describe, expect, it } from 'vitest'

import { toCurriculumApiBody } from './useMyCurricula'

const uploaded = {
  id: 'cbt/handouts/a',
  name: 'slides.pptx',
  url: 'https://res.cloudinary.com/demo/raw/upload/slides.pptx',
  publicId: 'cbt/handouts/a',
  mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  size: 2048,
  width: undefined,
  height: undefined,
}

describe('toCurriculumApiBody — giáo án + tài liệu', () => {
  it('gửi và giữ các thông tin giới thiệu chương trình', () => {
    const details = {
      subtitle: 'Thực hành CBT',
      level: 'Cơ bản',
      durationLabel: '8 tuần',
      outcomes: ['Nhận diện suy nghĩ'],
    }
    expect(toCurriculumApiBody({ title: 'CBT', ...details })).toMatchObject(details)
    expect(toCurriculumApiBody({ title: 'CBT' })).not.toHaveProperty('outcomes')
  })
  it('gửi lessonPlan và materials theo shape của BE (bỏ field UI)', () => {
    const body = toCurriculumApiBody({
      title: 'CBT',
      sessions: [{ title: 'B1', lessonPlan: '<p>Nội dung</p>', materials: [uploaded] }],
    })
    expect(body.sessions[0].lessonPlan).toBe('<p>Nội dung</p>')
    expect(body.sessions[0].materials).toEqual([
      {
        url: uploaded.url,
        name: uploaded.name,
        mime: uploaded.mime,
        size: uploaded.size,
        publicId: uploaded.publicId,
        // BE cho phép ghi chú hướng dẫn cho từng tài liệu; luôn gửi chuỗi.
        instructions: '',
      },
    ])
  })

  it('giáo án rỗng → null, thiếu materials → []', () => {
    const body = toCurriculumApiBody({ title: 'CBT', sessions: [{ title: 'B1', lessonPlan: '' }] })
    expect(body.sessions[0].lessonPlan).toBeNull()
    expect(body.sessions[0].materials).toEqual([])
  })
})
