import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { SupervisorDashboardPage } from './SupervisorDashboardPage'

vi.mock('@/features/dashboard/data/useDashboard', () => ({
  useSupervisorDashboard: vi.fn(),
}))

import { useSupervisorDashboard } from '@/features/dashboard/data/useDashboard'

const FULL = {
  totals: { clients: 120, counselors: 9 },
  alerts: { pending: 4, highSeverity: 2 },
  sessions: { inRange: 30, byStatus: { completed: 20, scheduled: 10 } },
  clientSeverity: { minimal: 10, mild: 5, moderate: 3, 'moderately-severe': 1, severe: 1 },
  counselorsNeedingSupervision: 9,
}

function render() {
  return renderToString(
    <MemoryRouter>
      <SupervisorDashboardPage />
    </MemoryRouter>,
  )
}

describe('SupervisorDashboardPage', () => {
  beforeEach(() => vi.mocked(useSupervisorDashboard).mockReset())

  it('puts pending crisis alerts first and links to triage', () => {
    vi.mocked(useSupervisorDashboard).mockReturnValue({
      data: FULL,
      isLoading: false,
      isError: false,
    })
    const html = render()
    const tile = html.indexOf('data-testid="pending-alerts-tile"')
    expect(tile).toBeGreaterThan(-1)
    expect(tile).toBeLessThan(html.indexOf('data-testid="severity-distribution"'))
    expect(html).toContain('href="/supervisor/threads"')
    expect(html).toContain('Mở triage')
    // High-severity alerts turn the protagonist tile rose.
    expect(html).toMatch(/data-testid="pending-alerts-tile"[^>]*bg-rose-50/)
  })

  it('renders the severity distribution with counts and percentages', () => {
    vi.mocked(useSupervisorDashboard).mockReturnValue({
      data: FULL,
      isLoading: false,
      isError: false,
    })
    const html = render()
    expect(html).toContain('20 lượt đánh giá')
    expect(html).toContain('data-slot="chart"')
    expect(html).toContain('Xem số liệu chi tiết')
    expect(html).toContain('Hoàn thành')
  })

  it('shows a calm state when nothing is pending', () => {
    vi.mocked(useSupervisorDashboard).mockReturnValue({
      data: { ...FULL, alerts: { pending: 0, highSeverity: 0 }, clientSeverity: {} },
      isLoading: false,
      isError: false,
    })
    const html = render()
    expect(html).toContain('Không có cảnh báo nào đang chờ.')
    expect(html).not.toMatch(/data-testid="pending-alerts-tile"[^>]*bg-rose-50/)
    expect(html).toContain('Chưa có đánh giá mức độ nào trong hệ thống.')
  })

  it('surfaces a load error', () => {
    vi.mocked(useSupervisorDashboard).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
    })
    expect(render()).toContain('Không tải được dữ liệu giám sát.')
  })
})
