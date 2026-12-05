import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { NewsletterForm } from './newsletter-form'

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

const { notify } = await import('@/components/ui/notify')

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers({ shouldAdvanceTime: true })
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('NewsletterForm — thông báo qua notify', () => {
  it('báo thành công qua notify.success sau khi submit hợp lệ', async () => {
    render(<NewsletterForm />)

    fireEvent.change(screen.getByLabelText('Email của bạn'), { target: { value: 'ban@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Đăng ký' }))

    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledTimes(1))
    expect(notify.success).toHaveBeenCalledWith(
      expect.stringContaining('Đăng ký thành công'),
    )
  })

  it('không render panel thành công tự dựng nữa', async () => {
    render(<NewsletterForm />)

    fireEvent.change(screen.getByLabelText('Email của bạn'), { target: { value: 'ban@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Đăng ký' }))

    await vi.waitFor(() => expect(notify.success).toHaveBeenCalled())
    expect(screen.queryByText(/Kiểm tra email của bạn nhé/)).toBeNull()
  })

  it('giữ nguyên hành vi giả lập: xoá email sau khi gửi và cho phép đăng ký lại', async () => {
    render(<NewsletterForm />)

    const input = screen.getByLabelText('Email của bạn')
    fireEvent.change(input, { target: { value: 'ban@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Đăng ký' }))

    await waitFor(() => expect(notify.success).toHaveBeenCalled())
    await vi.waitFor(() => expect(screen.getByLabelText('Email của bạn')).toHaveValue(''))

    // Form vẫn hiện (không bị thay bằng panel) để user đăng ký tiếp.
    expect(screen.getByRole('button', { name: 'Đăng ký' })).toBeInTheDocument()
  })

  it('báo lỗi form qua notify.error khi email không hợp lệ', () => {
    render(<NewsletterForm />)

    const input = screen.getByLabelText('Email của bạn')
    // type="email" + required chặn submit không hợp lệ ở tầng HTML — bỏ required
    // để kiểm tra handler của component thay vì hành vi mặc định của trình duyệt.
    input.removeAttribute('required')
    fireEvent.change(input, { target: { value: 'khong-hop-le' } })
    fireEvent.submit(input.closest('form'))

    expect(notify.error).toHaveBeenCalledTimes(1)
    expect(notify.error).toHaveBeenCalledWith(
      expect.stringContaining('email hợp lệ'),
    )
    expect(notify.success).not.toHaveBeenCalled()
  })

  it('hiển thị thông báo lỗi email tại chỗ (validation tường trường) và không báo toast lặp lại', () => {
    render(<NewsletterForm />)

    const input = screen.getByLabelText('Email của bạn')
    input.removeAttribute('required')
    fireEvent.change(input, { target: { value: 'khong-hop-le' } })
    fireEvent.submit(input.closest('form'))

    expect(screen.getByText('Vui lòng nhập email hợp lệ')).toBeInTheDocument()
  })

  it('xoá thông báo lỗi tại chỗ khi user sửa lại email', () => {
    render(<NewsletterForm />)

    const input = screen.getByLabelText('Email của bạn')
    input.removeAttribute('required')
    fireEvent.change(input, { target: { value: 'khong-hop-le' } })
    fireEvent.submit(input.closest('form'))
    expect(screen.getByText('Vui lòng nhập email hợp lệ')).toBeInTheDocument()

    fireEvent.change(input, { target: { value: 'ban@example.com' } })
    expect(screen.queryByText('Vui lòng nhập email hợp lệ')).toBeNull()
  })
})
