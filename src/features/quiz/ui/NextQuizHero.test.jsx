import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { NextQuizHero } from './NextQuizHero'

const NOW = new Date(2026, 9, 30, 12, 0, 0)

const render = (props) =>
  renderToString(
    <MemoryRouter>
      <NextQuizHero now={NOW} done={1} total={4} {...props} />
    </MemoryRouter>,
  ).replace(/<!--.*?-->/g, '')

const quiz = (extra = {}) => ({
  id: 'a1',
  quizTitle: 'Nhận diện bẫy suy nghĩ',
  status: 'assigned',
  dueDate: '2026-11-02',
  ...extra,
})

describe('NextQuizHero', () => {
  it('không có quiz nào được giao thì không render gì', () => {
    expect(render({ next: null, total: 0, done: 0 })).toBe('')
  })

  it('hiện tên quiz, số ngày còn lại làm con số lớn và lối vào bài làm', () => {
    const html = render({ next: quiz() })
    expect(html).toContain('Nhận diện bẫy suy nghĩ')
    expect(html).toMatch(/text-7xl[^>]*>3</)
    expect(html).toContain('ngày còn lại')
    expect(html).toContain('href="/client/exercises/quiz/a1"')
    expect(html).toContain('Bắt đầu làm bài')
  })

  it('bài đang làm dở thì mời làm tiếp', () => {
    const html = render({ next: quiz({ status: 'in_progress' }) })
    expect(html).toContain('Làm tiếp')
    expect(html).toContain('Tiếp tục làm bài')
  })

  it('quá hạn thì số ngày màu đỏ và ghi rõ quá hạn', () => {
    const html = render({ next: quiz({ dueDate: '2026-10-28' }) })
    expect(html).toMatch(/text-7xl[^"]*text-rose-600[^>]*>2</)
    expect(html).toContain('ngày quá hạn')
    expect(html).toContain('Quá hạn')
  })

  it('hạn là hôm nay thì hiện 0 và nhãn "hạn là hôm nay"', () => {
    const html = render({ next: quiz({ dueDate: '2026-10-30' }) })
    expect(html).toMatch(/text-7xl[^>]*>0</)
    expect(html).toContain('hạn là hôm nay')
  })

  it('hạn xa hơn 99 ngày thì chỉ hiện ngày, không có con số lớn', () => {
    const html = render({ next: quiz({ dueDate: '2027-12-01' }) })
    expect(html).not.toContain('text-7xl')
    expect(html).toContain('Hạn')
  })

  it('không có hạn thì ghi "Không có hạn"', () => {
    const html = render({ next: quiz({ dueDate: null }) })
    expect(html).toContain('Không có hạn')
    expect(html).not.toContain('text-7xl')
  })

  it('thanh tiến độ có nhãn đọc được', () => {
    const html = render({ next: quiz(), done: 2, total: 5 })
    expect(html).toContain('aria-label="Đã hoàn thành 2 trên 5 quiz"')
    expect((html.match(/h-1\.5 flex-1/g) ?? []).length).toBe(5)
  })

  it('làm xong hết thì báo hoàn tất, không còn nút làm bài', () => {
    const html = render({ next: null, done: 3, total: 3 })
    expect(html).toContain('Bạn đã làm xong mọi quiz')
    expect(html).not.toContain('Bắt đầu làm bài')
  })
})
