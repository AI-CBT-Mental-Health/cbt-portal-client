import { describe, expect, it } from 'vitest'

import { STATIC_HANDOUTS, filterHandouts } from './staticHandouts'

import { buildWorksheetSnapshot } from '@/features/curricula/domain/worksheetAssignment'

// Nguồn: Provider Guide Phụ lục A và Therapist Guide Phụ lục A.
// Số trang in của sách không xuất hiện trong dữ liệu hiển thị.
const handout = (id) => STATIC_HANDOUTS.find((item) => item.id === id)
const table = (item, id) => item.layout.tables.find((entry) => entry.id === id)
const field = (item, id) => item.fields.find((entry) => entry.id === id)

describe('static textbook worksheet library', () => {
  it('contains only seven cited, table-layout worksheets verified in both manuals', () => {
    expect(STATIC_HANDOUTS).toHaveLength(7)
    expect(new Set(STATIC_HANDOUTS.map((item) => item.id)).size).toBe(7)
    for (const item of STATIC_HANDOUTS) {
      expect(item.sources).toEqual(['provider-guide', 'therapist-guide'])
      expect(item.layout.type).toBe('table')
      expect(item.source).toBe('VA MIRECC · Provider Guide 2021; Therapist Guide 2008')
      expect(buildWorksheetSnapshot(item)?.fields.length).toBeGreaterThan(0)
      expect(buildWorksheetSnapshot(item)?.layout).toEqual(item.layout)
    }
  })

  it('never exposes printed book page numbers in titles, descriptions or sources', () => {
    for (const item of STATIC_HANDOUTS) {
      const texts = [
        item.title,
        item.description,
        item.source,
        ...item.layout.tables.map((entry) => entry.title),
        ...item.fields.map((field) => field.label),
      ].filter(Boolean)
      for (const text of texts) {
        expect(text).not.toMatch(/\btr\.\s*\d/i)
      }
    }
  })

  it('keeps the thought record as the book 7-column prompt row', () => {
    const item = handout('thought-record-7col')
    expect(item.layout.tables).toHaveLength(1)
    const record = table(item, 'thought-record')
    expect(record.columns.map((column) => column.label)).toEqual([
      '(1) Tình huống',
      '(2) Suy nghĩ tự động',
      '(3) Cảm xúc & Tâm trạng',
      '(4) Bằng chứng ủng hộ suy nghĩ',
      '(5) Bằng chứng không ủng hộ suy nghĩ',
      '(6) Suy nghĩ thay thế',
      '(7) Đánh giá tâm trạng hiện tại',
    ])
    expect(record.rows).toHaveLength(1)
    expect(record.rows[0].cells.map((id) => field(item, id).label)).toEqual([
      'Điều gì thực sự đã xảy ra? Ở đâu? Điều gì? Như thế nào? Khi nào?',
      'Những suy nghĩ nào đã đi qua đầu bạn? Bạn đã tin nó bao nhiêu phần trăm? (1–100)',
      'Bạn đã cảm thấy cảm xúc gì lúc đó? Hãy đánh giá cường độ của chúng (1–100).',
      'Điều gì đã xảy ra khiến bạn tin suy nghĩ đó là đúng?',
      'Điều gì đã xảy ra để chứng minh suy nghĩ đó không đúng?',
      'Có cách nào khác để nghĩ về tình huống này không?',
      'Đánh giá từ 0–100 (từ tệ nhất đến tốt nhất)',
    ])
  })

  it('keeps helpful questions as the book 3-column table, not answer tables', () => {
    const item = handout('helpful-questions')
    expect(item.layout.tables).toHaveLength(1)
    const questions = table(item, 'helpful-questions')
    expect(questions.columns.map((column) => column.label)).toEqual([
      'Câu hỏi tình huống',
      'Câu hỏi về cảm xúc',
      'Câu hỏi về suy nghĩ',
    ])
    expect(questions.rows).toHaveLength(1)
    expect(item.fields.some((entry) => /câu trả lời/i.test(entry.label))).toBe(false)

    const [situational, feeling, thought] = questions.rows[0].cells.map((id) => field(item, id))
    expect(situational.placeholder.split(' • ')).toEqual([
      'Điều gì đã xảy ra? Bạn đang làm gì?',
      'Ai đã ở đó?',
      'Bạn đang nói chuyện với ai?',
      'Điều này xảy ra khi nào?',
      'Đó là thời điểm nào trong ngày?',
      'Sự việc này xảy ra ở đâu?',
      'Bạn cảm thấy thế nào trước khi điều này xảy ra?',
      'Bạn cảm thấy thế nào khi nó đang xảy ra?',
      'Sau khi điều này xảy ra, bạn ở trong tâm trạng nào?',
    ])
    expect(feeling.placeholder.split(' • ')).toEqual([
      'Bạn đã cảm thấy thế nào trước khi điều đó xảy ra?',
      'Bạn cảm thấy thế nào khi nó đang xảy ra?',
      'Sau khi điều đó xảy ra, bạn ở trong tâm trạng nào?',
      'Bạn có thể đánh giá tâm trạng của mình trên thang 1–100 không?',
    ])
    expect(thought.placeholder.split(' • ')).toHaveLength(9)
    expect(thought.placeholder).toContain(
      'Nếu điều này là đúng thì sao? Điều đó nói lên điều gì về bạn?',
    )
    expect(thought.placeholder).toContain('Có những cách nào khác để chúng ta nghĩ về điều này?')
  })

  it('keeps the ABC table with the four printed column prompts', () => {
    const item = handout('functional-assessment-abc')
    const abc = table(item, 'abc')
    expect(abc.columns.map((column) => column.label)).toEqual([
      'Tiền nhân (Điều gì đã xảy ra trước?)',
      'Hành vi (Bạn đã làm gì?)',
      'Hậu quả ngắn hạn (Kết quả 1 giây, 1 giờ sau hành vi?)',
      'Hậu quả dài hạn (Kết quả bền vững?)',
    ])
    expect(abc.rows).toHaveLength(1)
    expect(abc.rows[0].cells).toHaveLength(4)
  })

  it('keeps the mood monitoring chart as 8 columns by the 15 printed time blocks', () => {
    const item = handout('mood-monitoring-activity-chart')
    const chart = table(item, 'mood-chart')
    expect(chart.columns.map((column) => column.label)).toEqual([
      'Thời gian',
      'Chủ Nhật',
      'Thứ Hai',
      'Thứ Ba',
      'Thứ Tư',
      'Thứ Năm',
      'Thứ Sáu',
      'Thứ Bảy',
    ])
    expect(chart.rows.map((row) => row.label)).toEqual([
      '6-7 AM',
      '7-8 AM',
      '8-9 AM',
      '9-10 AM',
      '10-11 AM',
      '11-12 Noon',
      '12-1 PM',
      '1-2 PM',
      '2-3 PM',
      '3-4 PM',
      '4-5 PM',
      '5-6 PM',
      '6-7 PM',
      '7-8 PM',
      '8-9 PM',
    ])
    for (const row of chart.rows) {
      expect(row.cells).toHaveLength(8)
      expect(row.cells[0]).toBeNull()
      expect(row.cells.slice(1).every(Boolean)).toBe(true)
    }
  })

  it('structures SOLVED as the printed solution and step tables', () => {
    const item = handout('solved-problem-solving')
    expect(item.layout.tables).toHaveLength(2)

    const list = table(item, 'solved-list')
    expect(list.columns.map((column) => column.label)).toEqual(['Ưu điểm', 'Nhược điểm'])
    expect(list.rows).toHaveLength(4)
    for (const row of list.rows) {
      expect(row.label).toBe('')
      expect(row.cells).toHaveLength(2)
      expect(row.cells.every(Boolean)).toBe(true)
    }

    const plan = table(item, 'solved-plan')
    expect(plan.columns.map((column) => column.label)).toEqual(['Bước', 'Nội dung', 'Thời gian'])
    expect(plan.rows.map((row) => row.label)).toEqual(['1.', '2.', '3.'])
    for (const row of plan.rows) {
      expect(row.cells).toHaveLength(3)
      expect(row.cells[0]).toBeNull()
      expect(row.cells.slice(1).every(Boolean)).toBe(true)
    }
  })

  it('keeps the pros and cons blocks and consequence rows from the book', () => {
    const item = handout('pros-and-cons')
    expect(item.layout.tables).toHaveLength(2)

    const impact = table(item, 'pros-cons-impact')
    expect(impact.columns.map((column) => column.label)).toEqual([
      '',
      'Tác động tích cực',
      'Tác động tiêu cực',
    ])
    expect(impact.rows.map((row) => row.label)).toEqual([
      'Khi thực hiện hành vi',
      'Khi không thực hiện hành vi',
    ])
    for (const row of impact.rows) {
      expect(row.cells[0]).toBeNull()
      expect(row.cells.slice(1).every(Boolean)).toBe(true)
    }

    const consequences = table(item, 'pros-cons-consequences')
    expect(consequences.columns.map((column) => column.label)).toEqual(['', 'Hậu quả'])
    expect(consequences.rows.map((row) => row.label)).toEqual([
      'Hậu quả tích cực ngắn hạn',
      'Hậu quả tích cực dài hạn',
      'Hậu quả tiêu cực ngắn hạn',
      'Hậu quả tiêu cực dài hạn',
    ])
  })

  it('keeps Rating Moods as four event ratings plus the printed 6-column mood grid', () => {
    const item = handout('rating-moods')
    expect(item.layout.tables).toHaveLength(2)

    for (let index = 1; index <= 4; index += 1) {
      expect(field(item, `event${index}`)).toBeDefined()
      const mood = field(item, `mood${index}`)
      expect(mood.type).toBe('number')
      expect(mood.min).toBe(0)
      expect(mood.max).toBe(100)
    }

    const events = table(item, 'rating-events')
    expect(events.columns.map((column) => column.label)).toEqual(['Sự kiện', 'Tâm trạng (0–100)'])
    // Sách in 4 khối "1. Sự kiện … Tâm trạng" — 4 dòng, không kèm cột nhãn
    // trùng lặp; số thứ tự nằm trong nhãn của ô nhập.
    expect(events.rows.map((row) => row.label)).toEqual(['', '', '', ''])
    expect(events.rows.map((row) => field(item, row.cells[0]).label)).toEqual([
      '1. Sự kiện',
      '2. Sự kiện',
      '3. Sự kiện',
      '4. Sự kiện',
    ])
    expect(events.rows[0].cells).toHaveLength(2)

    // Lưới 6 cột × 5 dòng in đúng như sách; mỗi ô là chữ tĩnh, không phải ô nhập.
    const moods = table(item, 'rating-moods')
    expect(moods.columns).toHaveLength(6)
    expect(moods.rows).toHaveLength(5)
    for (const row of moods.rows) {
      expect(row.cells).toHaveLength(6)
      for (const cell of row.cells) {
        expect(cell === null || typeof cell.text === 'string').toBe(true)
      }
    }
    expect(moods.rows[0].cells.map((cell) => cell.text)).toEqual([
      'Tức giận (Angry)',
      'Lo âu (Anxious)',
      'Xấu hổ (Ashamed)',
      'Tự tin (Confident)',
      'Trầm cảm (Depressed)',
      'Ghê tởm (Disgusted)',
    ])
    expect(moods.rows[4].cells[5]).toBeNull()
  })

  it('combines search, category, source and phase filters', () => {
    const results = filterHandouts(STATIC_HANDOUTS, {
      query: 'suy nghi',
      category: 'cognitive',
      source: 'therapist-guide',
      phase: 'practice',
    })
    expect(results.length).toBeGreaterThan(0)
    expect(
      results.every((item) => item.category === 'cognitive' && item.phase === 'practice'),
    ).toBe(true)
    expect(filterHandouts(STATIC_HANDOUTS, { query: 'khong-co-bai-nay' })).toEqual([])
  })
})
