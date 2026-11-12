import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AdminAuditStatsPage } from './AdminAuditStatsPage'

const useAuditStats = vi.fn()

vi.mock('@/features/admin/data/useAuditLogs', () => ({
  useAuditStats: () => useAuditStats(),
}))

describe('AdminAuditStatsPage', () => {
  beforeEach(() => {
    useAuditStats.mockReset()
  })

  it('hiển thị nhãn tiếng Việt cho hành động phổ biến kèm số lần', () => {
    useAuditStats.mockReturnValue({
      data: {
        totalLogs: 500,
        last24h: 42,
        byAction: { crypto_setup: 123 },
        byEntity: { user_e2e_key: 123 },
        topActors: [],
        byDay: [],
        from: '2026-10-14T00:00:00.000Z',
      },
      isLoading: false,
    })

    render(<AdminAuditStatsPage />)

    // Nhãn xuất hiện ở stat card (hint) và ở chip phân bố.
    expect(screen.getAllByText('Thiết lập khoá mã hoá').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Khoá mã hoá E2E').length).toBeGreaterThan(0)
    // Khoá gốc không còn lộ ra trong stat card.
    expect(screen.queryByText('crypto_setup')).not.toBeInTheDocument()
    expect(screen.queryByText('user_e2e_key')).not.toBeInTheDocument()
  })

  it('hiển thị khoá gốc kèm nhãn khi action chưa có bản dịch', () => {
    useAuditStats.mockReturnValue({
      data: {
        totalLogs: 1,
        last24h: 0,
        byAction: { some_new_action: 7 },
        byEntity: {},
        topActors: [],
        byDay: [],
        from: '2026-10-14T00:00:00.000Z',
      },
      isLoading: false,
    })

    render(<AdminAuditStatsPage />)

    expect(screen.getByText('some_new_action (some_new_action)')).toBeInTheDocument()
  })

  it('vẽ đủ 30 cột cho cửa sổ 30 ngày dù chỉ có 2 ngày có dữ liệu', () => {
    useAuditStats.mockReturnValue({
      data: {
        totalLogs: 474,
        last24h: 442,
        byAction: {},
        byEntity: {},
        topActors: [],
        byDay: [
          { date: '2026-11-06', count: 32 },
          { date: '2026-11-12', count: 442 },
        ],
        from: '2026-10-14T00:00:00.000Z',
      },
      isLoading: false,
    })

    render(<AdminAuditStatsPage />)

    expect(screen.getAllByTestId('audit-day-bar')).toHaveLength(30)
  })
})
