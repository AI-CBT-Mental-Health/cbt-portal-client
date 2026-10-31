/**
 * @file Tests for `fromCurriculumApi` — normalize curriculum từ BE về dạng UI.
 *
 * ## Bối cảnh
 *
 * Cột JSON của curriculum (`targetSpecialty`, `populationSuitability`,
 * `techniques`, `objectives`, `agenda`) là `ntext` trong DB. BE parse sẵn
 * trước khi trả về, NHƯNG:
 *  - response có thể tới từ cache Redis cũ (TTL 10 phút) → vẫn là chuỗi,
 *  - endpoint `/curricula/templates` trả row raw → vẫn là chuỗi.
 *
 * FE gọi `.map()` trực tiếp trên các field này → chuỗi JSON làm crash toàn
 * trang (`c.targetSpecialty?.slice(...).map is not a function`).
 */
import { describe, expect, it } from 'vitest'

import { fromCurriculumApi } from './useMyCurricula'

describe('fromCurriculumApi — normalize field JSON', () => {
  it('parse chuỗi JSON → mảng cho targetSpecialty', () => {
    const result = fromCurriculumApi({
      id: 'cur-1',
      targetSpecialty: '["Trầm cảm", "Lo âu"]',
    })
    expect(result.targetSpecialty).toEqual(['Trầm cảm', 'Lo âu'])
  })

  it('giữ nguyên mảng (BE đã parse)', () => {
    const result = fromCurriculumApi({
      id: 'cur-1',
      targetSpecialty: ['Trầm cảm'],
    })
    expect(result.targetSpecialty).toEqual(['Trầm cảm'])
  })

  it('JSON hỏng → mảng rỗng (không làm sập trang)', () => {
    const result = fromCurriculumApi({
      id: 'cur-1',
      targetSpecialty: 'not-json',
      techniques: '{',
    })
    expect(result.targetSpecialty).toEqual([])
    expect(result.techniques).toEqual([])
  })

  it('thiếu field → mảng rỗng', () => {
    const result = fromCurriculumApi({ id: 'cur-1' })
    expect(result.targetSpecialty).toEqual([])
    expect(result.populationSuitability).toEqual([])
    expect(result.techniques).toEqual([])
  })

  it('null / undefined → mảng rỗng', () => {
    const result = fromCurriculumApi({
      id: 'cur-1',
      targetSpecialty: null,
      populationSuitability: undefined,
    })
    expect(result.targetSpecialty).toEqual([])
    expect(result.populationSuitability).toEqual([])
  })

  it('parse objectives/agenda của session (chuỗi JSON)', () => {
    const result = fromCurriculumApi({
      id: 'cur-1',
      sessions: [
        {
          number: 1,
          title: 'Buổi 1',
          objectives: '["Oboarding", "PHQ-9"]',
          agenda: '["Chào hỏi"]',
        },
      ],
    })
    expect(result.sessions[0].objectives).toEqual(['Oboarding', 'PHQ-9'])
    expect(result.sessions[0].agenda).toEqual([{ item: 'Chào hỏi', minutes: 0 }])
  })

  it('agenda dạng object → giữ minutes', () => {
    const result = fromCurriculumApi({
      id: 'cur-1',
      sessions: [{ number: 1, title: 'Buổi 1', agenda: [{ item: 'Chào hỏi', minutes: 10 }] }],
    })
    expect(result.sessions[0].agenda).toEqual([{ item: 'Chào hỏi', minutes: 10 }])
  })

  it('session có giáo án + tài liệu → giữ nguyên; thiếu → mặc định rỗng', () => {
    const material = { url: 'https://cdn.test/a.pdf', name: 'a.pdf', mime: 'application/pdf' }
    const result = fromCurriculumApi({
      id: 'cur-1',
      sessions: [
        { number: 1, title: 'B1', lessonPlan: '<p>Bài</p>', materials: [material] },
        { number: 2, title: 'B2', materials: '[{"url":"https://cdn.test/b.mp4","name":"b.mp4"}]' },
      ],
    })
    expect(result.sessions[0].lessonPlan).toBe('<p>Bài</p>')
    expect(result.sessions[0].materials).toEqual([material])
    expect(result.sessions[1].lessonPlan).toBe('')
    expect(result.sessions[1].materials).toEqual([{ url: 'https://cdn.test/b.mp4', name: 'b.mp4' }])
  })

  it('curriculum null → trả null', () => {
    expect(fromCurriculumApi(null)).toBeNull()
  })

  it('không mutate input', () => {
    const input = { id: 'cur-1', targetSpecialty: '["A"]' }
    fromCurriculumApi(input)
    expect(input.targetSpecialty).toBe('["A"]')
  })
})
