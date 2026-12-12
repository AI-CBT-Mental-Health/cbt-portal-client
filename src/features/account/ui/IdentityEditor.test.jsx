import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { notify } from '@/components/ui/notify'

import { IdentityEditor } from './IdentityEditor'

const state = vi.hoisted(() => ({
  profile: {
    nickname: 'Bông',
    uniqueCode: '@bong-7x3k',
    nicknameChangeAvailableAt: null,
    uniqueCodeChangeAvailableAt: null,
  },
  mutateAsync: vi.fn(),
  isPending: false,
}))

vi.mock('../data/useAccountProfile', () => ({
  useAccountProfile: () => ({ data: state.profile }),
  useUpdateAccountProfile: () => ({
    mutateAsync: state.mutateAsync,
    isPending: state.isPending,
  }),
}))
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

function show() {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <IdentityEditor />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  state.profile = {
    nickname: 'Bông',
    uniqueCode: '@bong-7x3k',
    nicknameChangeAvailableAt: null,
    uniqueCodeChangeAvailableAt: null,
  }
  state.isPending = false
})

describe('sửa danh tính — báo cáo qua toast SweetAlert2', () => {
  it('lưu thành công thì toast success, không còn dòng thông báo trong giao diện', async () => {
    state.mutateAsync.mockResolvedValue(state.profile)
    show()
    fireEvent.change(screen.getByLabelText(/Biệt danh/), { target: { value: 'Bông mới' } })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu danh tính' }))
    await waitFor(() => expect(notify.success).toHaveBeenCalledTimes(1))
    expect(notify.success.mock.calls[0][0]).toMatch(/danh tính/i)
    expect(screen.queryByText('Đã lưu danh tính.')).toBeNull()
  })

  it('lưu lỗi thì toast error với thông điệp lỗi', async () => {
    state.mutateAsync.mockRejectedValue(new Error('Không thể lưu danh tính'))
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Lưu danh tính' }))
    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Không thể lưu danh tính/)
    expect(screen.queryByText('Không thể lưu danh tính.')).toBeNull()
  })

  it('lỗi không kèm thông điệp thì dùng thông báo mặc định', async () => {
    state.mutateAsync.mockRejectedValue(new Error(''))
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Lưu danh tính' }))
    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Không lưu được danh tính/)
  })

  it('giữ ràng buộc đổi tên trong giao diện', async () => {
    state.profile = {
      ...state.profile,
      nicknameChangeAvailableAt: '2999-01-01T00:00:00Z',
    }
    show()
    expect(screen.getByLabelText(/Biệt danh/)).toBeDisabled()
    expect(screen.getByText(/Có thể đổi từ/)).toBeInTheDocument()
  })
})
