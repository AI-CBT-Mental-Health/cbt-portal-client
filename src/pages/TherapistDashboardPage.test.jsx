import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { TherapistDashboardPage } from './TherapistDashboardPage'

function renderWithRouter(element) {
  return renderToString(<MemoryRouter>{element}</MemoryRouter>)
}

const mockDashboard = vi.hoisted(() => ({
  value: {
    data: {
      counts: { clients: 12, pendingAlerts: 3, upcomingSessions: 5 },
      upcomingSessions: [
        {
          id: 's1',
          clientName: 'An',
          scheduledAt: '2026-10-13T09:00:00Z',
          type: 'chat',
          durationMin: 50,
          status: 'scheduled',
        },
      ],
      clients: [
        {
          id: 'c1',
          anonCode: 'AN-A7F3',
          phq9Score: 17,
          severity: 'moderately_severe',
          totalSessions: 5,
          lastSessionAt: '2026-10-09',
        },
      ],
      pendingAlerts: [
        {
          id: 'a1',
          title: 'Crisis ping',
          severity: 'high',
          description: 'Khách A tăng PHQ-9 tuần này.',
        },
      ],
    },
    isLoading: false,
    isError: false,
  },
}))

vi.mock('@/features/dashboard/data/useDashboard', () => ({
  useTherapistDashboard: () => mockDashboard.value,
}))

vi.mock('@/stores/authStore', () => ({
  getCurrentUser: () => ({ fullName: 'Nguyễn Văn A', role: 'therapist' }),
}))

vi.mock('@/features/schedule/domain/calendarUtils', () => ({
  formatTime: () => '09:00',
}))
vi.mock('@/features/schedule/domain/sessionTypes', () => ({
  SESSION_TYPES: [{ value: 'chat', label: 'Chat ẩn danh' }],
}))

describe('TherapistDashboardPage — Apple HIG', () => {
  it('có không gian chuyên môn và lối vào quản lý chương trình', () => {
    const html = renderWithRouter(<TherapistDashboardPage />)
    expect(html).toContain('Không gian chuyên môn')
    expect(html).toContain('Quản lý chương trình')
    expect(html).toContain('href="/therapist/courses?tab=personal"')
    expect(html).toContain('care-dashboard')
  })

  it('nhân vật chính: tile buổi hẹn kế tiếp đứng đầu, kèm nút mở lịch', () => {
    const html = renderWithRouter(<TherapistDashboardPage />)
    expect(html).toContain('Buổi hẹn tiếp theo')
    expect(html).toContain('09:00')
    expect(html).toContain('Chat ẩn danh')
    expect(html).toContain(' · 50 phút')
    expect(html).toContain('href="/therapist/schedule?date=2026-10-13&amp;view=day&amp;sessionId=')
    expect(html.indexOf('Buổi hẹn tiếp theo')).toBeLessThan(
      html.indexOf('Khách hàng đang theo dõi'),
    )
  })

  it('tile cảnh báo tô màu rose khi có cảnh báo đang chờ', () => {
    const html = renderWithRouter(<TherapistDashboardPage />)
    expect(html).toContain('Cảnh báo chờ xử lý')
    expect(html).toContain('bg-rose-50')
    expect(html).toContain('Crisis ping')
  })

  it('số liệu phụ là tile tabular-nums', () => {
    const html = renderWithRouter(<TherapistDashboardPage />)
    expect(html).toContain('Khách hàng đang theo dõi')
    expect(html).toContain('Phiên sắp tới')
    expect(html).toContain('tabular-nums')
    expect(html).toContain('cbt-surface')
  })

  it('danh sách dùng inset grouped list hairline, không dùng <table>', () => {
    const html = renderWithRouter(<TherapistDashboardPage />)
    expect(html).toContain('divide-slate-900/[0.06]')
    expect(html).not.toContain('<table')
    expect(html).toContain('AN-A7F3')
    expect(html).toContain('17')
  })

  it('không dùng eyebrow uppercase tracking rộng', () => {
    const html = renderWithRouter(<TherapistDashboardPage />)
    expect(html).not.toMatch(/tracking-\[0\.(?:16|18|2)em\]/)
    expect(html).not.toContain('uppercase')
  })

  it('hành động là shadcn Button (tinted capsule) bọc Link', () => {
    const html = renderWithRouter(<TherapistDashboardPage />)
    expect(html).toMatch(/<a[^>]*bg-brand-600\/10[^>]*href="\/therapist\/schedule\?date=/)
    expect(html).not.toMatch(/<button[^>]*>Mở lịch hẹn/)
    expect(html).toContain('Tạo gợi ý AI')
  })

  it('hiện callout lỗi khi tải thất bại', () => {
    const prev = mockDashboard.value
    mockDashboard.value = { data: null, isLoading: false, isError: true }
    const html = renderWithRouter(<TherapistDashboardPage />)
    mockDashboard.value = prev
    expect(html).toContain('Lỗi tải dữ liệu')
  })
})
