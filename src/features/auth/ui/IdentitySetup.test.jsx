import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, vi, expect } from 'vitest'

import { IdentitySetup } from './IdentitySetup'
const mocks = vi.hoisted(() => ({
  api: vi.fn().mockResolvedValue({ saved: true }),
  invalidate: vi.fn(),
}))
vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
}))
vi.mock('@/core/http/httpClient', () => ({ apiFetch: mocks.api }))
describe('identity setup', () => {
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
