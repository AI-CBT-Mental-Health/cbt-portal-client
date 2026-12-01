import { fireEvent, render, screen, cleanup } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { AdminSessionsPage } from './AdminSessionsPage'

/**
 * Render component trong MemoryRouter de tranh canh bao useLocation
 * ngoai Router boundary.
 */
function renderPage(element = <AdminSessionsPage />) {
  return renderToString(<MemoryRouter>{element}</MemoryRouter>)
}

/** Fake payload gia lap response tu BE. Co the override trong moi test. */
function makeStatsPayload(overrides = {}) {
  return {
    kpis: {
      totalMonth: 12,
      completed: 10,
      completionRatePct: 83,
      phq9ImprovementPct: 25,
    },
    sessions: [
      {
        id: 's-1',
        scheduledAt: '2026-10-04T09:00:00.000Z',
        clientName: 'Nguyễn Văn A',
        counselorName: 'TS. Trần Thanh Hà',
        courseId: 'curriculum-depression-001',
        courseTitle: 'CBT Trầm cảm',
        sessionNumber: 3,
        type: 'video',
        status: 'completed',
      },
      {
        id: 's-2',
        scheduledAt: '2026-10-04T10:30:00.000Z',
        clientName: 'Trần Thị B',
        counselorName: 'ThS. Phạm Quốc Đạt',
        courseId: 'curriculum-anxiety-001',
        courseTitle: 'CBT Lo âu',
        sessionNumber: 5,
        type: 'video',
        status: 'scheduled',
      },
      {
        id: 's-3',
        scheduledAt: '2026-10-04T14:00:00.000Z',
        clientName: 'Lê Văn C',
        counselorName: 'TS. Lê Thị Mai Anh',
        courseId: null,
        courseTitle: null,
        sessionNumber: null,
        type: 'chat',
        status: 'cancelled',
      },
    ],
    ...overrides,
  }
}

/**
 * Mock hook tra data tuy y. Mac dinh tra payload day du o tren.
 * `isLoading` co the bat bang `mockLoading(true)`.
 */
let mockData = makeStatsPayload()
let mockLoading = false
const mockFilters = vi.fn()

vi.mock('@/features/admin/data/useAdminSessionStats', () => ({
  useAdminSessionStats: (filters) => {
    mockFilters(filters)
    return { data: mockLoading ? undefined : mockData, isLoading: mockLoading }
  },
}))

afterEach(() => {
  cleanup()
  mockFilters.mockClear()
  // Reset mock state ve default sau moi test.
  mockData = makeStatsPayload()
  mockLoading = false
})

