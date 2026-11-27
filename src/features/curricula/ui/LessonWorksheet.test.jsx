import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { LessonWorksheet } from './LessonWorksheet'

const request = vi.hoisted(() => vi.fn().mockResolvedValue({}))
vi.mock('@/core/http/httpClient', () => ({ apiFetch: request }))
vi.mock('@/features/articles/ui/editor/RichTextEditor', () => ({
  RichTextEditor: ({ value, onChange, ariaLabel }) => (
    <textarea
      aria-label={ariaLabel}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}))
function open(exercise) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LessonWorksheet exercise={{ id: 'e1', title: 'Nhật ký', ...exercise }} />
    </QueryClientProvider>,
  )
}
vi.mock('@/features/ai/ui/ContextAssistant', () => ({
  ContextAssistant: ({ capability, resourceId }) => (
    <section
      aria-label="Gợi mở bài tập AI"
      data-capability={capability}
      data-resource={resourceId}
    />
  ),
}))
describe('LessonWorksheet rich submissions', () => {
  it('offers hints using the assigned exercise identifier', () => {
    open({ status: 'assigned' })
    const assistant = screen.getByRole('region', { name: 'Gợi mở bài tập AI' })
    expect(assistant).toHaveAttribute('data-capability', 'worksheet')
    expect(assistant).toHaveAttribute('data-resource', 'e1')
  })
  it('submits sanitized formatting and plain text together', async () => {
    open({ status: 'assigned' })
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: '<p><strong>Bài làm</strong></p><script>alert(1)</script>' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Nộp bài tập' }))
    await waitFor(() => expect(request).toHaveBeenCalled())
    const body = request.mock.calls.at(-1)[1].body
    expect(body.answer.html).toBe('<p><strong>Bài làm</strong></p>')
    expect(body.answer.text).toContain('Bài làm')
  })
  it('renders submitted formatting without editable controls or unsafe HTML', () => {
    open({
      status: 'submitted',
      answer: { html: '<p><strong>Nội dung đầy đủ</strong><img src=x onerror=alert(1)></p>' },
    })
    expect(screen.getByText('Nội dung đầy đủ').tagName).toBe('STRONG')
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(document.querySelector('[onerror]')).toBeNull()
  })
})
