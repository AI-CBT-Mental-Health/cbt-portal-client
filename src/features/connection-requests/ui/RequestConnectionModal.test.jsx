import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { RequestConnectionModal } from './RequestConnectionModal'

import { notify } from '@/components/ui/notify'

const mutateAsync = vi.fn()

let pendingRequests = []
let currentUser = { id: 'c-001', fullName: 'Nguyễn An', role: 'client' }
let currentIntake = { versionId: 'iv-current' }

vi.mock('@/components/ui/notify', () => ({
  notify: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    promise: vi.fn(),
    dismiss: vi.fn(),
  },
}))

vi.mock('@/features/connection-requests/data/useConnectionRequests', () => ({
  filterPending: (list) => (list ?? []).filter((r) => r?.status === 'pending'),
  explainCreateError: () => 'Không thể gửi yêu cầu, vui lòng thử lại.',
  useMyConnectionRequests: () => ({ data: { requests: pendingRequests } }),
  useCreateConnectionRequest: () => ({ mutateAsync, isPending: false }),
}))

vi.mock('@/features/intake/data/useIntake', () => ({
  useMyIntake: () => ({ data: { intake: currentIntake } }),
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

beforeEach(() => {
  notify.success.mockClear()
  notify.error.mockClear()
})

afterEach(() => {
  pendingRequests = []
  currentUser = { id: 'c-001', fullName: 'Nguyễn An', role: 'client' }
  currentIntake = { versionId: 'iv-current' }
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

  it('gửi chỉ counselorId rồi báo thành công qua toast SweetAlert2 và đóng drawer', async () => {
    mutateAsync.mockResolvedValue({ id: 'r-new' })
    const onClose = vi.fn()
    renderSheet({ onClose })

    fireEvent.click(screen.getByRole('button', { name: /Gửi yêu cầu/i }))

    await waitFor(() => expect(notify.success).toHaveBeenCalledTimes(1))
    expect(mutateAsync).toHaveBeenCalledWith({
      counselorId: 'seed-t-006',
      recommendationRunId: undefined,
      intakeVersionId: 'iv-current',
    })

    const [message, options] = notify.success.mock.calls[0]
    expect(message).toMatch(/Yêu cầu đã được gửi/i)
    expect(options?.description).toMatch(/giám sát viên sẽ xem hồ sơ/i)
    expect(options?.description).toMatch(/Đặng Văn Tú/)
    expect(options?.description).toMatch(/Yêu cầu kết nối/i)

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('gửi kèm recommendationRunId của lượt gợi ý AI đã dẫn tới lựa chọn này', async () => {
    mutateAsync.mockResolvedValue({ id: 'r-new' })
    renderSheet({ recommendationRunId: 'run-42' })

    fireEvent.click(screen.getByRole('button', { name: /Gửi yêu cầu/i }))

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1))
    expect(mutateAsync).toHaveBeenCalledWith({
      counselorId: 'seed-t-006',
      recommendationRunId: 'run-42',
      intakeVersionId: 'iv-current',
    })
  })

  it('không còn panel thành công tự dựng trong drawer', async () => {
    mutateAsync.mockResolvedValue({ id: 'r-new' })
    renderSheet()

    fireEvent.click(screen.getByRole('button', { name: /Gửi yêu cầu/i }))

    await waitFor(() => expect(notify.success).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole('button', { name: /^Xong$/i })).toBeNull()
    expect(screen.queryByText(/Yêu cầu đã được gửi$/i)).toBeNull()
  })

  it('hiện lỗi thân thiện qua toast khi gửi thất bại', async () => {
    mutateAsync.mockRejectedValue(new Error('boom'))
    const onClose = vi.fn()
    renderSheet({ onClose })

    fireEvent.click(screen.getByRole('button', { name: /Gửi yêu cầu/i }))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Không thể gửi yêu cầu/i)
    expect(notify.success).not.toHaveBeenCalled()
    // Lỗi thì không đóng drawer — người dùng còn thấy form để thử lại.
    expect(onClose).not.toHaveBeenCalled()
    // Không còn khối báo lỗi tự dựng trong form.
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('báo lỗi qua toast khi người dùng không đủ điều kiện gửi', async () => {
    pendingRequests = [{ id: 'r1', counselorId: COUNSELOR.id, status: 'pending' }]
    renderSheet()

    expect(screen.getByRole('button', { name: /Gửi yêu cầu/i })).toBeDisabled()
    expect(notify.error).not.toHaveBeenCalled()
  })

  it('không gửi khi chưa có phiên bản đánh giá hiện tại để đối chiếu', () => {
    currentIntake = null
    renderSheet()

    expect(screen.getByRole('button', { name: /Gửi yêu cầu/i })).toBeDisabled()
  })

  it('chặn tài khoản không phải bệnh nhân', () => {
    currentUser = { id: 't-001', fullName: 'TVV', role: 'therapist' }
    renderSheet()

    expect(screen.getByText(/chỉ dành cho tài khoản bệnh nhân/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Gửi yêu cầu/i })).toBeNull()
  })
})
