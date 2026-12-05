import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { beforeEach, describe, it, vi, expect } from 'vitest'

import { IdentitySetup } from './IdentitySetup'

import { notify } from '@/components/ui/notify'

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

const mocks = vi.hoisted(() => ({
  api: vi.fn().mockResolvedValue({ saved: true }),
  invalidate: vi.fn(),
}))
vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
}))
vi.mock('@/core/http/httpClient', () => ({ apiFetch: mocks.api }))
beforeEach(() => {
  vi.clearAllMocks()
  mocks.api.mockResolvedValue({ saved: true })
})
describe('identity setup', () => {
  it('shows a stored therapist handle with exactly one @ and submits it unchanged', async () => {
    render(<IdentitySetup user={{ nickname: 'Cô Linh', uniqueCode: '@co-linh-2m8q' }} />)
    expect(screen.getByLabelText('Mã @id duy nhất')).toHaveValue('co-linh-2m8q')
    expect(screen.getByText('(@co-linh-2m8q)')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận và tiếp tục' }))
    await waitFor(() =>
      expect(mocks.api).toHaveBeenCalledWith('/account/identity', {
        method: 'POST',
        body: { nickname: 'Cô Linh', uniqueCode: 'co-linh-2m8q' },
      }),
    )
    expect(mocks.invalidate).toHaveBeenCalledWith({ queryKey: ['auth', 'me'] })
  })

  it('normalizes a pasted handle before displaying and submitting it', async () => {
    render(<IdentitySetup user={{ nickname: 'Bông', uniqueCode: '' }} />)
    fireEvent.change(screen.getByLabelText('Mã @id duy nhất'), {
      target: { value: ' @BONG-MOI ' },
    })
    expect(screen.getByLabelText('Mã @id duy nhất')).toHaveValue('bong-moi')
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận và tiếp tục' }))
    await waitFor(() =>
      expect(mocks.api).toHaveBeenCalledWith('/account/identity', {
        method: 'POST',
        body: { nickname: 'Bông', uniqueCode: 'bong-moi' },
      }),
    )
  })

  it('keeps the form open and notifies the API error when the handle is taken', async () => {
    mocks.api.mockRejectedValueOnce(new Error('Mã @id đã được sử dụng. Hãy chọn mã khác.'))
    render(<IdentitySetup user={{ nickname: 'Bông', uniqueCode: '@bong-123' }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận và tiếp tục' }))
    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Mã @id đã được sử dụng\./)
    expect(mocks.invalidate).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Xác nhận và tiếp tục' })).toBeEnabled()
  })

  it('lets a user fill an empty identity and notifies a fallback for an empty API error', async () => {
    mocks.api.mockRejectedValueOnce(new Error(''))
    render(<IdentitySetup user={{}} />)
    expect(screen.getByText('(@ma-cua-ban)')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Biệt danh'), { target: { value: 'Mây' } })
    fireEvent.change(screen.getByLabelText('Mã @id duy nhất'), { target: { value: 'may-123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận và tiếp tục' }))
    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toBe('Không lưu được danh tính. Vui lòng thử lại.')
  })

  it('requires a nickname and unique handle and refreshes the authenticated user', async () => {
    render(<IdentitySetup user={{ nickname: 'Bông', uniqueCode: 'bong-123' }} />)
    fireEvent.change(screen.getByLabelText('Mã @id duy nhất'), { target: { value: 'bong-moi' } })
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận và tiếp tục' }))
    await waitFor(() =>
      expect(mocks.api).toHaveBeenCalledWith('/account/identity', {
        method: 'POST',
        body: { nickname: 'Bông', uniqueCode: 'bong-moi' },
      }),
    )
    expect(mocks.invalidate).toHaveBeenCalledWith({ queryKey: ['auth', 'me'] })
  })
})
