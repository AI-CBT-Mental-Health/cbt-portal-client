import { describe, expect, it } from 'vitest'

import { toPlayerQuestion, toPlayerQuestions } from './publicQuestion'

describe('toPlayerQuestion', () => {
  it('lấy options từ payload lên cấp câu hỏi', () => {
    const question = {
      id: 'q1',
      type: 'mcq',
      prompt: 'Câu hỏi?',
      payload: {
        options: [
          { id: 'a', text: 'A' },
          { id: 'b', text: 'B' },
        ],
      },
    }

    expect(toPlayerQuestion(question).options).toHaveLength(2)
  })

  it('giữ nguyên field đã có ở cấp câu, không bị payload ghi đè', () => {
    const question = {
      id: 'q1',
      type: 'mcq',
      prompt: 'Câu hỏi?',
      text: 'text ở cấp câu',
      payload: { text: 'text trong payload' },
    }

    expect(toPlayerQuestion(question).text).toBe('text ở cấp câu')
  })

  it('không phục hồi đáp án bị BE xoá khỏi payload', () => {
    const question = {
      id: 'q1',
      type: 'mcq',
      prompt: 'Câu hỏi?',
      payload: {
        options: [{ id: 'a', text: 'A', correct: false }],
        correctOptionId: 'a',
      },
    }

    const result = toPlayerQuestion(question)
    expect(result.correctOptionId).toBeUndefined()
  })

  it('cho field đáp án dạng mảng giá trị rỗng để player không crash', () => {
    const result = toPlayerQuestion({
      id: 'q1',
      type: 'ordering',
      payload: { items: [{ id: 'i1', text: 'A' }] },
    })

    expect(result.correctOrder).toEqual([])
    expect(result.correctSequence).toEqual([])
  })

  it('gộp payload cho câu trả lời nhúng của câu audio/video', () => {
    const result = toPlayerQuestion({
      id: 'q1',
      type: 'audio',
      payload: {
        audio: 'https://example.com/a.mp3',
        answerType: 'mcq',
        answer: { type: 'mcq', payload: { options: [{ id: 'a', text: 'A' }] } },
      },
    })

    expect(result.answer.options).toHaveLength(1)
  })

  it('gộp payload cho câu không có payload', () => {
    expect(toPlayerQuestion({ id: 'q1', type: 'mcq' }).options).toBeUndefined()
  })

  it('trả về nguyên input khi không phải object', () => {
    expect(toPlayerQuestion(null)).toBeNull()
  })
})

describe('toPlayerQuestions', () => {
  it('gộp payload cho toàn bộ danh sách câu hỏi', () => {
    const questions = [
      { id: 'q1', type: 'mcq', payload: { options: [{ id: 'a', text: 'A' }] } },
      { id: 'q2', type: 'truefalse', payload: { trueLabel: 'Đúng', falseLabel: 'Sai' } },
    ]

    const result = toPlayerQuestions(questions)
    expect(result[0].options).toHaveLength(1)
    expect(result[1].trueLabel).toBe('Đúng')
  })
  it('trả về mảng rỗng khi input không phải mảng', () => {
    expect(toPlayerQuestions(undefined)).toEqual([])
  })
})
