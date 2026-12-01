import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { SupervisorThreadsPage } from './SupervisorThreadsPage'

const mocks = vi.hoisted(() => ({ mutate: vi.fn() }))
vi.mock('@/features/alerts/data/useAlerts', () => ({
  useAlerts: () => ({
    alerts: [
      {
        id: 'qa-alert',
        clientId: 'qa-client',
        title: 'Cảnh báo giả lập',
        severity: 'medium',
        status: 'pending',
      },
    ],
    isLoading: false,
  }),
  useAlertStats: () => ({ data: {} }),
  useTriageAlert: () => ({ mutate: mocks.mutate, isPending: false }),
}))
vi.mock('@/features/ai/ui/ContextAssistant', () => ({
  ContextAssistant: ({ onAccept }) => (
    <button onClick={() => onAccept('Ghi chú AI giả lập')}>Chấp nhận ghi chú AI</button>
  ),
}))

describe('Supervisor triage AI draft', () => {
  it('keeps manual review available without an inline AI panel', () => {
    render(<SupervisorThreadsPage />)
    expect(screen.queryByRole('button', { name: 'Chấp nhận ghi chú AI' })).toBeNull()
    expect(screen.getByLabelText('Ghi chú xử lý')).toHaveValue('')
    expect(mocks.mutate).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Ghi chú xử lý'), {
      target: { value: 'Chuyên gia đã kiểm tra' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Đánh dấu đã xử lý/ }))
    expect(mocks.mutate).toHaveBeenCalledWith(
      { id: 'qa-alert', status: 'resolved', resolutionNotes: 'Chuyên gia đã kiểm tra' },
      expect.anything(),
    )
  })
})
