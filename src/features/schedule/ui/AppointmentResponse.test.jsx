import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, it, expect, vi } from 'vitest'
import { AppointmentResponse } from './AppointmentResponse'
const { api } = vi.hoisted(() => ({ api: vi.fn().mockResolvedValue({}) }))
vi.mock('@/core/http/httpClient', () => ({ apiFetch: api }))
function open(status) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AppointmentResponse appointment={{ id: 's1', status }} />
    </QueryClientProvider>,
  )
}
describe('appointment response controls', () => {
  it('confirms a proposed appointment', async () => {
    open('proposed')
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận lịch hẹn' }))
    await waitFor(() =>
      expect(api).toHaveBeenCalledWith('/schedule/sessions/s1/respond', {
        method: 'POST',
        body: { action: 'confirm' },
      }),
    )
  })
  it('requires a reason before cancelling a confirmed appointment', async () => {
    open('scheduled')
    fireEvent.click(screen.getByRole('button', { name: 'Hủy lịch hẹn' }))
    expect(screen.getByRole('button', { name: 'Xác nhận hủy lịch' })).toBeDisabled()
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Bận công việc' } })
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận hủy lịch' }))
    await waitFor(() =>
      expect(api).toHaveBeenCalledWith('/schedule/sessions/s1/respond', {
        method: 'POST',
        body: { action: 'cancel', reason: 'Bận công việc' },
      }),
    )
  })
})
