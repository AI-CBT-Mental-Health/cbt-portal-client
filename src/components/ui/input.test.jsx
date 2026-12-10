import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Input, Label, Textarea } from './input'

describe('Label primitive', () => {
  it('liên kết nhãn với control qua htmlFor', () => {
    render(
      <>
        <Label htmlFor="email">Email</Label>
        <Input id="email" />
      </>,
    )

    expect(screen.getByLabelText('Email')).toHaveAttribute('id', 'email')
  })

  it('không thêm dấu * cho trường tuỳ chọn', () => {
    render(<Label htmlFor="email">Email</Label>)

    expect(screen.getByText('Email').textContent).toBe('Email')
    expect(screen.queryByText('*')).not.toBeInTheDocument()
  })

  it('đánh dấu bắt buộc bằng * đỏ ẩn với screen reader', () => {
    render(<Label htmlFor="email" required>Email</Label>)

    const mark = screen.getByText('*')
    expect(mark).toHaveAttribute('aria-hidden', 'true')
    expect(mark).toHaveClass('text-rose-600')
  })

  it('không truyền prop required không hợp lệ xuống thẻ label', () => {
    render(<Label htmlFor="email" required>Email</Label>)

    const label = document.querySelector('label')
    expect(label).not.toHaveAttribute('required')
  })
})

describe('Input primitive', () => {
  it('không đặt aria-required cho trường tuỳ chọn', () => {
    render(<Input aria-label="Email" />)

    const input = screen.getByLabelText('Email')
    expect(input).not.toHaveAttribute('aria-required')
    expect(input).not.toBeRequired()
  })

  it('trường bắt buộc giữ required native và thêm aria-required', () => {
    render(<Input aria-label="Email" required />)

    const input = screen.getByLabelText('Email')
    expect(input).toBeRequired()
    expect(input).toHaveAttribute('aria-required', 'true')
  })

  it('tôn trọng aria-required truyền tường minh', () => {
    render(<Input aria-label="Email" required aria-required="false" />)

    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-required', 'false')
  })
})

describe('Textarea primitive', () => {
  it('không đặt aria-required cho trường tuỳ chọn', () => {
    render(<Textarea aria-label="Ghi chú" />)

    expect(screen.getByLabelText('Ghi chú')).not.toHaveAttribute('aria-required')
  })

  it('trường bắt buộc giữ required native và thêm aria-required', () => {
    render(<Textarea aria-label="Ghi chú" required />)

    const textarea = screen.getByLabelText('Ghi chú')
    expect(textarea).toBeRequired()
    expect(textarea).toHaveAttribute('aria-required', 'true')
  })
})
