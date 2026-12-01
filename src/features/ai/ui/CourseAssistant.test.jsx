import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Link, MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { CourseAssistantProvider, AssistantTrigger } from './CourseAssistant'

const post = vi.hoisted(() => vi.fn())
vi.mock('@/core/http/httpClient', () => ({ httpClient: { post } }))

describe('CourseAssistant', () => {
  beforeEach(() => localStorage.clear())

  it.each([
    ['client', 'Đồng hành cùng bạn'],
    ['therapist', 'Hỗ trợ công việc tham vấn'],
    ['supervisor', 'Hỗ trợ giám sát và điều phối'],
    ['admin', 'Hỗ trợ vận hành hệ thống'],
  ])('hiển thị nội dung riêng cho vai trò %s', (role, title) => {
    render(
      <MemoryRouter initialEntries={[`/${role}/courses/c1`]}>
        <CourseAssistantProvider role={role}>
          <AssistantTrigger />
        </CourseAssistantProvider>
      </MemoryRouter>,
    )
    expect(screen.getByText(title)).toBeVisible()
  })

  it('ghi nhớ đóng khung khi chuyển chương trình và tải lại, cho phép mở lại thủ công', () => {
    const app = (
      <MemoryRouter initialEntries={['/client/sessions/courses/c1']}>
        <CourseAssistantProvider {...{ role: 'client' }}>
          <AssistantTrigger />
          <Link to="/client/sessions/courses/c2">Chương trình khác</Link>
        </CourseAssistantProvider>
      </MemoryRouter>
    )
    const view = render(app)
    fireEvent.click(screen.getByRole('button', { name: 'Đóng trợ lý AI' }))
    fireEvent.click(screen.getByRole('link', { name: 'Chương trình khác' }))
    expect(screen.queryByRole('complementary')).toBeNull()
    view.unmount()
    render(app)
    expect(screen.queryByRole('complementary')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Mở trợ lý AI' }))
    expect(screen.getByRole('complementary')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Thu gọn trợ lý AI' }))
    expect(screen.queryByRole('complementary')).toBeNull()
  })
  it.each(['client', 'therapist', 'supervisor', 'admin'])(
    'mở khung chương trình cho %s và gửi đúng ngữ cảnh',
    async (role) => {
      post.mockResolvedValue({
        status: 'ready',
        result: { summary: 'Nội dung trả lời', suggestions: [], sourceIds: ['course'] },
        sources: [{ id: 'course', label: 'Chương trình CBT', href: '/client/sessions' }],
      })
      render(
        <MemoryRouter initialEntries={[`/${role}/courses/cur-1`]}>
          <CourseAssistantProvider role={role}>
            <AssistantTrigger />
          </CourseAssistantProvider>
        </MemoryRouter>,
      )
      expect(screen.getByRole('complementary', { name: 'Khung trò chuyện trợ lý AI' })).toBeTruthy()
      fireEvent.change(screen.getByLabelText('Câu hỏi cho trợ lý AI'), {
        target: { value: 'Chương trình gồm những gì?' },
      })
      fireEvent.click(screen.getByRole('button', { name: 'Gửi câu hỏi' }))
      await waitFor(() => expect(screen.getByText('Nội dung trả lời')).toBeTruthy())
      expect(post).toHaveBeenLastCalledWith(
        expect.stringContaining('/ai/assist'),
        expect.objectContaining({ capability: 'course', resourceId: 'cur-1' }),
        expect.anything(),
      )
      fireEvent.click(screen.getByRole('button', { name: 'Đóng trợ lý AI' }))
      expect(screen.queryByRole('complementary')).toBeNull()
      fireEvent.click(screen.getByRole('button', { name: 'Mở trợ lý AI' }))
      expect(screen.getByText('Nội dung trả lời')).toBeTruthy()
    },
  )

  it.each(['disabled', 'insufficient_data', 'quota_exceeded', 'stale', 'unavailable'])(
    'hiển thị trạng thái %s',
    async (status) => {
      post.mockResolvedValue({ status })
      render(
        <MemoryRouter initialEntries={['/client/sessions/courses/c1?sessionNumber=2']}>
          <CourseAssistantProvider {...{ role: 'client' }}>
            <AssistantTrigger />
          </CourseAssistantProvider>
        </MemoryRouter>,
      )
      fireEvent.click(screen.getByRole('button', { name: 'Tôi nên chuẩn bị gì trước buổi học?' }))
      await waitFor(() => expect(screen.queryByText('AI đang trả lời…')).toBeNull())
      expect(post).toHaveBeenLastCalledWith(
        expect.any(String),
        expect.objectContaining({ capability: 'lesson', resourceId: 'c1', sessionNumber: 2 }),
        expect.anything(),
      )
      expect(screen.getByRole('log').textContent).not.toContain('undefined')
    },
  )

  it('cho phép thử lại sau lỗi kết nối', async () => {
    post.mockRejectedValueOnce(new Error('offline'))
    render(
      <MemoryRouter initialEntries={['/admin/courses?courseId=c1']}>
        <CourseAssistantProvider {...{ role: 'admin' }}>
          <AssistantTrigger />
        </CourseAssistantProvider>
      </MemoryRouter>,
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Hướng dẫn tôi kiểm tra nhật ký hoạt động' }),
    )
    await waitFor(() =>
      expect(
        screen.getByText('Chưa kết nối được trợ lý AI. Bạn có thể gửi lại câu hỏi.'),
      ).toBeTruthy(),
    )
    fireEvent.change(screen.getByLabelText('Câu hỏi cho trợ lý AI'), {
      target: { value: 'Thử lại' },
    })
    expect(screen.getByRole('button', { name: 'Gửi câu hỏi' })).not.toBeDisabled()
  })

  it('không tự mở ngoài chương trình', () => {
    render(
      <MemoryRouter initialEntries={['/client/dashboard']}>
        <CourseAssistantProvider {...{ role: 'client' }}>
          <AssistantTrigger />
        </CourseAssistantProvider>
      </MemoryRouter>,
    )
    expect(screen.queryByRole('complementary')).toBeNull()
  })
})
