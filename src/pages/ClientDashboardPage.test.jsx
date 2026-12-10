import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ClientDashboardPage } from './ClientDashboardPage'

const dashboardState = { data: undefined, isLoading: false }

vi.mock('@/features/dashboard/data/useDashboard', () => ({
  useClientDashboard: () => dashboardState,
}))
vi.mock('@/features/chat/data/useChatSocket', () => ({
  useChatThreads: () => ({ threads: [] }),
  useCreateThread: () => ({ mutate: vi.fn(), isPending: false }),
}))
const scheduleState = vi.hoisted(() => ({ empty: false }))
vi.mock('@/features/schedule/data/useSchedule', () => ({
  useScheduleSessions: () => ({
    sessions: scheduleState.empty
      ? []
      : [
          {
            id: 's1',
            title: 'Buổi tham vấn tuần 3',
            scheduledAt: '2999-05-15T15:00:00Z',
            durationMin: 50,
            status: 'scheduled',
          },
        ],
  }),
}))
vi.mock('@/features/connection-requests/ui/ConnectionRequestsBanner', () => ({
  ConnectionRequestsBanner: () => null,
}))
vi.mock('@/stores/authStore', () => ({
  getCurrentUser: () => ({ fullName: 'Nguyễn Văn An' }),
}))

function render() {
  return renderToString(
    <MemoryRouter>
      <ClientDashboardPage />
    </MemoryRouter>,
  )
}

describe('ClientDashboardPage — không gian trị liệu', () => {
  beforeEach(() => {
    dashboardState.data = { counselor: null, phq9History: [], counts: { moodLogs: 0 } }
    dashboardState.isLoading = false
    scheduleState.empty = false
  })

  it('chưa có lịch hẹn thì hiển thị lối tìm người đồng hành', () => {
    scheduleState.empty = true
    const html = render()
    expect(html).toContain('Chưa có buổi hẹn nào sắp tới.')
    expect(html).toContain('Kết nối để được đồng hành theo nhu cầu của bạn.')
  })

  it('đưa hành trình và thẻ thực hành lên trang chủ', () => {
    const html = render()
    expect(html).toContain('Tiếp tục hành trình của bạn')
    expect(html).toContain('Một chút thực hành, mỗi ngày')
    expect(html).toContain('Chương trình của tôi')
    expect(html).toContain('care-dashboard')
  })

  it('không hiển thị hộp trợ lý AI trong nội dung trang', () => {
    expect(render()).not.toContain('Bản tin cá nhân cùng AI')
  })

  it('chào bằng tên cuối của người dùng', () => {
    const html = render()
    expect(html).toMatch(/<h1[^>]*>[^<]*, <!-- -->An<\/h1>|<h1[^>]*>.*An<\/h1>/s)
  })

  it('dùng bề mặt nhóm .cbt-surface, không còn gạch chân kiểu cũ', () => {
    const html = render()
    expect(html).toContain('cbt-surface')
    expect(html).not.toContain('border-b-2 border-slate-900')
    expect(html).not.toContain('<style>')
  })

  it('chưa có tham vấn viên → mời tìm tham vấn viên', () => {
    const html = render()
    expect(html).toContain('Tìm tham vấn viên')
    expect(html).toContain('href="/client/counselors"')
  })

  it('có tham vấn viên → hiện tên và nút chat', () => {
    dashboardState.data = {
      counselor: { id: 'c1', title: 'ThS.', fullName: 'Phạm Thu Hà', specialty: 'CBT' },
      phq9History: [],
      counts: { moodLogs: 0 },
    }
    const html = render()
    expect(html).toContain('Phạm Thu Hà')
    expect(html).toContain('Bắt đầu chat')
  })

  it('nguy hiểm tức thì trong đánh giá gần nhất → hiện khối hỗ trợ khủng hoảng với số 111 và 115', () => {
    dashboardState.data = {
      counselor: null,
      intake: { immediateDanger: true, riskLevel: 'high' },
      counts: { moodLogs: 0 },
    }
    const html = render()
    expect(html).toContain('href="tel:111"')
    expect(html).toContain('href="tel:115"')
  })

  it('rủi ro cao trong đánh giá gần nhất → hiện khối khủng hoảng', () => {
    dashboardState.data = {
      counselor: null,
      intake: { immediateDanger: false, riskLevel: 'high' },
      counts: { moodLogs: 0 },
    }
    expect(render()).toContain('href="tel:111"')
  })

  it('không có nguy hiểm tức thì → không hiện khối khủng hoảng', () => {
    dashboardState.data = {
      counselor: null,
      intake: { immediateDanger: false, riskLevel: 'low' },
      counts: { moodLogs: 0 },
    }
    expect(render()).not.toContain('href="tel:111"')
  })

  it('liệt kê phím tắt dạng danh sách có ngữ nghĩa', () => {
    const html = render()
    expect(html).toContain('href="/client/mood"')
    expect(html).toContain('href="/client/exercises"')
    expect(html).toMatch(/<ul[^>]*role="list"/)
  })

  it('hiện tile nhật ký khi có mood log, ẩn khi không có', () => {
    expect(render()).not.toContain('Nhật ký tâm trạng</div>')
    dashboardState.data = { counselor: null, phq9History: [], counts: { moodLogs: 12 } }
    const html = render()
    expect(html).toContain('Mở nhật ký')
    expect(html).toContain('12')
  })

  it('hiện phiên sắp tới với thời lượng', () => {
    const html = render().replace(/<!--.*?-->/g, '')
    expect(html).toContain('Buổi tham vấn tuần 3')
    expect(html).toContain('50 phút')
  })
})
