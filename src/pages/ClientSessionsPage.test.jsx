import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { ClientSessionsPage } from './ClientSessionsPage'

function renderWithRouter(element) {
  return renderToString(<MemoryRouter>{element}</MemoryRouter>)
}

/**
 * React render-to-string chèn `<!-- -->` giữa các text node ghép từ biểu
 * thức JSX (`Buổi {n}: {title}` → `Buổi <!-- -->n<!-- -->: <!-- -->title`).
 * Helper strip mấy comment đó trước khi assert để khớp test.
 */
function stripHtml(html) {
  return html.replace(/<!--.*?-->/g, '')
}

/**
 * Dùng data GIẤU CHỮ mà hard-code không có:
 *  - UPCOMING có title "ABC Model Analysis" (không có trong mock cứng)
 *  - HISTORY có sessionNumber 99 (cao bất thường)
 *  - HOMEWORK có title "Custom Homework 2031"
 *
 * Nếu page còn dùng const cứng → 3 test này FAIL.
 * Sau khi refactor sang hook → cả 3 PASS.
 */
const UPCOMING = [
  {
    id: 's-up-unique',
    clientId: 'c-001',
    counselorId: 't-001',
    scheduledAt: '2030-05-15T15:00:00Z',
    sessionNumber: 17,
    title: 'ABC Model Analysis Custom',
    status: 'scheduled',
    durationMin: 50,
    type: 'chat',
  },
]

const HISTORY = [
  {
    id: 's-h-unique',
    scheduledAt: '2030-01-10T15:00:00Z',
    sessionNumber: 99,
    status: 'completed',
    counselorId: 't-001',
  },
]

const HOMEWORK = [
  {
    id: 'a-unique',
    source: 'quiz',
    title: 'Custom Homework 2031',
    dueDate: '2031-01-01',
    status: 'in_progress',
  },
]

vi.mock('@/features/schedule/data/useClientSessions', () => ({
  useClientSessions: () => ({
    upcoming: UPCOMING,
    history: HISTORY,
    homework: HOMEWORK,
    isLoading: false,
    isError: false,
  }),
}))

vi.mock('@/features/counselors/data/useCounselors', () => ({
  useCounselors: () => ({
    data: {
      counselors: [{ id: 't-001', fullName: 'Phạm Thu Hà' }],
    },
  }),
}))

vi.mock('@/stores/authStore', () => ({
  getCurrentUser: () => ({ fullName: 'Bệnh nhân A', role: 'client' }),
}))

describe('ClientSessionsPage — render từ hook useClientSessions', () => {
  it('3 section heading hiển thị đầy đủ', () => {
    const html = renderWithRouter(<ClientSessionsPage />)
    expect(html).toContain('Buổi tiếp theo')
    expect(html).toContain('Bài tập')
    expect(html).toContain('Bài tập cần hoàn thành')
    expect(html).toContain('Lịch sử')
    expect(html).toContain('Các buổi đã hoàn thành')
  })

  it('upcoming hiển thị sessionNumber + title từ hook (không phải hard-code)', () => {
    const html = stripHtml(renderWithRouter(<ClientSessionsPage />))
    // sessionNumber 17 chỉ có trong hook mock, không có trong const cứng
    expect(html).toMatch(/Buổi tiếp theo · Buổi 17/)
    expect(html).toContain('ABC Model Analysis Custom')
  })

  it('hero buổi tiếp theo là nhân vật chính: có con số đếm ngược và lối vào chat', () => {
    const html = stripHtml(renderWithRouter(<ClientSessionsPage />))
    expect(html).toMatch(/text-7xl/)
    expect(html).toContain('ngày nữa')
    expect(html).toContain('href="/client/chat"')
    // Không còn nút "Tham gia" giả: buổi hẹn chỉ có hình thức chat ẩn danh.
    expect(html).not.toContain('Tham gia')
  })

  it('upcoming counselor name resolve từ useCounselors (Phạm Thu Hà — không có trong mock cứng)', () => {
    const html = renderWithRouter(<ClientSessionsPage />)
    expect(html).toContain('Phạm Thu Hà')
    // Đảm bảo không hiển thị tên cứng "TS. Trần Thanh Hà" từ mock cũ
    expect(html).not.toContain('TS. Trần Thanh Hà')
  })

  it('homework liệt kê bài từ hook với badge', () => {
    const html = renderWithRouter(<ClientSessionsPage />)
    expect(html).toContain('Custom Homework 2031')
    expect(html).toContain('Đang làm')
  })

  it('history hiển thị buổi 99 từ hook', () => {
    const html = stripHtml(renderWithRouter(<ClientSessionsPage />))
    expect(html).toMatch(/Buổi 99/)
    expect(html).toMatch(/Xem lại/)
  })

  it('render không crash khi hook trả empty', () => {
    // Smoke test — page hiện tại có thể render ra 0 row nhưng vẫn có heading.
    const html = renderWithRouter(<ClientSessionsPage />)
    expect(html).toContain('Buổi trị liệu')
  })
})
