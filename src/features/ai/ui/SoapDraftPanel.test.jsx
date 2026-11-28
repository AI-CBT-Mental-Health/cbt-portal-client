import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ api: vi.fn(), invalidate: vi.fn() }))
vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({ data: { drafts: [] } }),
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
}))
vi.mock('@/core/http/httpClient', () => ({ apiFetch: mocks.api }))
vi.mock('@/features/schedule/data/useSchedule', () => ({
  useSchedule: () => ({
    data: {
      sessions: [
        { id: 's1', clientId: 'c1', title: 'Phiên kiểm thử', scheduledAt: '2026-12-01T09:00:00Z' },
      ],
    },
  }),
}))
import { SoapDraftPanel } from './SoapDraftPanel'

const note = {
  subjective: 'Khách hàng chia sẻ',
  objective: 'Quan sát',
  assessment: 'Nhận định',
  plan: 'Kế hoạch',
  homeworkSuggestions: [],
}
const draft = { id: 'd1', version: 1, status: 'draft', content: JSON.stringify(note) }
beforeEach(() => {
  vi.clearAllMocks()
})

async function generate() {
  render(<SoapDraftPanel />)
  fireEvent.change(screen.getByLabelText('Buổi trị liệu'), { target: { value: 's1' } })
  fireEvent.change(screen.getByLabelText('Nội dung buổi trị liệu chủ động chia sẻ với AI'), {
    target: { value: 'Nội dung được chia sẻ' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Tạo bản nháp SOAP' }))
  await screen.findByLabelText('P — Kế hoạch')
}

describe('SOAP approval journey', () => {
  it('requires an explicit approval and sends the edited current version', async () => {
    mocks.api
      .mockResolvedValueOnce({ draft })
      .mockResolvedValueOnce({ draft: { ...draft, version: 2, status: 'approved' } })
    await generate()
    expect(mocks.api).toHaveBeenCalledTimes(1)
    fireEvent.change(screen.getByLabelText('P — Kế hoạch'), {
      target: { value: 'Kế hoạch đã kiểm tra' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Duyệt và lưu ghi chú chính thức' }))
    await screen.findByText('Đã duyệt và lưu ghi chú chính thức.')
    expect(mocks.api).toHaveBeenLastCalledWith(
      'ai/soap-drafts/d1/approve',
      expect.objectContaining({
        body: { version: 1, content: { ...note, plan: 'Kế hoạch đã kiểm tra' } },
      }),
    )
    expect(screen.queryByRole('button', { name: 'Duyệt và lưu ghi chú chính thức' })).toBeNull()
  })

  it('preserves edits when approval fails and keeps the note unapproved', async () => {
    mocks.api
      .mockResolvedValueOnce({ draft })
      .mockRejectedValueOnce(new Error('Bản nháp đã thay đổi'))
    await generate()
    fireEvent.change(screen.getByLabelText('P — Kế hoạch'), {
      target: { value: 'Giữ nội dung này' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Duyệt và lưu ghi chú chính thức' }))
    await screen.findByText('Bản nháp đã thay đổi')
    expect(screen.getByLabelText('P — Kế hoạch').value).toBe('Giữ nội dung này')
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Duyệt và lưu ghi chú chính thức' }).disabled).toBe(
        false,
      ),
    )
  })
})
