import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { TherapistInboxPage } from './TherapistInboxPage'

function renderWithRouter(element) {
  return renderToString(<MemoryRouter>{element}</MemoryRouter>)
}

let currentRole = 'supervisor'

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    MemoryRouter: actual.MemoryRouter,
    useNavigate: () => () => {},
    useParams: () => ({}),
  }
})

vi.mock('@/features/connection-requests/data/useConnectionRequests', () => ({
  useCounselorInbox: ({ status } = {}) => ({
    requests:
      status === 'history'
        ? []
        : [
            {
              id: 'r1',
              status: 'pending',
              clientId: 'c-001',
              clientName: 'Trần Văn A',
              createdAt: '2026-10-13T09:00:00Z',
              message: 'Tôi cần được hỗ trợ.',
            },
          ],
    isLoading: false,
    isError: false,
    refetch: () => {},
  }),
  useAcceptConnectionRequest: () => ({ mutate: () => {} }),
  useDeclineConnectionRequest: () => ({ mutate: () => {} }),
  explainRespondError: () => '',
}))

vi.mock('@/stores/authStore', () => ({
  getCurrentUser: () => ({ fullName: 'Supervisor', role: currentRole }),
}))

/**
 * Supervisor vào `/supervisor/inbox` chỉ để GIÁM SÁT.
 *
 * `POST /:id/accept` chặn mọi role không phải counselor của request
 * (`assertCounselorCannotSelfAccept` + `assertCanRespond`), nên nút
 * Chấp nhận/Từ chối ở đây luôn trả 403. Hiển thị nút = mời người dùng bấm
 * vào một hành động chắc chắn thất bại.
 */
describe('TherapistInboxPage — supervisor read-only', () => {
  it('KHÔNG hiện nút Chấp nhận / Từ chối cho supervisor', () => {
    currentRole = 'supervisor'
    const html = renderWithRouter(<TherapistInboxPage />)
    expect(html).not.toContain('Chấp nhận')
    expect(html).not.toContain('Từ chối')
  })

  it('hiện chỉ dẫn xử lý ở trang duyệt', () => {
    currentRole = 'supervisor'
    const html = renderWithRouter(<TherapistInboxPage />)
    expect(html).toContain('/supervisor/review')
  })

  it('therapist vẫn thấy nút Từ chối (được phép decline)', () => {
    currentRole = 'therapist'
    const html = renderWithRouter(<TherapistInboxPage />)
    expect(html).toContain('Từ chối')
  })
})
