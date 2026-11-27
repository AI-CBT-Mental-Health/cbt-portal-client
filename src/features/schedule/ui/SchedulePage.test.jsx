import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { SchedulePage } from './SchedulePage'

function renderWithRouter(element) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  return renderToString(
    <QueryClientProvider client={client}>
      <MemoryRouter>{element}</MemoryRouter>
    </QueryClientProvider>,
  )
}

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    MemoryRouter: actual.MemoryRouter,
    useNavigate: () => () => {},
    useParams: () => ({}),
  }
})

vi.mock('@/features/schedule/data/useSchedule', () => ({
  useScheduleSessions: () => ({
    sessions: [
      {
        id: 's1',
        scheduledAt: '2026-10-12T09:00:00Z',
        durationMin: 50,
        status: 'scheduled',
        clientId: 'c1',
      },
      {
        id: 's2',
        scheduledAt: '2026-10-12T14:00:00Z',
        durationMin: 50,
        status: 'completed',
        clientId: 'c2',
      },
    ],
    isLoading: false,
  }),
  useUpdateSession: () => ({ mutate: () => {} }),
  useDeleteSession: () => ({ mutate: () => {} }),
  useCreateSession: () => ({ mutate: () => {} }),
  useRecurringRules: () => ({ data: { recurringRules: [] } }),
}))

vi.mock('@/app/providers/toastStore', () => ({
  useToastStore: () => () => () => {},
}))

vi.mock('@dnd-kit/core', () => ({
  DndContext: ({ children }) => <div>{children}</div>,
  useSensor: () => ({}),
  useSensors: () => [],
  PointerSensor: function () {},
  closestCenter: () => 0,
  useDraggable: () => ({ attributes: {}, listeners: {}, setNodeRef: () => {} }),
  useDroppable: () => ({ setNodeRef: () => {} }),
  useDroppableArea: () => ({}),
  // Không có drag nào đang diễn ra → click vào ô trống được phép mở form tạo.
  useDndContext: () => ({ active: null }),
}))

vi.mock('@/features/schedule/domain/conflictDetector', () => ({
  detectConflicts: () => [],
}))

describe('SchedulePage — Apple Calendar layout (lịch là nhân vật chính)', () => {
  it('tiêu đề large title "Lịch hẹn" + dòng tóm tắt thay cho hàng 4 số liệu', () => {
    const html = renderWithRouter(<SchedulePage />)
    expect(html).toContain('Lịch hẹn')
    expect(html).toContain('1 sắp tới · 1 đã hoàn thành')
    expect(html).not.toContain('Premium')
  })

  it('khoảng thời gian hiện là tiêu đề lớn của lịch', () => {
    const html = renderWithRouter(<SchedulePage />)
    expect(html).toMatch(/<h2[^>]*tabular-nums/)
  })

  it('chuyển view bằng segmented control, đang ở "Tuần"', () => {
    const html = renderWithRouter(<SchedulePage />)
    expect(html).toContain('bg-slate-900/[0.05]')
    expect(html).toMatch(/aria-pressed="true"[^>]*>Tuần</)
  })

  it('lưới lịch nằm trên một bề mặt cbt-surface, có vùng cuộn', () => {
    const html = renderWithRouter(<SchedulePage />)
    expect(html).toContain('cbt-surface')
    expect(html).toContain('overflow-auto')
    expect(html).not.toContain('scrollbar-hide')
  })

  it('xuất ICS là nút tinted của shadcn Button', () => {
    const html = renderWithRouter(<SchedulePage />)
    expect(html).toContain('Xuất ICS')
    expect(html).toContain('bg-brand-600/10')
  })

  it('không còn dấu vết thiết kế cũ (gradient, viền kẻ slate-200)', () => {
    const html = renderWithRouter(<SchedulePage />)
    expect(html).not.toContain('bg-eduwell')
    expect(html).not.toContain('border-slate-200')
  })
})