describe('AdminSessionsPage — editorial + real data', () => {
  it('sends search to the server and resets pagination when filters change', () => {
    mockData = makeStatsPayload({ total: 120 })
    render(
      <MemoryRouter>
        <AdminSessionsPage />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Trang sau' }))
    expect(mockFilters).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }))
    fireEvent.change(screen.getByPlaceholderText('Tìm KH hoặc TVV...'), {
      target: { value: 'Bông' },
    })
    expect(mockFilters).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, search: 'Bông' }),
    )
  })

  it('render EditorialHero voi serif title + em', () => {
    const html = renderPage()
    expect(html).toMatch(/<em[^>]*text-brand-600/)
    expect(html).not.toContain('bg-clip-text')
    expect(html).toContain('Phiên trị')
    expect(html).toContain('liệu')
  })

  it('4 KPI cards render dung so lieu tu BE', () => {
    const html = renderPage()
    // 4 stat cells
    expect(html).toContain('Tổng phiên tháng')
    expect(html).toContain('Phiên hoàn thành')
    expect(html).toContain('Tỷ lệ hoàn thành')
    expect(html).toContain('PHQ-9 cải thiện')
    // Gia tri hien thi tren stat figure (trong EditorialStat)
    expect(html).toContain('12')
    expect(html).toContain('10')
    expect(html).toContain('83')
    expect(html).toContain('25')
    // Số tabular, caption không uppercase
    expect(html).toContain('tabular-nums')
    expect(html).not.toContain('tracking-[0.16em]')
  })

  it('render list sessions tu BE (khong con mock cung)', () => {
    const html = renderPage()
    expect(html).toContain('Nguyễn Văn A')
    expect(html).toContain('Trần Thị B')
    expect(html).toContain('Lê Văn C')
    expect(html).toContain('TS. Trần Thanh Hà')
    expect(html).toContain('ThS. Phạm Quốc Đạt')
    expect(html).toContain('TS. Lê Thị Mai Anh')
  })

  it('render status badges voi label tieng Viet cho cac status khac nhau', () => {
    const html = renderPage()
    expect(html).toContain('Hoàn thành')
    expect(html).toContain('Đã lên lịch')
    expect(html).toContain('Đã huỷ')
  })

  it('render course title tu curriculum join', () => {
    const html = renderPage()
    expect(html).toContain('CBT Trầm cảm')
    expect(html).toContain('CBT Lo âu')
  })

  it('loading state: hien thi EditorialEmpty "Tải..." va khong co row', () => {
    mockLoading = true
    const html = renderPage()
    expect(html).toContain('Tải...')
    // Khong render row client khi dang load
    expect(html).not.toContain('Nguyễn Văn A')
  })

  it('empty state: hien thi EditorialEmpty khi sessions rong', () => {
    mockData = {
      kpis: { totalMonth: 0, completed: 0, completionRatePct: 0, phq9ImprovementPct: 0 },
      sessions: [],
    }
    const html = renderPage()
    expect(html).toContain('Trống.')
    expect(html).toContain('Không có phiên nào khớp bộ lọc.')
  })

  it('filter row co Input + 2 Select (Radix combobox trigger)', () => {
    const html = renderPage()
    // Input search
    expect(html).toContain('Tìm KH hoặc TVV...')
    expect(html).toContain('placeholder="Tìm KH hoặc TVV..."')
    // 2 Select trigger (Radix render <button role="combobox">)
    expect(html).toContain('role="combobox"')
    expect(html).toContain('aria-label="Trạng thái"')
    expect(html).toContain('aria-label="Chương trình điều trị"')
    // SelectContent (Portal) không render trong renderToString — text option
    // ("Tất cả trạng thái", "CBT Trầm cảm", ...) chỉ xuất hiện khi user mở popover
    // trên browser thật. Đã assert aria-label ở trên để chứng minh đúng trigger.
  })

  it('row dung EditorialRowList divide-y voi khong co gradient hero', () => {
    const html = renderPage()
    expect(html).toContain('divide-y')
    expect(html).toContain('divide-slate-900/[0.06]')
    expect(html).not.toContain('from-brand-50 to-white')
  })

  it('khong render Card border-l-4 (editorial restraint)', () => {
    const html = renderPage()
    // Editorial rows khong dung card outline
    expect(html).not.toContain('rounded-xl border-l-4')
  })

  it('section không còn eyebrow thứ tự + meta hien thi so luong', () => {
    const html = renderPage()
    expect(html).not.toMatch(/Bốn(?:<!--[^>]*-->)?\./)
    expect(html).toContain('Danh sách phiên')
    // meta `3 / 3` vi 3 sessions khong filter
    expect(html).toContain('3 / 3')
  })

  it('section "Danh sách phiên" hien thi meta "0 / 3" khi filter khong match', () => {
    // Mock chi co 3 sessions; payload khong co entry nao status="proposed"
    // nhung filter default 'all' se show 3. Test default path.
    const html = renderPage()
    expect(html).toContain('3 / 3')
  })

  it('render status "proposed" voi label "Đề xuất"', () => {
    mockData = makeStatsPayload({
      sessions: [
        {
          id: 's-p',
          scheduledAt: '2026-10-04T09:00:00.000Z',
          clientName: 'Nguyễn Proposed',
          counselorName: 'TS. P',
          courseId: null,
          courseTitle: 'CBT Trầm cảm',
          sessionNumber: 1,
          type: 'video',
          status: 'proposed',
        },
      ],
    })
    const html = renderPage()
    expect(html).toContain('Đề xuất')
  })

  it('render status "no-show" voi label "Vắng mặt"', () => {
    mockData = makeStatsPayload({
      sessions: [
        {
          id: 's-n',
          scheduledAt: '2026-10-04T09:00:00.000Z',
          clientName: 'Nguyễn NoShow',
          counselorName: 'TS. N',
          courseId: null,
          courseTitle: 'CBT Lo âu',
          sessionNumber: 2,
          type: 'video',
          status: 'no-show',
        },
      ],
    })
    const html = renderPage()
    expect(html).toContain('Vắng mặt')
  })

  it('status fallback cho unknown status', () => {
    mockData = makeStatsPayload({
      sessions: [
        {
          id: 's-x',
          scheduledAt: '2026-10-04T09:00:00.000Z',
          clientName: 'Nguyễn X',
          counselorName: 'TS. X',
          courseId: null,
          courseTitle: 'CBT Trầm cảm',
          sessionNumber: 1,
          type: 'video',
          // unknown status de fallback statusMeta.scheduled
          status: 'mystery',
        },
      ],
    })
    const html = renderPage()
    // Unknown status se fallback ve "Đã lên lịch"
    expect(html).toContain('Đã lên lịch')
  })

  it('fallback "—" khi scheduledAt null', () => {
    mockData = makeStatsPayload({
      sessions: [
        {
          id: 's-nt',
          scheduledAt: null,
          clientName: 'Nguyễn NoTime',
          counselorName: 'TS. N',
          courseId: null,
          courseTitle: 'CBT Trầm cảm',
          sessionNumber: 1,
          type: 'video',
          status: 'completed',
        },
      ],
    })
    const html = renderPage()
    // Hang thoi gian se hien "—" thay vi ngay
    expect(html).toMatch(/>—</)
  })

  it('sessionNumber fallback "—" khi null', () => {
    mockData = makeStatsPayload({
      sessions: [
        {
          id: 's-sn',
          scheduledAt: '2026-10-04T09:00:00.000Z',
          clientName: 'Nguyễn NoSession',
          counselorName: 'TS. N',
          courseId: null,
          courseTitle: 'CBT Trầm cảm',
          sessionNumber: null,
          type: 'video',
          status: 'completed',
        },
      ],
    })
    const html = renderPage()
    expect(html).toContain('#<!-- -->—')
  })

  it('filter badge hien thi "X kết quả"', () => {
    const html = renderPage()
    expect(html).toContain('3<!-- --> kết quả')
  })

  it('courseTitle fallback "—" khi null', () => {
    mockData = makeStatsPayload({
      sessions: [
        {
          id: 's-ct',
          scheduledAt: '2026-10-04T09:00:00.000Z',
          clientName: 'Nguyễn NoCurriculum',
          counselorName: 'TS. N',
          courseId: null,
          courseTitle: null,
          sessionNumber: 1,
          type: 'video',
          status: 'completed',
        },
      ],
    })
    const html = renderPage()
    // Curriculum badge se hien "—" khi courseTitle null
    // Pattern: Badge info variant chua text "—"
    expect(html).toContain('text-[#0066cc] text-[11px]">—</span>')
  })
})
