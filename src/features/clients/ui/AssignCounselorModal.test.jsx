import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AssignCounselorModal } from './AssignCounselorModal'

import { notify } from '@/components/ui/notify'

const claimMutateAsync = vi.fn()
const reassignMutateAsync = vi.fn()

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

vi.mock('@/features/clients/data/useClaimClient', () => ({
  useClaimClient: () => ({ mutateAsync: claimMutateAsync, isPending: false }),
  useReassignClient: () => ({ mutateAsync: reassignMutateAsync, isPending: false }),
}))

const CLIENT = {
  id: 'cl-001',
  nickname: 'Bông',
  uniqueCode: '@bong-7x3k',
  fullName: 'Nguyễn Văn A',
}

const COUNSELOR_A = { id: 'c-001', fullName: 'ThS. Trần Minh' }
const COUNSELOR_B = { id: 'c-002', fullName: 'BS. Lê Hoa' }

function renderModal(props = {}) {
  const onClose = props.onClose ?? vi.fn()
  const result = render(
    <AssignCounselorModal
      open
      onClose={onClose}
      client={CLIENT}
      mode="claim"
      {...props}
    />,
  )
  return { ...result, onClose }
}

beforeEach(() => {
  notify.success.mockClear()
  notify.error.mockClear()
})

afterEach(() => {
  claimMutateAsync.mockReset()
  reassignMutateAsync.mockReset()
})

describe('AssignCounselorModal — báo cáo qua toast SweetAlert2', () => {
  it('mode claim: gán counselor thành công thì toast success + đóng drawer', async () => {
    claimMutateAsync.mockResolvedValue({ clientId: CLIENT.id, assignedCounselorId: 'c-001' })
    const { onClose } = renderModal({ mode: 'claim' })

    fireEvent.click(screen.getByRole('button', { name: /Xác nhận gán/i }))

    await waitFor(() => expect(notify.success).toHaveBeenCalledTimes(1))
    const [message, options] = notify.success.mock.calls[0]
    expect(message).toMatch(/Đã gán/i)
    expect(options?.description).toMatch(/Bông \(@bong-7x3k\)/)
    expect(options?.description).toMatch(/yêu cầu kết nối đang chờ đã được huỷ/i)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('mode reassign: chuyển counselor thành công thì toast success + đóng drawer', async () => {
    reassignMutateAsync.mockResolvedValue({ clientId: CLIENT.id, changed: true })
    const { onClose } = renderModal({
      mode: 'reassign',
      availableCounselors: [COUNSELOR_A, COUNSELOR_B],
      currentCounselor: COUNSELOR_B,
    })

    fireEvent.click(screen.getByRole('button', { name: /Xác nhận chuyển/i }))

    await waitFor(() => expect(notify.success).toHaveBeenCalledTimes(1))
    const [message, options] = notify.success.mock.calls[0]
    expect(message).toMatch(/Đã chuyển/i)
    expect(options?.description).toMatch(/Bông \(@bong-7x3k\)/)
    expect(reassignMutateAsync).toHaveBeenCalledWith({
      clientId: CLIENT.id,
      counselorId: COUNSELOR_A.id,
    })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('mode unassign: gỡ counselor thành công thì toast success + đóng drawer', async () => {
    reassignMutateAsync.mockResolvedValue({ clientId: CLIENT.id, changed: true })
    const { onClose } = renderModal({
      mode: 'unassign',
      currentCounselor: COUNSELOR_A,
    })

    fireEvent.click(screen.getByRole('button', { name: /Xác nhận gỡ/i }))

    await waitFor(() => expect(notify.success).toHaveBeenCalledTimes(1))
    const [message, options] = notify.success.mock.calls[0]
    expect(message).toMatch(/Đã gỡ counselor/i)
    expect(options?.description).toMatch(/Bông \(@bong-7x3k\)/)
    expect(options?.description).toMatch(/Bệnh nhân chờ/i)
    expect(reassignMutateAsync).toHaveBeenCalledWith({
      clientId: CLIENT.id,
      counselorId: null,
    })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('không còn panel thành công tự dựng trong drawer', async () => {
    claimMutateAsync.mockResolvedValue({ clientId: CLIENT.id })
    renderModal({ mode: 'claim' })

    fireEvent.click(screen.getByRole('button', { name: /Xác nhận gán/i }))

    await waitFor(() => expect(notify.success).toHaveBeenCalledTimes(1))
    // Panel thành công cũ có nút "Đóng" dạng text; drawer chỉ có nút aria-label.
    expect(screen.queryByText(/^Đóng$/i)).toBeNull()
    expect(screen.queryByText(/Client sẽ xuất hiện trong pool/i)).toBeNull()
  })

  it('lỗi: toast error, không đóng drawer và vẫn hiện form', async () => {
    claimMutateAsync.mockRejectedValue(new Error('Bạn không có quyền gán counselor.'))
    const { onClose } = renderModal({ mode: 'claim' })

    fireEvent.click(screen.getByRole('button', { name: /Xác nhận gán/i }))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/không có quyền gán counselor/i)
    expect(notify.success).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
    // Không còn khối báo lỗi tự dựng trong form.
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('button', { name: /Xác nhận gán/i })).toBeInTheDocument()
  })

  it('lỗi không kèm message: dùng thông báo mặc định', async () => {
    claimMutateAsync.mockRejectedValue(new Error(''))
    renderModal({ mode: 'claim' })

    fireEvent.click(screen.getByRole('button', { name: /Xác nhận gán/i }))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Thao tác thất bại, vui lòng thử lại/i)
  })

  it('reassign mà chưa chọn counselor thì toast error và không gọi API', async () => {
    const { onClose } = renderModal({
      mode: 'reassign',
      availableCounselors: [COUNSELOR_B],
      currentCounselor: COUNSELOR_B,
    })

    fireEvent.click(screen.getByRole('button', { name: /Xác nhận chuyển/i }))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Vui lòng chọn counselor mới/i)
    expect(reassignMutateAsync).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('giữ cảnh báo huỷ yêu cầu kết nối đang chờ và ghi audit log', () => {
    renderModal({ mode: 'claim' })

    expect(screen.getByText(/Mọi/i)).toHaveTextContent(/yêu cầu kết nối đang chờ/i)
    expect(screen.getByText(/audit log/i)).toBeInTheDocument()
  })

  it('hiển thị tên hiển thị của bệnh nhân theo biệt danh + mã định danh', () => {
    renderModal({ mode: 'claim' })
    expect(screen.getAllByText(/Bông \(@bong-7x3k\)/).length).toBeGreaterThan(0)
  })
})
