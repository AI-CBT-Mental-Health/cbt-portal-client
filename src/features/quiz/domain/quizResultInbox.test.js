/**
 * @file quizResultInbox.test.js — unit test cho logic lọc tab "Kết quả quiz".
 *
 * REGRESSION quan trọng: trước đây `filterByCounselor` dùng `isSameCounselor`
 * nên `therapist-1` (seed) khớp `t-001` (user đăng nhập) vì cùng số thứ tự.
 * Nay BE trả `therapistId` chính là id của counselor đang đăng nhập (seed đã
 * gộp 1 hệ id qua `IdResolver`), nên phải so trực tiếp `===`. Test bên dưới
 * chốt lại điều này: nếu đồng nghĩa số thứ tự lại khớp nhau thì hồ sơ của 2
 * tham vấn viên sẽ trộn vào nhau — đúng loại lỗi im lặng cần chặn.
 */

import { describe, expect, it } from 'vitest'

import {
  assignmentTitle,
  describeAnswer,
  displayedScore,
  filterByCounselor,
  filterByTab,
  hasPerQuestion,
  INBOX_STATUS,
} from './quizResultInbox'

const ME = 't-001'

const ASSIGNMENTS = [
  { id: 'qa-001', therapistId: ME, clientName: 'Nguyễn Văn A', quizTitle: 'Bài 4', status: 'completed', score: 90 },
  { id: 'qa-002', therapistId: ME, clientName: 'Nguyễn Văn A', quizTitle: 'Bài 5', status: 'in_progress', score: null },
  { id: 'qa-003', therapistId: 't-002', clientName: 'Trần Thị B', quizTitle: 'Bài 2', status: 'completed', score: 75 },
  { id: 'qa-004', therapistId: 'therapist-1', clientName: 'X', quizTitle: 'Bài cũ', status: 'completed', score: 10 },
]

describe('filterByCounselor', () => {
  it('chỉ lấy bài của chính tham vấn viên đang đăng nhập', () => {
    const result = filterByCounselor(ASSIGNMENTS, ME)
    expect(result.map((a) => a.id)).toEqual(['qa-001', 'qa-002'])
  })

  it('KHÔNG khớp id khác hệ (therapist-1 ≠ t-001)', () => {
    expect(filterByCounselor(ASSIGNMENTS, 'therapist-1').map((a) => a.id)).toEqual(['qa-004'])
  })

  it('trả về rỗng khi chưa đăng nhập', () => {
    expect(filterByCounselor(ASSIGNMENTS, undefined)).toEqual([])
    expect(filterByCounselor(ASSIGNMENTS, null)).toEqual([])
  })

  it('chịu được input rỗng', () => {
    expect(filterByCounselor(undefined, ME)).toEqual([])
    expect(filterByCounselor([], ME)).toEqual([])
  })
})

describe('filterByTab', () => {
  const mine = filterByCounselor(ASSIGNMENTS, ME)

  it("tab 'all' giữ nguyên tất cả", () => {
    expect(filterByTab(mine, 'all')).toHaveLength(2)
  })

  it("tab 'completed' chỉ lấy bài đã nộp", () => {
    expect(filterByTab(mine, 'completed').map((a) => a.id)).toEqual(['qa-001'])
  })

  it("tab 'in_progress' chỉ lấy bài đang làm", () => {
    expect(filterByTab(mine, 'in_progress').map((a) => a.id)).toEqual(['qa-002'])
  })

  it("tab 'assigned' không lấy bài đã nộp", () => {
    expect(filterByTab(mine, 'assigned')).toEqual([])
  })

  it('chịu được input rỗng', () => {
    expect(filterByTab(undefined, 'completed')).toEqual([])
  })
})

describe('assignmentTitle', () => {
  it('ưu tiên `quizTitle` của seed', () => {
    expect(assignmentTitle({ quizTitle: 'Bài 4', title: 'Bài 4 khác' })).toBe('Bài 4')
  })

  it('fallback sang `title` của bài giao qua UI', () => {
    expect(assignmentTitle({ title: 'Quiz tự soạn' })).toBe('Quiz tự soạn')
  })

  it('có giá trị mặc định khi thiếu cả hai', () => {
    expect(assignmentTitle({})).toBe('Bài tập')
    expect(assignmentTitle(null)).toBe('Bài tập')
  })
})

describe('hasPerQuestion', () => {
  it('true khi có perQuestion đầy đủ', () => {
    expect(hasPerQuestion({ perQuestion: [{ id: 'q1' }] })).toBe(true)
  })

  it('false với seed chỉ có score', () => {
    expect(hasPerQuestion({ score: 90, percent: 90 })).toBe(false)
  })

  it('false khi perQuestion rỗng hoặc không phải mảng', () => {
    expect(hasPerQuestion({ perQuestion: [] })).toBe(false)
    expect(hasPerQuestion({ perQuestion: 'x' })).toBe(false)
  })

  it('false khi không có kết quả', () => {
    expect(hasPerQuestion(null)).toBe(false)
    expect(hasPerQuestion(undefined)).toBe(false)
  })
})

