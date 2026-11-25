import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { RequestConnectionModal } from './RequestConnectionModal'

const mutateAsync = vi.fn()

let pendingRequests = []
let currentUser = { id: 'c-001', fullName: 'Nguyễn An', role: 'client' }

vi.mock('@/features/connection-requests/data/useConnectionRequests', () => ({
  filterPending: (list) => (list ?? []).filter((r) => r?.status === 'pending'),
  explainCreateError: () => 'Không thể gửi yêu cầu, vui lòng thử lại.',
  useMyConnectionRequests: () => ({ data: { requests: pendingRequests } }),
  useCreateConnectionRequest: () => ({ mutateAsync, isPending: false }),
}))

vi.mock('@/stores/authStore', () => ({
  getCurrentUser: () => currentUser,
}))

const COUNSELOR = {
  id: 'seed-t-006',
  fullName: 'ThS. Đặng Văn Tú',
  title: 'Thạc sĩ Giáo dục đặc biệt',
  specialty: ['Tuổi teen', 'Hỗ trợ gia đình', 'Cộng đồng'],
}

function renderSheet(props = {}) {
  return render(
    <MemoryRouter>
      <RequestConnectionModal open counselor={COUNSELOR} onClose={() => {}} {...props} />
    </MemoryRouter>,
  )
}

afterEach(() => {
  pendingRequests = []
  currentUser = { id: 'c-001', fullName: 'Nguyễn An', role: 'client' }
  mutateAsync.mockReset()
})

describe('RequestConnectionModal — chỉ gửi nguyện vọng, không gửi thông tin', () => {
  it('không còn ô lời nhắn hay khung giờ, chỉ một CTA gửi', () => {
    renderSheet()

    expect(screen.getByRole('button', { name: /Gửi yêu cầu/i })).toBeInTheDocument()
    expect(document.querySelector('textarea')).toBeNull()
    expect(document.querySelector('input[type="datetime-local"]')).toBeNull()
    expect(screen.queryByText(/Lời nhắn/i)).toBeNull()
    expect(screen.queryByText(/Khung giờ mong muốn/i)).toBeNull()
  })

  it('nói rõ giám sát viên là người duyệt hoặc đề xuất tham vấn viên khác', () => {
    renderSheet()

    expect(screen.getByText(/Yêu cầu được gửi tới/, { exact: false })).toHaveTextContent(
      /đề xuất một tham vấn viên phù hợp hơn/i,
    )
  })

  it('nhắc kiểm tra chuyên môn trước khi gửi yêu cầu', () => {
    renderSheet()
    expect(screen.getByText(/Kiểm tra chuyên môn trước khi kết nối/)).toBeInTheDocument()
    expect(screen.getByText(/Tuổi teen · Hỗ trợ gia đình · Cộng đồng/)).toBeInTheDocument()
    expect(screen.getByText(/khác chuyên môn/)).toBeInTheDocument()
  })

  it('hiển thị hạn mức còn lại theo số yêu cầu đang chờ', () => {
    pendingRequests = [{ id: 'r1', status: 'pending' }]
    renderSheet()

    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuenow', '1')
    expect(screen.getByText(/Bạn còn/)).toBeInTheDocument()
  })

  it('khoá CTA khi đã đạt giới hạn 3 yêu cầu đang chờ', () => {
    pendingRequests = [
      { id: 'r1', status: 'pending' },
      { id: 'r2', status: 'pending' },
      { id: 'r3', status: 'pending' },
    ]
    renderSheet()

    expect(screen.getByRole('button', { name: /Gửi yêu cầu/i })).toBeDisabled()
    expect(screen.getByText(/Bạn đã đạt giới hạn/)).toBeInTheDocument()
  })

  it('gửi chỉ counselorId rồi chuyển sang màn hình xác nhận', async () => {
    mutateAsync.mockResolvedValue({ id: 'r-new' })
    renderSheet()

    fireEvent.click(screen.getByRole('button', { name: /Gửi yêu cầu/i }))

    await waitFor(() => expect(screen.getByText(/Yêu cầu đã được gửi/i)).toBeInTheDocument())
    expect(mutateAsync).toHaveBeenCalledWith({ counselorId: 'seed-t-006' })
    expect(screen.getByRole('button', { name: /^Xong$/i })).toBeInTheDocument()
  })

  it('hiện lỗi thân thiện khi gửi thất bại', async () => {
    mutateAsync.mockRejectedValue(new Error('boom'))
    renderSheet()

    fireEvent.click(screen.getByRole('button', { name: /Gửi yêu cầu/i }))

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(/Không thể gửi yêu cầu/i),
    )
  })

  it('chặn tài khoản không phải bệnh nhân', () => {
    currentUser = { id: 't-001', fullName: 'TVV', role: 'therapist' }
    renderSheet()

    expect(screen.getByText(/chỉ dành cho tài khoản bệnh nhân/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Gửi yêu cầu/i })).toBeNull()
  })
})
