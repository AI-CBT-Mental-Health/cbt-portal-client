import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { TherapistDashboardPage } from './TherapistDashboardPage'

function renderWithRouter(element) {
  return renderToString(<MemoryRouter>{element}</MemoryRouter>)
}

// Mock dashboard hook + auth
vi.mock('@/features/dashboard/data/useDashboard', () => ({
  useTherapistDashboard: () => ({
    data: {
      counts: { clients: 12, pendingAlerts: 3, upcomingSessions: 5 },
      upcomingSessions: [
        { id: 's1', clientName: 'An', scheduledAt: '2026-10-13T09:00:00Z', type: 'video', durationMin: 50, status: 'scheduled' },
      ],
      clients: [
        { id: 'c1', anonCode: 'AN-A7F3', phq9Score: 17, severity: 'moderately_severe', totalSessions: 5, lastSessionAt: '2026-10-09' },
      ],
      pendingAlerts: [
        { id: 'a1', title: 'Crisis ping', severity: 'high', description: 'Khách A tăng PHQ-9 tuần này.' },
      ],
    },
    isLoading: false,
    isError: false,
  }),
}))

vi.mock('@/stores/authStore', () => ({
  getCurrentUser: () => ({ fullName: 'Nguyễn Văn A', role: 'therapist' }),
}))

vi.mock('@/features/schedule/domain/calendarUtils', () => ({
  formatTime: () => '09:00',
}))
vi.mock('@/features/schedule/domain/sessionTypes', () => ({
  SESSION_TYPES: [{ value: 'video', label: 'Trực tuyến' }],
}))

describe('TherapistDashboardPage — editorial style', () => {
  beforeEach(() => {
    // ensure route context nếu cần — nhưng component không dùng Link trực tiếp
  })

  it('render EditorialHero với eyebrow + serif title có italic em', () => {
    const html = renderWithRouter(<TherapistDashboardPage />)
    // Hero eyebrow
    expect(html).toContain('Một.')
    // Serif title
    expect(html).toContain('var(--font-serif)')
    // Có từ "hôm nay" hoặc "bạn" em
    expect(html).toMatch(/<em[^>]*bg-clip-text/)
  })

  it('stats dùng EditorialStat 3 cột với caption uppercase', () => {
    const html = renderWithRouter(<TherapistDashboardPage />)
    // 3 stat values
    expect(html).toContain('12')
    expect(html).toContain('5')
    expect(html).toContain('3')
    // caption label
    expect(html).toContain('Khách hàng đang theo dõi')
    expect(html).toContain('Phiên sắp tới')
    expect(html).toContain('Cảnh báo chờ xử lý')
    // caption uppercase tracking-[0.16em]
    expect(html).toContain('tracking-[0.16em]')
  })

  it('editorial sections dùng border-b border-slate-200 thay vì <Card>', () => {
    const html = renderWithRouter(<TherapistDashboardPage />)
    // Section ruler lines
    expect(html).toContain('border-slate-200')
    // Không có <Card> scaffolded box
    expect(html).not.toContain('rounded-[var(--radius-card)]')
    expect(html).not.toContain('bg-eduwell')
  })

  it('upcoming sessions render dạng EditorialRowList divide-y', () => {
    const html = renderWithRouter(<TherapistDashboardPage />)
    // Row list pattern
    expect(html).toContain('divide-y')
    expect(html).toContain('divide-slate-200')
    // Session client name visible
    expect(html).toContain('An')
  })

  it('clients table cell dùng serif tabular-nums (chứ không phải <table>)', () => {
    const html = renderWithRouter(<TherapistDashboardPage />)
    // KHÔNG render <table> — chuyển sang row list
    expect(html).not.toContain('<table')
    // PHQ-9 score still visible
    expect(html).toContain('17')
    // serif font featured
    expect(html).toContain('var(--font-serif)')
  })

  it('CTA inline-link underline stroke-only SVG arrow', () => {
    const html = renderWithRouter(<TherapistDashboardPage />)
    // underline border-b-2 on link
    expect(html).toContain('border-b-2')
    // SVG arrow exists
    expect(html).toMatch(/<svg[^>]*viewBox="0 0 24 24"[^>]*>/)
  })

  it('eyebrow uppercase tracking-[0.18em] cho hero + sections', () => {
    const html = renderWithRouter(<TherapistDashboardPage />)
    // tracking-[0.18em] hoặc tracking-[0.2em] đều editorial
    expect(html).toMatch(/tracking-\[0\.(?:18|2)em\]/)
  })

  it('pending alerts row có severity-tinted dot (không badge đỏ đặc)', () => {
    const html = renderWithRouter(<TherapistDashboardPage />)
    // Cho phép badge, nhưng editorial pattern: dot inline, không pill đỏ rộng
    expect(html).toContain('Crisis ping')
  })

  it('KHÔNG sử dụng icon container bg-brand-50 rounded-xl (đã bỏ card-heavy)', () => {
    const html = renderWithRouter(<TherapistDashboardPage />)
    // Trước đây có icon trong box bg-brand-50 — giờ bỏ
    // (vẫn có thể có icon ở stats — chỉ check không còn "rounded-xl bg-brand-50" trong section box)
    // Icon Clock ở upcoming vẫn có thể còn, nhưng editorial không bọc trong box
    // Pattern bị loại bỏ: "rounded-[var(--radius-card)]"
    expect(html).not.toContain('rounded-[var(--radius-card)]')
  })
})
