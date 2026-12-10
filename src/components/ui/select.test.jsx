import { render, screen } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select'

// Radix Select gọi `scrollIntoView` trên item được focus — jsdom không có.
beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn()
})

function renderSelect(props = {}) {
  return render(
    <Select>
      <SelectTrigger aria-label="Giới tính" {...props}>
        <SelectValue placeholder="Chọn" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="female">Nữ</SelectItem>
        <SelectItem value="male">Nam</SelectItem>
      </SelectContent>
    </Select>,
  )
}

describe('SelectTrigger primitive', () => {
  it('không đặt aria-required cho trường tuỳ chọn', () => {
    renderSelect()

    expect(screen.getByRole('combobox')).not.toHaveAttribute('aria-required')
  })

  it('thêm aria-required cho trường bắt buộc', () => {
    renderSelect({ required: true })

    expect(screen.getByRole('combobox')).toHaveAttribute('aria-required', 'true')
  })

  it('tôn trọng aria-required truyền tường minh', () => {
    renderSelect({ 'aria-required': 'false' })

    expect(screen.getByRole('combobox')).toHaveAttribute('aria-required', 'false')
  })
})
