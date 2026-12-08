import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ClientCounselorsPage } from './ClientCounselorsPage'

const mocks = vi.hoisted(() => ({ result: {}, connections: { requests: [] }, refetch: vi.fn() }))
vi.mock('@/features/counselors/data/useCounselors', () => ({
  useAiCounselorRecommendations: () => ({ ...mocks.result, refetch: mocks.refetch }),
  useRankedCounselors: () => ({ ...mocks.result, refetch: mocks.refetch }),
  useCounselorFallback: () => ({ data: { counselors: [] } }),
}))
vi.mock('@/features/connection-requests/data/useConnectionRequests', () => ({
  useMyConnectionRequests: () => ({ data: mocks.connections }),
}))
vi.mock('@/features/ai/data/useAi', () => ({ useAiMatching: () => ({}) }))
vi.mock('@/features/chat/ui/SupervisorChatCard', () => ({ SupervisorChatCard: () => null }))
const profile = (id) => ({
  id,
  fullName: `Chuyên gia ${id}`,
  specialty: ['Lo âu'],
  pricePerSession: 500000,
  aiExplanation: `Lý do AI dành riêng cho ${id}`,
})
const renderPage = () =>
  render(
    <MemoryRouter>
      <ClientCounselorsPage />
    </MemoryRouter>,
  )
beforeEach(() => {
  mocks.connections = { requests: [] }
  mocks.result = {
    data: {
      status: 'ready',
      counselors: [profile('1'), profile('2'), profile('3')],
      otherCounselors: [{ ...profile('4'), specialty: ['Gia đình'] }],
      specialtyNeeded: ['Lo âu'],
    },
  }
})

describe('Client counselor AI recommendations', () => {
  it('shows the approved connection and message action', () => {
    mocks.connections = {
      assignedCounselorId: '1',
      requests: [{ id: 'r', counselorId: '1', counselorName: 'Cô Linh', status: 'approved' }],
    }
    renderPage()
    expect(screen.getByRole('region', { name: 'Tham vấn viên đang đồng hành' })).toHaveTextContent(
      'Cô Linh',
    )
    expect(screen.getByRole('link', { name: 'Mở tin nhắn' })).toHaveAttribute(
      'href',
      '/client/chat',
    )
  })
  it('shows supervisor suggestions with a decision link', () => {
    mocks.connections = {
      requests: [
        {
          id: 'r',
          counselorId: '1',
          counselorName: 'Cô Linh',
          status: 'awaiting_client',
          reviewNote: 'Phù hợp mục tiêu của bạn',
        },
      ],
    }
    renderPage()
    expect(screen.getByRole('region', { name: 'Đề xuất từ giám sát viên' })).toHaveTextContent(
      'Phù hợp mục tiêu của bạn',
    )
    expect(screen.getByRole('link', { name: 'Xem đề xuất và phản hồi' })).toHaveAttribute(
      'href',
      '/client/my-requests',
    )
  })
  it('shows three recommendations and AI explanation for each', () => {
    renderPage()
    expect(
      screen.getByRole('heading', { name: '3 chuyên gia phù hợp nhất do AI đề xuất' }),
    ).toBeInTheDocument()
    for (const id of ['1', '2', '3'])
      expect(screen.getByText(`Lý do AI dành riêng cho ${id}`)).toBeInTheDocument()
    expect(screen.getByText(/Chuyên môn: Gia đình/)).toBeInTheDocument()
    expect(screen.getByText(/Không thuộc gợi ý của AI/)).toBeInTheDocument()
  })
  it('keeps fallback counselors in one continuous list', () => {
    mocks.result.data.otherCounselors = Array.from({ length: 7 }, (_, index) =>
      profile(`fallback-${index + 1}`),
    )
    renderPage()

    const fallbackSection = screen.getByRole('region', { name: 'Chuyên gia ngoài gợi ý AI' })
    expect(fallbackSection.querySelectorAll('ol')).toHaveLength(1)
    expect(fallbackSection.querySelectorAll('[data-testid="counselor-row"]')).toHaveLength(7)
  })
  it.each([
    ['ai_unavailable', 'AI hiện không hoạt động'],
    ['no_match', 'Chưa có chuyên gia phù hợp'],
    ['intake_required', 'Bạn cần hoàn tất đánh giá ban đầu'],
  ])('clearly explains %s', (status, title) => {
    mocks.result.data = { status, counselors: [], otherCounselors: [] }
    renderPage()
    expect(screen.getByText(title)).toBeInTheDocument()
    expect(screen.queryByText(/do AI đề xuất/)).not.toBeInTheDocument()
  })
  it('distinguishes transport failure from no match', () => {
    mocks.result = { isError: true }
    renderPage()
    expect(screen.getByText('Không tải được kết quả gợi ý')).toBeInTheDocument()
    expect(screen.queryByText('Chưa có chuyên gia phù hợp')).not.toBeInTheDocument()
  })
  it('shows only therapist nickname and initials without identity code', () => {
    mocks.result.data.counselors = [
      { ...profile('1'), nickname: 'Cô Linh', fullName: 'Tên thật (@ABC123)' },
    ]
    renderPage()
    expect(screen.getByRole('heading', { name: 'Cô Linh' })).toBeInTheDocument()
    expect(screen.getByText('CL')).toBeInTheDocument()
    expect(screen.queryByText(/ABC123|Tên thật/)).not.toBeInTheDocument()
  })

  it('retries when AI is unavailable', () => {
    mocks.result.data = { status: 'ai_unavailable', counselors: [], otherCounselors: [] }
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại gợi ý AI' }))
    expect(mocks.refetch).toHaveBeenCalled()
  })
  it('allows at most three comparisons and supports removing selections', () => {
    renderPage()
    const toggles = screen.getAllByRole('button', { name: 'Chọn để so sánh' })
    toggles.forEach((button) => fireEvent.click(button))
    expect(screen.getByText('Đã chọn 3/3')).toBeInTheDocument()
    fireEvent.click(toggles[0])
    expect(screen.getByText('Đã chọn 2/3')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Xoá hết' }))
    expect(screen.queryByText(/Đã chọn/)).not.toBeInTheDocument()
  })
  it('shows loading while AI chooses counselors', () => {
    mocks.result = { isLoading: true }
    renderPage()
    expect(screen.getByText(/AI đang chọn/)).toBeInTheDocument()
  })
})
