/**
 * @file Tests for preset nguồn CBT trong InlineLessonEditor.
 *
 * Inline editor sửa nhanh 1 buổi đang chạy — cần preset nguồn để bác sĩ điền
 * nhanh nội dung chuẩn, nhưng **vẫn phải sửa tự do** được.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'

import { InlineLessonEditor } from './InlineLessonEditor'

import { apiFetch } from '@/core/http/httpClient'

vi.mock('@/core/http/httpClient', () => ({ apiFetch: vi.fn() }))

const catalog = {
  version: '1.0.0',
  sources: [{ id: 'provider-guide', title: 'Provider Guide' }],
  modules: [
    {
      id: 'provider-m16',
      sourceId: 'provider-guide',
      number: 16,
      title: 'Relaxation',
      printedPage: 119,
      pdfPage: 119,
      objectives: [],
      agenda: [],
      worksheetIds: [],
    },
  ],
  programs: [
    {
      id: 'brief-cbt-anxiety',
      title: 'Brief CBT — Lo âu',
      sourceId: 'provider-guide',
      sourceRef: 'Provider Guide Appendix B',
      sessionCount: 8,
      sessionDurationMin: null,
      modules: ['provider-m16'],
      sessions: [
        {
          number: 2,
          title: 'Buổi 2 — Thư giãn cơ tiến trình',
          objectives: ['Giới thiệu và thực hành thư giãn cơ tiến trình'],
          agenda: ['Thực hành thư giãn'],
          moduleId: 'provider-m16',
        },
      ],
    },
  ],
  worksheets: [],
}

const lesson = {
  number: 2,
  title: '',
  durationMin: 50,
  objectives: [],
  agenda: [],
  lessonPlan: '',
  materials: [],
}

beforeEach(() => {
  vi.clearAllMocks()
  apiFetch.mockResolvedValue(catalog)
})

function show(onSave = vi.fn()) {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <InlineLessonEditor lesson={lesson} onSave={onSave} onCancel={() => {}} />
    </QueryClientProvider>,
  )
  return onSave
}

describe('InlineLessonEditor — preset nguồn CBT', () => {
  it('chọn chương trình → chọn buổi → điền tiêu đề + mục tiêu + agenda', async () => {
    const onSave = show()

    fireEvent.change(await screen.findByLabelText('Chương trình nguồn'), {
      target: { value: 'brief-cbt-anxiety' },
    })

    const sessionSelect = await screen.findByLabelText('Buổi theo nguồn')
    expect(within(sessionSelect).getAllByRole('option').map((o) => o.textContent)).toContain(
      'Buổi 2 — Thư giãn cơ tiến trình',
    )
    fireEvent.change(sessionSelect, { target: { value: '2' } })

    // Chọn buổi nguồn → nội dung được chép vào buổi đang sửa.
    expect(screen.getByLabelText('Tên buổi')).toHaveValue('Buổi 2 — Thư giãn cơ tiến trình')

    fireEvent.click(screen.getByRole('button', { name: 'Lưu buổi' }))

    await waitFor(() => expect(onSave).toHaveBeenCalled())
    const saved = onSave.mock.calls[0][0]
    expect(saved.title).toBe('Buổi 2 — Thư giãn cơ tiến trình')
    expect(saved.objectives).toContain('Giới thiệu và thực hành thư giãn cơ tiến trình')
    expect(saved.agenda).toContain('Thực hành thư giãn')
  })

  it('preset không xoá nội dung người dùng đã nhập', async () => {
    const onSave = show()

    fireEvent.change(await screen.findByLabelText('Chương trình nguồn'), {
      target: { value: 'brief-cbt-anxiety' },
    })
    fireEvent.change(await screen.findByLabelText('Buổi theo nguồn'), {
      target: { value: '2' },
    })

    const titleInput = screen.getByLabelText('Tên buổi')
    expect(titleInput).toBeInTheDocument()
    expect(titleInput).not.toHaveAttribute('disabled')
  })

  it('không hiện preset khi BE lỗi — editor vẫn sửa được', async () => {
    apiFetch.mockRejectedValue(new Error('boom'))
    show()
    await waitFor(() => expect(apiFetch).toHaveBeenCalled())
    expect(screen.queryByLabelText('Chương trình nguồn')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Tên buổi')).toBeInTheDocument()
  })
})
