import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { TherapistInboxPage } from './TherapistInboxPage'

function renderWithRouter(element) {
  return renderToString(<MemoryRouter>{element}</MemoryRouter>)
}

let currentRole = 'therapist'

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
  useDeclineConnectionRequest: () => ({ mutate: () => {} }),
  explainRespondError: () => '',
}))

vi.mock('@/stores/authStore', () => ({
  getCurrentUser: () => ({ fullName: 'Supervisor', role: currentRole }),
}))

/**
 * Phase D: quyền quyết định gán bệnh nhân thuộc về giám sát viên.
 *
 * `POST /:id/accept` chặn mọi role là `therapist`
 * (`assertCounselorCannotSelfAccept`), nên nút "Chấp nhận" ở hộp thư TVV là
 * lời mời bấm vào hành động chắc chắn 403 — đã bị xoá khỏi trang, cùng modal
 * accept.
 *
 * Supervisor không còn vào trang này qua `/supervisor/inbox` (route redirect
 * sang `/supervisor/queue`), nên trang chỉ cần đúng hành vi cho TVV.
 */
describe('TherapistInboxPage — không còn tự accept', () => {
  it('KHÔNG render nút Chấp nhận cho bất kỳ role nào', () => {
    for (const role of ['therapist', 'supervisor', 'admin']) {
      currentRole = role
      const html = renderWithRouter(<TherapistInboxPage />)
      expect(html).not.toContain('Chấp nhận')
    }
  })

  it('TVV thấy nhắc "Chờ giám sát duyệt" + nút Từ chối', () => {
    currentRole = 'therapist'
    const html = renderWithRouter(<TherapistInboxPage />)
    expect(html).toContain('Chờ giám sát duyệt')
    expect(html).toContain('Từ chối')
  })

  it('supervisor/admin không thao tác được ở hộp thư TVV', () => {
    currentRole = 'supervisor'
    const html = renderWithRouter(<TherapistInboxPage />)
    expect(html).not.toContain('Chờ giám sát duyệt')
    expect(html).not.toContain('Từ chối')
  })
})
