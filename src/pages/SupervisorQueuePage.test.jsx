import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { SupervisorQueuePage } from './SupervisorQueuePage'

function renderWithRouter(element) {
  return renderToString(<MemoryRouter>{element}</MemoryRouter>)
}

/** Ghi lại tham số từng lần gọi hook để assert cờ `enabled` của tab. */
const queueCalls = []

vi.mock('@/features/connection-requests/data/useConnectionRequests', () => ({
  useSupervisorReviewQueue: (options = {}) => {
    queueCalls.push(options)
    const { status } = options
    const requests =
      status === 'pending'
        ? [
            {
              id: 'cr-1',
              clientId: 'c-001',
              clientName: 'Trần Văn A',
              counselorId: 't-1',
              counselorName: 'BS. Nguyễn B',
              status: 'pending',
              origin: 'client',
              createdAt: '2026-10-13T09:00:00Z',
              intake: {
                phq9Score: 18,
                phq9Severity: 'moderately-severe',
                phq9Crisis: true,
                gad7Score: 12,
                broadGoal: 'Giảm lo âu khi đi làm',
                ageGroup: '25-34',
              },
            },
          ]
        : []
    return {
      requests,
      isLoading: false,
      isError: false,
      refetch: () => {},
      fetchNextPage: () => {},
      hasNextPage: false,
      isFetchingNextPage: false,
    }
  },
  useSupervisorApprove: () => ({ mutateAsync: async () => {}, isPending: false }),
  useSupervisorReject: () => ({ mutateAsync: async () => {}, isPending: false }),
  explainReviewError: () => '',
}))

vi.mock('@/features/counselors/data/useCounselors', () => ({
  useCounselors: () => ({
    data: {
      counselors: [
        {
          id: 't-2',
          fullName: 'BS. Nguyễn C',
          specialty: ['Lo âu'],
          experience: 8,
          certifications: ['CBT nâng cao'],
          bio: 'Kinh nghiệm hỗ trợ lo âu',
        },
      ],
    },
  }),
  useRankedCounselors: () => ({
    data: { counselors: [{ id: 't-2', reasons: ['Chuyên môn khớp nhu cầu'] }] },
  }),
}))

vi.mock('@/app/providers/toastStore', () => ({
  useToastStore: (selector) => selector({ push: () => {} }),
}))

/**
 * Hàng đợi là nơi DUY NHẤT supervisor xử lý yêu cầu kết nối.
 *
 * Trước đây việc này nằm rải ở `/review` (nút thật) và `/inbox` (nút trả 403)
 * — cùng bảng `connection_requests`, cùng dữ liệu, hai bộ nhãn. Test này giữ
 * cho trang gộp không quay lại trạng thái đó:
 *  - Chỉ 2 tab (việc phải làm / tra cứu lịch sử), không có tab thứ ba trùng.
 *  - Tab "Tất cả" không gọi API khi chưa mở (lịch sử dài).
 *  - Hồ sơ intake hiện ngay trên row để quyết định trên cơ sở lâm sàng.
 */
describe('SupervisorQueuePage — hàng đợi gộp', () => {
  it('render 2 tab: Chờ duyệt + Tất cả', () => {
    queueCalls.length = 0
    const html = renderWithRouter(<SupervisorQueuePage />)
    expect(html).toContain('Chờ duyệt')
    expect(html).toContain('Tất cả')
    // Nhãn "Đã xử lý" cũ đã bỏ — chỉ còn một nguồn sự thật cho lịch sử.
    expect(html).not.toContain('Đã xử lý (')
  })

  it('tab Tất cả chỉ tải khi được mở', () => {
    queueCalls.length = 0
    renderWithRouter(<SupervisorQueuePage />)
    const allCall = queueCalls.find((c) => c.status === 'all')
    expect(allCall).toBeTruthy()
    expect(allCall.enabled).toBe(false)
    // Tab pending luôn tải — đây là việc chính của trang.
    expect(queueCalls.some((c) => c.status === 'pending')).toBe(true)
  })

  it('hiện hồ sơ intake (PHQ-9 / GAD-7 / mục tiêu) cho từng yêu cầu', () => {
    const html = renderWithRouter(<SupervisorQueuePage />)
    expect(html).toContain('Trần Văn A')
    expect(html).toContain('PHQ-9')
    expect(html).toContain('GAD-7')
    expect(html).toContain('Cờ khủng hoảng')
    expect(html).toContain('Giảm lo âu khi đi làm')
  })

  it('có đủ 3 hành động duyệt trên row đang chờ', () => {
    const html = renderWithRouter(<SupervisorQueuePage />)
    expect(html).toContain('Duyệt')
    expect(html).toContain('Đề xuất bác sĩ khác')
    expect(html).toContain('Từ chối')
  })

  it('không nhắc tới route cũ /review hay /inbox', () => {
    const html = renderWithRouter(<SupervisorQueuePage />)
    expect(html).not.toContain('/supervisor/review')
    expect(html).not.toContain('/supervisor/inbox')
  })
})
