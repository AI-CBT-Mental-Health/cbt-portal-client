import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ScheduleAssistant } from './ScheduleAssistant'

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

const mocks = vi.hoisted(() => ({ fetch: vi.fn() }))
vi.mock('@/core/http/httpClient', () => ({ apiFetch: mocks.fetch }))
vi.mock('./ClientPickerField', () => ({
  ClientPickerField: ({ onChange }) => (
    <button onClick={() => onChange({ id: 'c1' })}>Chọn khách giả lập</button>
  ),
}))

beforeEach(() => vi.clearAllMocks())

describe('ScheduleAssistant', () => {
  it('requires a client and request before generation', () => {
    render(<ScheduleAssistant onAccept={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Tạo đề xuất lịch' })).toBeDisabled()
    expect(mocks.fetch).not.toHaveBeenCalled()
  })

  it('notifies API errors and allows retry without accepting a proposal', async () => {
    const accept = vi.fn()
    mocks.fetch.mockRejectedValueOnce(new Error('Chưa xác định được lịch tương lai.'))
    render(<ScheduleAssistant onAccept={accept} />)
    fireEvent.click(screen.getByText('Chọn khách giả lập'))
    fireEvent.change(screen.getByLabelText('Yêu cầu lịch bằng tiếng Việt'), {
      target: { value: 'Ngày mai' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Tạo đề xuất lịch' }))
    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Chưa xác định được lịch tương lai\./)
    expect(accept).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Tạo đề xuất lịch' })).toBeEnabled()
  })

  it('previews and accepts a schedule without persisting it', async () => {
    const accept = vi.fn()
    const draft = {
      clientId: 'c1',
      scheduledAt: '2026-12-20T09:00:00+07:00',
      title: 'Buổi giả lập',
      durationMin: 50,
    }
    mocks.fetch.mockResolvedValue({ draft })
    render(<ScheduleAssistant onAccept={accept} />)
    fireEvent.click(screen.getByText('Chọn khách giả lập'))
    fireEvent.change(screen.getByLabelText('Yêu cầu lịch bằng tiếng Việt'), {
      target: { value: 'Ngày 20/12 lúc 9 giờ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Tạo đề xuất lịch' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Mở đề xuất để kiểm tra và lưu' }))
    expect(accept).toHaveBeenCalledWith(draft)
    expect(mocks.fetch).toHaveBeenCalledTimes(1)
    expect(notify.error).not.toHaveBeenCalled()
  })
})
