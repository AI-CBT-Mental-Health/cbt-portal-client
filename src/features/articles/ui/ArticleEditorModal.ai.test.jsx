import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ArticleEditorModal } from './ArticleEditorModal'

const mocks = vi.hoisted(() => ({ post: vi.fn() }))
vi.mock('@/core/http/httpClient', () => ({ httpClient: { post: mocks.post } }))
vi.mock('@/components/ui/file-upload', () => ({ FileUpload: () => null }))
vi.mock('./ArticlePreviewDialog', () => ({ ArticlePreviewDialog: () => null }))
vi.mock('./editor/RichTextEditor', () => ({
  RichTextEditor: ({ value, onChange }) => (
    <textarea
      aria-label="Nội dung bài viết"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}))

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
})

describe('ArticleEditorModal AI drafting', () => {
  it('accepts a draft as text without submitting or publishing the article', async () => {
    const create = vi.fn()
    const update = vi.fn()
    mocks.post.mockResolvedValue({
      status: 'ready',
      result: {
        summary: '<script>alert(1)</script> Bản nháp CBT',
        sourceIds: ['shared'],
        suggestions: [],
      },
      sources: [],
    })
    render(
      <ArticleEditorModal
        onClose={vi.fn()}
        createMut={{ mutateAsync: create }}
        updateMut={{ mutateAsync: update }}
      />,
    )
    fireEvent.change(screen.getByLabelText('Nội dung bạn chủ động chia sẻ với AI'), {
      target: { value: 'Dữ liệu giả lập: bài giới thiệu CBT' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Tạo gợi ý AI' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Đưa bản nháp vào trình soạn thảo' }))
    expect(screen.getByLabelText('Nội dung bài viết').value).toContain('&lt;script&gt;')
    expect(create).not.toHaveBeenCalled()
    expect(update).not.toHaveBeenCalled()
    expect(mocks.post.mock.calls[0][1]).toMatchObject({
      capability: 'content',
      sharedText: 'Dữ liệu giả lập: bài giới thiệu CBT',
    })
  })
})
