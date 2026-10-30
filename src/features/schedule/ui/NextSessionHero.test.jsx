import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { NextSessionHero } from './NextSessionHero'

const NOW = new Date(2026, 9, 30, 12, 0, 0).getTime()
const HOUR = 3_600_000

const render = (props) =>
  renderToString(
    <MemoryRouter>
      <NextSessionHero counselorName="Phạm Thu Hà" now={NOW} {...props} />
    </MemoryRouter>,
  ).replace(/<!--.*?-->/g, '')

const session = (offsetMs, extra = {}) => ({
  id: 's1',
  title: 'Phân tích mô hình ABC',
  sessionNumber: 4,
  durationMin: 50,
  scheduledAt: new Date(NOW + offsetMs).toISOString(),
  ...extra,
})

describe('NextSessionHero', () => {
  it('không có buổi nào thì mời tìm tham vấn viên', () => {
    const html = render({ session: null })
    expect(html).toContain('Chưa có buổi hẹn sắp tới')
    expect(html).toContain('href="/client/counselors"')
    expect(html).not.toContain('text-7xl')
  })

  it('hiện tên buổi, số buổi, tham vấn viên và thời lượng', () => {
    const html = render({ session: session(3 * HOUR) })
    expect(html).toContain('Buổi tiếp theo · Buổi 4')
    expect(html).toContain('Phân tích mô hình ABC')
    expect(html).toContain('với Phạm Thu Hà')
    expect(html).toContain('50 phút')
  })

  it('đếm ngược bằng giờ khi còn dưới một ngày, màu cảnh báo nhẹ', () => {
    const html = render({ session: session(3 * HOUR) })
    expect(html).toMatch(/text-7xl[^"]*text-amber-600[^>]*>3</)
    expect(html).toContain('giờ nữa')
  })

  it('đếm ngược bằng ngày khi còn xa', () => {
    const html = render({ session: session(72 * HOUR) })
    expect(html).toMatch(/text-7xl[^>]*>3</)
    expect(html).toContain('ngày nữa')
  })

  it('đã đến giờ thì báo "Đến giờ" thay cho con số', () => {
    const html = render({ session: session(-5 * 60_000) })
    expect(html).toContain('Đến giờ')
    expect(html).toContain('role="status"')
    expect(html).not.toContain('text-7xl')
  })

  it('lối vào là hộp thư chat, không phải link video', () => {
    const html = render({ session: session(HOUR) })
    expect(html).toContain('href="/client/chat"')
    expect(html).toContain('Vào hộp thư chat')
  })

  it('thiếu tiêu đề và số buổi thì dùng giá trị mặc định', () => {
    const html = render({ session: session(HOUR, { title: '', sessionNumber: undefined }) })
    expect(html).toContain('Buổi trị liệu')
    expect(html).not.toContain('· Buổi')
  })

  it('scheduledAt hỏng thì vẫn render, không có số đếm ngược', () => {
    const html = render({ session: session(HOUR, { scheduledAt: 'hỏng' }) })
    expect(html).toContain('Phân tích mô hình ABC')
    expect(html).not.toContain('text-7xl')
  })
})
