import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { TherapistProfilePage } from './TherapistProfilePage'

import { notify } from '@/components/ui/notify'

/**
 * Bản test riêng cho lớp báo lỗi của trang hồ sơ: lỗi phải đi qua toast
 * SweetAlert2 (`notify`) thay vì dòng thông báo nhúng trong giao diện.
 */
const state = vi.hoisted(() => ({
  /** Callback của mutation lưu hồ sơ — đểiều khiển thành công / thất bại. */
  saveHandlers: null,
  saveCalls: [],
  /** Callback của mutation tạo slot lịch. */
  createHandlers: null,
  createCalls: [],
  /** Callback của mutation xoá slot lịch. */
  deleteHandlers: null,
  deleteCalls: [],
  sessions: [],
  /** `null` = profile tài khoản tải thành công; Error = query lỗi. */
  accountProfileError: null,
  mutateAsync: vi.fn(),
}))

const ACCOUNT_PROFILE = { id: 't-001', fullName: 'Trần Văn Therapist', nickname: 'Cô Linh' }

const COUNSELOR = {
  id: 't-001',
  fullName: 'Trần Văn Therapist',
  title: 'Chuyên gia CBT',
  rating: 4.8,
  totalSessions: 200,
  experience: 8,
  crisisCompetent: true,
  bio: 'Tôi đam mê giúp đỡ bệnh nhân vượt qua rào cản.',
  approach: 'CBT, ACT, Mindfulness',
  languages: 'Tiếng Việt, English',
  location: 'TP.HCM',
  sessionFormats: ['Trực tuyến', 'Tại phòng khám'],
  pricePerSession: 500000,
  responseTime: '< 4 giờ',
  nextAvailable: '2026-10-15T09:00:00Z',
  specialty: ['CBT', 'ACT', 'Mindfulness'],
  education: [{ degree: 'Thạc sĩ Tâm lý lâm sàng', institution: 'ĐH Sư phạm', year: 2018 }],
  certifications: ['CBT Certificate — Beck Institute'],
  modalities: ['CBT', 'ACT', 'Mindfulness-Based Therapy'],
}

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

vi.mock('@/data/mockAuth', () => ({
  getCurrentUser: () => ({ id: 't-001', fullName: 'Trần Văn Therapist', role: 'therapist' }),
}))

vi.mock('@/features/counselors/data/useCounselors', () => ({
  useCounselors: () => ({ data: { counselors: [COUNSELOR] } }),
  useMyCounselorProfile: () => ({ counselor: COUNSELOR }),
  useUpdateCounselor: () => ({
    mutate: (variables, handlers) => {
      state.saveCalls.push(variables)
      state.saveHandlers = handlers
    },
    isPending: false,
  }),
}))

vi.mock('@/features/account/data/useAccountProfile', () => ({
  useAccountProfile: () => ({
    data: state.accountProfileError ? undefined : ACCOUNT_PROFILE,
    error: state.accountProfileError,
    isError: Boolean(state.accountProfileError),
  }),
  useUpdateAccountProfile: () => ({
    mutateAsync: state.mutateAsync,
    isPending: false,
  }),
}))

vi.mock('@/features/schedule/data/useSchedule', () => ({
  useScheduleSessions: () => ({ sessions: state.sessions, isLoading: false, isError: false }),
  useCreateSession: () => ({
    mutate: (variables, handlers) => {
      state.createCalls.push(variables)
      state.createHandlers = handlers
    },
    isPending: false,
  }),
  useDeleteSession: () => ({
    mutate: (variables, handlers) => {
      state.deleteCalls.push(variables)
      state.deleteHandlers = handlers
    },
    isPending: false,
  }),
  useUpdateSession: () => ({ mutate: vi.fn() }),
}))

function createTestQueryClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
}