describe('displayedScore', () => {
  it('ưu tiên percent khi có chi tiết từng câu', () => {
    const a = { score: 50 }
    const result = { percent: 88, perQuestion: [{ id: 'q1' }] }
    expect(displayedScore(a, result)).toBe(88)
  })

  it('lấy score của assignment khi thiếu chi tiết', () => {
    expect(displayedScore({ score: 90 }, null)).toBe(90)
    expect(displayedScore({ score: 90 }, { percent: 88 })).toBe(90)
  })

  it('trả null khi chưa có điểm nào', () => {
    expect(displayedScore({ score: null }, null)).toBeNull()
    expect(displayedScore({}, null)).toBeNull()
  })
})

describe('INBOX_STATUS', () => {
  it('phủ đủ 4 trạng thái trong seed', () => {
    for (const s of ['assigned', 'in_progress', 'completed', 'overdue']) {
      expect(INBOX_STATUS[s]).toBeDefined()
    }
  })
})

/* ------------------------------------------------------------------ */
/* Nhãn đọc được cho đáp án — `userAnswer` lưu ID option, không phải text */
/* ------------------------------------------------------------------ */

const MCQ = {
  id: 'q7c-001',
  type: 'mcq',
  prompt: '7-cột thêm 4 cột nào?',
  options: [
    { id: 'q7c-001-o1', text: 'Evidence For' },
    { id: 'q7c-001-o2', text: 'Goal - Plan' },
    { id: 'q7c-001-o3', text: 'Evidence Against' },
  ],
}

describe('describeAnswer — thay option ID bằng text', () => {
  it('đổi id đơn của mcq', () => {
    const r = describeAnswer({ userAnswer: 'q7c-001-o1' }, MCQ)
    expect(r.answer).toBe('Evidence For')
  })

  it('đổi id trong mảng của multi', () => {
    const r = describeAnswer(
      { userAnswer: ['q7c-001-o1', 'q7c-001-o3'] },
      MCQ,
    )
    expect(r.answer).toBe('Evidence For, Evidence Against')
  })

  it('đổi cả vế `correctAnswer` (object {id,text})', () => {
    const r = describeAnswer(
      {
        userAnswer: ['q7c-001-o1', 'q7c-001-o3'],
        correctAnswer: [
          { id: 'q7c-001-o1', text: 'Evidence For' },
          { id: 'q7c-001-o3', text: 'Evidence Against' },
        ],
      },
      MCQ,
    )
    expect(r.correct).toBe('Evidence For, Evidence Against')
  })

  it('giữ nguyên giá trị đã là text sẵn (không tra được thì không bịa)', () => {
    const r = describeAnswer({ userAnswer: 'Suy nghĩ tức thì nhất' }, MCQ)
    expect(r.answer).toBe('Suy nghĩ tức thì nhất')
  })

  it('id lạ vẫn hiện nguyên thay vì rỗng', () => {
    const r = describeAnswer({ userAnswer: 'unknown-id' }, MCQ)
    expect(r.answer).toBe('unknown-id')
  })

  it('truefalse trả về Đúng/Sai', () => {
    const r = describeAnswer({ userAnswer: false }, { type: 'truefalse' })
    expect(r.answer).toBe('Sai')
  })

  it('không có câu hỏi gốc thì không vỡ', () => {
    const r = describeAnswer({ userAnswer: ['a', 'b'] }, undefined)
    expect(r.answer).toBe('a, b')
  })

  it('báo `hasCorrect` false khi câu không có đáp án đúng (flashcard)', () => {
    const r = describeAnswer({ userAnswer: 'x' }, { type: 'flashcard' })
    expect(r.hasCorrect).toBe(false)
    expect(r.correct).toBeNull()
  })

  it('tra `items` của ordering', () => {
    const q = {
      type: 'ordering',
      items: [
        { id: 'i1', text: 'Nhận diện cảm xúc' },
        { id: 'i2', text: 'Ghi lại suy nghĩ' },
      ],
    }
    expect(describeAnswer({ userAnswer: ['i2', 'i1'] }, q).answer).toBe(
      'Ghi lại suy nghĩ, Nhận diện cảm xúc',
    )
  })

  it('tra `hotspots` của hotspot theo nhãn', () => {
    const q = {
      type: 'hotspot',
      hotspots: [{ id: 'h1', label: 'Vai trái' }],
    }
    expect(describeAnswer({ userAnswer: 'h1' }, q).answer).toBe('Vai trái')
  })

  it('tra `pairs` của matching thành "trái → phải"', () => {
    const q = {
      type: 'matching',
      pairs: [{ id: 'p1', left: 'Tâm trạng', right: 'Hành vi' }],
    }
    expect(describeAnswer({ userAnswer: 'p1' }, q).answer).toBe('Tâm trạng → Hành vi')
  })

  it('lấy nhãn từ `answer` lồng của câu audio', () => {
    const q = {
      type: 'audio',
      answerType: 'mcq',
      answer: {
        type: 'mcq',
        options: [{ id: 'a1', text: 'Nghe kỹ' }],
        correctOptionId: 'a1',
      },
    }
    expect(describeAnswer({ userAnswer: 'a1' }, q).answer).toBe('Nghe kỹ')
  })

  it('formatAnswer rút gọn chuỗi rỗng thành —', () => {
    expect(describeAnswer({ userAnswer: null }, MCQ).answer).toBe('—')
    expect(describeAnswer({ userAnswer: [] }, MCQ).answer).toBe('—')
  })
})
