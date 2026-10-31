import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { SessionStudyModal } from './SessionStudyModal'

const apiFetch = vi.fn()
vi.mock('@/core/http/httpClient', () => ({ apiFetch: (...args) => apiFetch(...args) }))
// Viewer thật cần worker/WASM — không cần cho test luồng học/ôn.
vi.mock('./MaterialViewer', () => ({
  MaterialViewer: ({ material }) => <div data-testid="viewer">{material.name}</div>,
}))

const STUDY = {
  curriculumId: 'cur-1',
  number: 2,
  title: 'Nhận diện suy nghĩ tự động',
  objectives: ['Ghi nhật ký suy nghĩ'],
  agenda: [],
  lessonPlan:
    '<p>Nội dung <strong>chính</strong></p><img src="x" onerror="alert(1)"><script>alert(2)</script>',
  materials: [
    {
      url: 'https://res.cloudinary.com/demo/raw/upload/slide',
      name: 'Slide buổi 2',
      mime: 'application/vnd.ms-powerpoint',
    },
  ],
}

function renderModal() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <SessionStudyModal
        curriculumId="cur-1"
        session={{ number: 2, title: STUDY.title }}
        onClose={() => {}}
      />
    </QueryClientProvider>,
  )
}

describe('SessionStudyModal', () => {
  beforeEach(() => {
    apiFetch.mockReset()
    apiFetch.mockImplementation((path, opts) => {
      if (path.endsWith('/study')) return Promise.resolve(STUDY)
      if (opts?.method === 'POST') {
        return Promise.resolve({
          sessionNumber: 2,
          dueAt: new Date(Date.now() + 3 * 86_400_000).toISOString(),
          retrievability: 1,
          isDue: false,
        })
      }
      return Promise.resolve({ reviews: [] })
    })
  })

  it('tải giáo án qua /study và loại bỏ script / event handler', async () => {
    const { baseElement } = renderModal()
    expect(await screen.findByText('chính')).toBeInTheDocument()
    expect(apiFetch).toHaveBeenCalledWith('curricula/cur-1/sessions/2/study')
    expect(baseElement.querySelector('script')).toBeNull()
    expect(baseElement.querySelector('[onerror]')).toBeNull()
    expect(screen.getByText('Ghi nhật ký suy nghĩ')).toBeInTheDocument()
  })

  it('mở xem trước tài liệu rồi quay lại bài học', async () => {
    renderModal()
    fireEvent.click(await screen.findByRole('button', { name: /Xem.*Slide buổi 2/i }))
    expect(screen.getByTestId('viewer')).toHaveTextContent('Slide buổi 2')
    fireEvent.click(screen.getByRole('button', { name: 'Quay lại bài học' }))
    expect(screen.queryByTestId('viewer')).toBeNull()
  })

  it('tự đánh giá "Nhớ" → POST grade=good và báo lịch ôn kế tiếp', async () => {
    renderModal()
    fireEvent.click(await screen.findByRole('button', { name: /^Nhớ\b/ }))
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('curricula/cur-1/sessions/2/review', {
        method: 'POST',
        body: { grade: 'good' },
      }),
    )
    expect(await screen.findByText(/Đã ghi nhận\. Ôn lại sau 3 ngày/)).toBeInTheDocument()
  })
})