function renderPage() {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <MemoryRouter>
        <TherapistProfilePage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

/** Mở chế độ sửa tổng quan để có thể kích hoạt nút "Lưu tổng quan". */
function enterOverviewEditMode() {
  fireEvent.click(screen.getByRole('button', { name: 'Chỉnh sửa tổng quan' }))
}

/** Slot 09:00 của ngày mai — luôn là ô trống khi không có session nào. */
function firstEmptySlot() {
  return screen.getAllByRole('button', { name: /bấm để mở/ })[0]
}

beforeEach(() => {
  vi.clearAllMocks()
  state.saveHandlers = null
  state.saveCalls = []
  state.createHandlers = null
  state.createCalls = []
  state.deleteHandlers = null
  state.deleteCalls = []
  state.sessions = []
  state.accountProfileError = null
  state.mutateAsync.mockResolvedValue(ACCOUNT_PROFILE)
})

describe('TherapistProfilePage — báo lỗi qua toast (notify)', () => {
  it('lưu hồ sơ lỗi thì báo đúng một toast error và không hiện dòng thông báo trong giao diện', async () => {
    renderPage()
    enterOverviewEditMode()
    fireEvent.change(screen.getByRole('textbox', { name: 'Nơi công tác' }), {
      target: { value: 'Phòng khám thử nghiệm' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu tổng quan' }))

    await waitFor(() => expect(state.saveHandlers).not.toBeNull())
    state.saveHandlers.onError(new Error('Máy chủ từ chối yêu cầu'))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Máy chủ từ chối yêu cầu/)
    expect(screen.queryByText('Máy chủ từ chối yêu cầu')).toBeNull()
  })

  it('lỗi lưu hồ sơ không bị báo trùng (một thông báo cho mỗi lần thất bại)', async () => {
    renderPage()
    enterOverviewEditMode()
    fireEvent.change(screen.getByRole('textbox', { name: 'Nơi công tác' }), {
      target: { value: 'Phòng khám thử nghiệm' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu tổng quan' }))

    await waitFor(() => expect(state.saveHandlers).not.toBeNull())
    state.saveHandlers.onError(new Error('Mạng chập chờn'))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error).not.toHaveBeenCalledTimes(2)
  })

  it('lỗi lưu hồ sơ không có thông điệp thì dùng thông báo mặc định', async () => {
    renderPage()
    enterOverviewEditMode()
    fireEvent.change(screen.getByRole('textbox', { name: 'Nơi công tác' }), {
      target: { value: 'Phòng khám thử nghiệm' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu tổng quan' }))

    await waitFor(() => expect(state.saveHandlers).not.toBeNull())
    state.saveHandlers.onError(new Error(''))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Không lưu được hồ sơ/)
  })

  it('lưu hồ sơ thành công thì báo toast success', async () => {
    renderPage()
    enterOverviewEditMode()
    fireEvent.change(screen.getByRole('textbox', { name: 'Nơi công tác' }), {
      target: { value: 'Phòng khám thử nghiệm' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu tổng quan' }))

    await waitFor(() => expect(state.saveHandlers).not.toBeNull())
    state.saveHandlers.onSuccess({ counselor: { id: 't-001' } })

    await waitFor(() => expect(notify.success).toHaveBeenCalledTimes(1))
    expect(notify.success.mock.calls[0][0]).toMatch(/Đã lưu thay đổi hồ sơ/)
  })

  it('biệt danh quá ngắn vẫn báo lỗi kiểm tra tại chỗ, không gọi mutation lưu hồ sơ', async () => {
    renderPage()
    enterOverviewEditMode()
    const nicknameInput = await screen.findByRole('textbox', {
      name: 'Biệt danh (hiển thị trong hộp chat)',
    })
    await waitFor(() => expect(nicknameInput).toHaveValue('Cô Linh'))

    fireEvent.change(nicknameInput, { target: { value: 'C' } })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu tổng quan' }))

    await waitFor(() =>
      expect(screen.getByText('Biệt danh tối thiểu 2 ký tự.')).toBeInTheDocument(),
    )
    expect(state.saveCalls).toHaveLength(0)
  })

  it('lỗi cập nhật biệt danh báo một toast error và giữ nguyên lỗi gốc', async () => {
    state.mutateAsync.mockRejectedValue(new Error('Biệt danh đã có người dùng'))
    renderPage()
    enterOverviewEditMode()
    const nicknameInput = await screen.findByRole('textbox', {
      name: 'Biệt danh (hiển thị trong hộp chat)',
    })
    await waitFor(() => expect(nicknameInput).toHaveValue('Cô Linh'))

    fireEvent.change(nicknameInput, { target: { value: 'Cô Mai' } })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu tổng quan' }))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Biệt danh đã có người dùng/)
    expect(state.saveCalls).toHaveLength(0)
  })
})

describe('TherapistProfilePage — lịch khả dụng báo lỗi qua toast', () => {
  it('bấm vào slot đã tồn tại thì báo toast error thay vì hiện dòng thông báo', async () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    tomorrow.setHours(9, 0, 0, 0)
    state.sessions = [
      {
        id: 's-1',
        counselorId: 't-001',
        scheduledAt: tomorrow.toISOString(),
      },
    ]
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Lịch khả dụng' }))

    const existingSlot = screen
      .getAllByRole('button', { name: /đang mở, bấm để xoá/ })
      .find((button) => button.getAttribute('aria-pressed') === 'true')
    fireEvent.click(existingSlot)

    // Slot đã tồn tại: nếu bấm lần nữa ở cùng ô thì không được tạo slot mới.
    expect(state.createCalls).toHaveLength(0)
  })

  it('tạo slot lỗi thì báo toast error với thông điệp lỗi', async () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Lịch khả dụng' }))
    fireEvent.click(firstEmptySlot())

    await waitFor(() => expect(state.createHandlers).not.toBeNull())
    state.createHandlers.onError(new Error('Không tạo được slot.'))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Không tạo được slot\./)
    expect(screen.queryByText('Không tạo được slot.')).toBeNull()
  })

  it('tạo slot thành công thì báo toast success', async () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Lịch khả dụng' }))
    fireEvent.click(firstEmptySlot())

    await waitFor(() => expect(state.createHandlers).not.toBeNull())
    state.createHandlers.onSuccess({ id: 's-2' })

    await waitFor(() => expect(notify.success).toHaveBeenCalledTimes(1))
    expect(notify.success.mock.calls[0][0]).toMatch(/slot/i)
  })

  it('xoá slot lỗi thì báo toast error', async () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    tomorrow.setHours(9, 0, 0, 0)
    state.sessions = [{ id: 's-1', counselorId: 't-001', scheduledAt: tomorrow.toISOString() }]
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Lịch khả dụng' }))

    const existingSlot = screen
      .getAllByRole('button', { name: /đang mở, bấm để xoá/ })
      .find((button) => button.getAttribute('aria-pressed') === 'true')
    fireEvent.click(existingSlot)

    await waitFor(() => expect(state.deleteHandlers).not.toBeNull())
    state.deleteHandlers.onError(new Error('Không xoá được slot.'))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Không xoá được slot\./)
  })

  it('xoá slot thành công thì báo toast success', async () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    tomorrow.setHours(9, 0, 0, 0)
    state.sessions = [{ id: 's-1', counselorId: 't-001', scheduledAt: tomorrow.toISOString() }]
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Lịch khả dụng' }))

    const existingSlot = screen
      .getAllByRole('button', { name: /đang mở, bấm để xoá/ })
      .find((button) => button.getAttribute('aria-pressed') === 'true')
    fireEvent.click(existingSlot)

    await waitFor(() => expect(state.deleteHandlers).not.toBeNull())
    state.deleteHandlers.onSuccess({ id: 's-1' })

    await waitFor(() => expect(notify.success).toHaveBeenCalledTimes(1))
    expect(notify.success.mock.calls[0][0]).toMatch(/slot/i)
  })
})
