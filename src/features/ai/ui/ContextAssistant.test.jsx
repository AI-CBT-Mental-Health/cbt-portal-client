import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ContextAssistant } from './ContextAssistant'

const mocks = vi.hoisted(() => ({ post: vi.fn() }))
vi.mock('@/core/http/httpClient', () => ({ httpClient: { post: mocks.post } }))

beforeEach(() => vi.clearAllMocks())

describe('ContextAssistant', () => {
  it('requests server context only on demand and shows sources', async () => {
    mocks.post.mockResolvedValue({
      status: 'ready',
      result: {
        summary: 'Tiến triển đã ghi nhận',
        suggestions: ['Tiếp tục theo dõi'],
        sourceIds: ['moods'],
      },
      sources: [
        {
          id: 'moods',
          label: 'Nhật ký tâm trạng',
          href: '/client/mood',
          updatedAt: '2026-11-27T00:00:00Z',
        },
      ],
    })
    render(<ContextAssistant capability="progress" title="Tóm tắt tiến triển" />)
    expect(mocks.post).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Tạo gợi ý AI' }))
    expect(await screen.findByText('Tiến triển đã ghi nhận')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Nhật ký tâm trạng/ })).toHaveAttribute(
      'href',
      '/client/mood',
    )
    expect(mocks.post).toHaveBeenCalledWith(
      expect.stringContaining('/ai/assist'),
      expect.objectContaining({ capability: 'progress' }),
      expect.anything(),
    )
  })

  it('keeps the original workflow usable when quota is exhausted', async () => {
    mocks.post.mockResolvedValue({ status: 'quota_exceeded', result: null, sources: [] })
    render(<ContextAssistant capability="progress" />)
    fireEvent.click(screen.getByRole('button', { name: 'Tạo gợi ý AI' }))
    expect(await screen.findByRole('status')).toHaveTextContent('hạn mức')
    expect(screen.getByRole('button', { name: 'Tạo gợi ý AI' })).toBeEnabled()
  })

  it('lets staff edit and explicitly accept a shared-text draft', async () => {
    const onAccept = vi.fn()
    mocks.post.mockResolvedValue({
      status: 'ready',
      result: { summary: 'Bản nháp', suggestions: [], sourceIds: ['shared'] },
      sources: [{ id: 'shared', label: 'Nội dung đã chọn', href: '' }],
    })
    render(<ContextAssistant capability="content" allowSharedText onAccept={onAccept} />)
    fireEvent.change(screen.getByLabelText(/Bạn muốn AI hỗ trợ gì/), {
      target: { value: 'Rút gọn' },
    })
    fireEvent.change(screen.getByLabelText('Nội dung bạn chủ động chia sẻ với AI'), {
      target: { value: 'Nội dung thật' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Tạo gợi ý AI' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Đưa bản nháp vào trình soạn thảo' }))
    expect(onAccept).toHaveBeenCalledWith('Bản nháp')
    expect(mocks.post.mock.calls[0][1]).toMatchObject({
      question: 'Rút gọn',
      sharedText: 'Nội dung thật',
    })
  })

  it('shows a useful fallback when the request fails', async () => {
    mocks.post.mockRejectedValue(new Error('Network unavailable'))
    render(<ContextAssistant capability="progress" />)
    fireEvent.click(screen.getByRole('button', { name: 'Tạo gợi ý AI' }))
    expect(await screen.findByRole('status')).toHaveTextContent('chưa sẵn sàng')
  })

  it('clears previous output when the selected client changes', async () => {
    mocks.post.mockResolvedValue({
      status: 'ready',
      result: { summary: 'Khách hàng đầu', suggestions: [], sourceIds: ['s1'] },
      sources: [],
    })
    const { rerender } = render(<ContextAssistant capability="intake" clientId="c1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Tạo gợi ý AI' }))
    await screen.findByText('Khách hàng đầu')
    rerender(<ContextAssistant capability="intake" clientId="c2" />)
    expect(screen.queryByText('Khách hàng đầu')).not.toBeInTheDocument()
  })
})
