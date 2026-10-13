import { describe, expect, it } from 'vitest'

import {
  TOPIC_GROUPS,
  countByType,
  filterBankQuestions,
  inferTopic,
  pickRandom,
  questionPreview,
} from './quizBankFilter'

describe('inferTopic', () => {
  it('nhận diện nhận thức sai lệch', () => {
    expect(inferTopic({ prompt: 'Đây là loại cognitive distortion nào?' }))
      .toBe('cognitive-distortions')
    expect(inferTopic({ prompt: 'Catastrophizing nghĩa là gì?' })).toBe('cognitive-distortions')
  })

  it('nhận diện thought record', () => {
    expect(inferTopic({ prompt: 'Thought Record 7 cột gồm gì?' })).toBe('thought-record')
    expect(inferTopic({ prompt: 'Alternative Thought dựa trên evidence ra sao?' }))
      .toBe('thought-record')
  })

  it('nhận diện thư giãn và hành vi', () => {
    expect(inferTopic({ prompt: 'Progressive Muscle Relaxation gồm bao nhiêu nhóm cơ?' }))
      .toBe('relaxation')
    expect(inferTopic({ prompt: 'ABC trong functional analysis' })).toBe('behavioral')
  })

  it('tôn trọng topic do người dùng chọn nếu hợp lệ', () => {
    expect(inferTopic({ topic: 'exposure', prompt: 'Thought Record 7 cột' })).toBe('exposure')
  })

  it('bỏ qua topic không có trong danh sách và suy ra lại', () => {
    expect(inferTopic({ topic: 'khong-ton-tai', prompt: 'PMR thư giãn cơ' })).toBe('relaxation')
  })

  it('rơi về "other" khi không khớp chủ đề nào', () => {
    expect(inferTopic({ prompt: 'xyz abcdef' })).toBe('other')
    expect(inferTopic({})).toBe('other')
  })

  it('mọi kết quả đều nằm trong TOPIC_GROUPS', () => {
    const ids = TOPIC_GROUPS.map((g) => g.id)
    for (const p of ['PMR', 'exposure SUD', 'agenda setting', '???']) {
      expect(ids).toContain(inferTopic({ prompt: p }))
    }
  })
})

describe('questionPreview', () => {
  it('lấy prompt nếu có', () => {
    expect(questionPreview({ prompt: 'Câu hỏi?' })).toBe('Câu hỏi?')
  })

  it('fallback sang front cho flashcard', () => {
    expect(questionPreview({ type: 'flashcard', front: 'Mặt trước' })).toBe('Mặt trước')
  })

  it('fallback sang các lựa chọn khi không có prompt', () => {
    expect(questionPreview({ type: 'mcq', options: [{ text: 'A' }, { text: 'B' }] })).toBe('A · B')
  })

  it('fallback sang cặp cho câu nối', () => {
    expect(
      questionPreview({ type: 'matching', pairs: [{ left: 'L', right: 'R' }] }),
    ).toBe('L → R')
  })
})

describe('filterBankQuestions', () => {
  const rows = [
    { id: '1', type: 'mcq', prompt: 'PMR gồm bao nhiêu nhóm cơ?' },
    { id: '2', type: 'matching', pairs: [{ left: 'A', right: 'B' }] },
    { id: '3', type: 'mcq', prompt: 'Thought Record 7 cột' },
  ]

  it('lọc theo dạng câu hỏi', () => {
    expect(filterBankQuestions(rows, { type: 'mcq' }).map((q) => q.id)).toEqual(['1', '3'])
  })

  it('lọc theo chủ đề suy ra được', () => {
    expect(filterBankQuestions(rows, { topic: 'relaxation' }).map((q) => q.id)).toEqual(['1'])
    expect(filterBankQuestions(rows, { topic: 'thought-record' }).map((q) => q.id)).toEqual(['3'])
  })

  it('"all" trả về mọi dòng', () => {
    expect(filterBankQuestions(rows, { type: 'all', topic: 'all' })).toHaveLength(3)
  })

  it('tìm kiếm không phân biệt hoa thường', () => {
    expect(filterBankQuestions(rows, { search: 'pmr' }).map((q) => q.id)).toEqual(['1'])
  })
})

describe('countByType', () => {
  it('đếm theo dạng và sắp giảm dần', () => {
    const rows = [{ type: 'mcq' }, { type: 'mcq' }, { type: 'matching' }]
    expect(countByType(rows)).toEqual([
      { type: 'mcq', count: 2 },
      { type: 'matching', count: 1 },
    ])
  })

  it('trả mảng rỗng cho kho rỗng', () => {
    expect(countByType([])).toEqual([])
  })
})

describe('pickRandom', () => {
  it('không lấy vượt quá số câu có trong kho', () => {
    expect(pickRandom([{ id: '1' }], 5)).toHaveLength(1)
  })

  it('không lặp lại câu đã chọn', () => {
    const rows = [{ id: '1' }, { id: '2' }, { id: '3' }]
    const out = pickRandom(rows, 3)
    expect(new Set(out.map((q) => q.id)).size).toBe(3)
  })

  it('không mutate input', () => {
    const rows = [{ id: '1' }, { id: '2' }]
    pickRandom(rows, 2)
    expect(rows).toHaveLength(2)
  })
})
