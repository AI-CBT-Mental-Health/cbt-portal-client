import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { CurriculumRoadmap } from './CurriculumRoadmap'

const sessions = [
  { number: 1, title: 'Làm quen CBT', objectives: ['Hiểu mô hình ABC'] },
  {
    number: 2,
    title: 'Nhận diện suy nghĩ tự động',
    objectives: ['Ghi nhật ký suy nghĩ', 'Gọi tên cảm xúc'],
  },
  { number: 3, title: 'Tái cấu trúc nhận thức', objectives: [] },
  { number: 4, title: 'Kế hoạch duy trì', objectives: ['Phòng ngừa tái phát'] },
]

const curriculum = {
  title: 'Chương trình CBT cho trầm cảm',
  shortTitle: 'CBT-D',
  sessions,
  techniques: ['Ghi nhật ký', 'Thử nghiệm hành vi'],
}

const render = (progress, cur = curriculum) =>
  renderToString(<CurriculumRoadmap curriculum={cur} progress={progress} />).replace(
    /<!--.*?-->/g,
    '',
  )

describe('CurriculumRoadmap', () => {
  it('buổi hiện tại là nhân vật chính: tên, mục tiêu và số buổi lớn', () => {
    const html = render(25)
    expect(html).toContain('Buổi hiện tại')
    expect(html).toMatch(/<h3[^>]*>Nhận diện suy nghĩ tự động<\/h3>/)
    expect(html).toContain('Ghi nhật ký suy nghĩ')
    expect(html).toContain('Gọi tên cảm xúc')
    expect(html).toMatch(/text-7xl[^>]*>2</)
    expect(html).toContain('trên 4 buổi')
  })

  it('thanh tiến độ chia theo buổi và có nhãn đọc được', () => {
    const html = render(50)
    expect(html).toContain('aria-label="Đã hoàn thành 2 trên 4 buổi (50%)"')
    expect(html.match(/bg-brand-600'?"?\s/g) ?? []).toBeDefined()
    expect((html.match(/h-1\.5 flex-1/g) ?? []).length).toBe(4)
  })

  it('đánh dấu đúng buổi hiện tại bằng aria-current', () => {
    const html = render(25)
    expect((html.match(/aria-current="step"/g) ?? []).length).toBe(1)
    expect(html).toMatch(/aria-current="step"[\s\S]*?Buổi 2: Nhận diện suy nghĩ tự động/)
    expect(html).toContain('Hiện tại')
  })

  it('đủ 100% thì báo hoàn thành và không còn buổi hiện tại', () => {
    const html = render(100)
    expect(html).toContain('Bạn đã đi hết lộ trình')
    expect(html).toContain('buổi đã học')
    expect(html).not.toContain('aria-current="step"')
  })

  it('chưa học gì thì buổi 1 là buổi hiện tại', () => {
    const html = render(0)
    expect(html).toMatch(/<h3[^>]*>Làm quen CBT<\/h3>/)
    expect(html).toMatch(/text-7xl[^>]*>1</)
  })

  it('buổi không có mục tiêu thì không render danh sách rỗng', () => {
    const html = render(50)
    expect(html).toMatch(/<h3[^>]*>Tái cấu trúc nhận thức<\/h3>/)
    expect(html).not.toMatch(/<ul[^>]*>\s*<\/ul>/)
  })

  it('liệt kê kỹ thuật trên một dòng', () => {
    const html = render(25)
    expect(html).toContain('Ghi nhật ký · Thử nghiệm hành vi')
  })

  it('chương trình chưa có buổi nào thì báo rõ, không crash', () => {
    const html = render(0, { ...curriculum, sessions: [], techniques: [] })
    expect(html).toContain('Chương trình này chưa có buổi nào')
    expect(html).not.toContain('text-7xl')
  })

  it('không truyền onOpenSession thì không có nút học/ôn', () => {
    const html = render(50)
    expect(html).not.toContain('Ôn lại')
    expect(html).not.toMatch(/<button/)
  })

  it('có onOpenSession: buổi đã học có "Ôn lại" + badge, buổi hiện tại có "Học", buổi sau thì không', () => {
    const reviews = [
      { sessionNumber: 1, dueAt: '2000-01-01T00:00:00Z', retrievability: 0.6, isDue: true },
    ]
    const html = renderToString(
      <CurriculumRoadmap
        curriculum={curriculum}
        progress={50}
        reviews={reviews}
        onOpenSession={() => {}}
      />,
    ).replace(/<!--.*?-->/g, '')
    expect((html.match(/>Ôn lại</g) ?? []).length).toBe(2)
    expect((html.match(/>Học</g) ?? []).length).toBe(1)
    expect(html).toContain('Đến lúc ôn lại')
    expect(html).toContain('nhớ 60%')
    expect(html).toContain('Chưa ôn')
    expect(html).not.toContain(' buổi 4</span>')
  })

  it('tiêu đề article trỏ đúng bằng aria-labelledby', () => {
    const html = render(25)
    const labelledby = html.match(/aria-labelledby="([^"]+)"/)?.[1]
    expect(labelledby).toBeTruthy()
    expect(html).toContain(`id="${labelledby}"`)
  })
})
