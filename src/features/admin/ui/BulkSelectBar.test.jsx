import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { BulkSelectBar } from './BulkSelectBar'

const baseProps = {
  selectedCount: 0,
  totalCount: 10,
  allSelected: false,
  someSelected: false,
  onToggleAll: vi.fn(),
  onClear: vi.fn(),
  onDelete: vi.fn(),
  itemLabel: 'bài viết',
}

describe('BulkSelectBar', () => {
  it('dùng chung vật liệu .cbt-surface và có khoảng thở với danh sách bên dưới', () => {
    const { container } = render(<BulkSelectBar {...baseProps} />)

    const bar = container.firstElementChild
    // Cùng hệ vật liệu với `EditorialRowList` (`.cbt-surface`) → có ranh giới
    // rõ, không bị "dính" vào khối trắng ngay bên dưới.
    expect(bar.className).toContain('cbt-surface')
    // Khoảng thở giữa thanh công cụ và danh sách.
    expect(bar.className).toContain('mb-4')
  })

  it('cho phép ghi đè class từ bên ngoài', () => {
    const { container } = render(<BulkSelectBar {...baseProps} className="mt-2" />)

    expect(container.firstElementChild.className).toContain('mt-2')
  })

  it('hiển thị số đã chọn trên tổng số mục', () => {
    render(
      <BulkSelectBar
        selectedCount={3}
        totalCount={10}
        allSelected={false}
        someSelected
        onToggleAll={vi.fn()}
        onClear={vi.fn()}
        onDelete={vi.fn()}
        itemLabel="bài viết"
      />,
    )
    expect(screen.getByText('Đã chọn 3 / 10 bài viết')).toBeInTheDocument()
  })

  it('nút xoá bị khoá khi chưa chọn mục nào', () => {
    render(
      <BulkSelectBar
        selectedCount={0}
        totalCount={10}
        allSelected={false}
        someSelected={false}
        onToggleAll={vi.fn()}
        onClear={vi.fn()}
        onDelete={vi.fn()}
        itemLabel="bài viết"
      />,
    )
    expect(screen.getByRole('button', { name: /xoá/i })).toBeDisabled()
  })

  it('nút xoá hiển thị số lượng được chọn', () => {
    render(
      <BulkSelectBar
        selectedCount={5}
        totalCount={10}
        allSelected={false}
        someSelected
        onToggleAll={vi.fn()}
        onClear={vi.fn()}
        onDelete={vi.fn()}
        itemLabel="bài viết"
      />,
    )
    expect(screen.getByRole('button', { name: /xoá 5 bài viết/i })).toBeEnabled()
  })

  it('gọi onToggleAll khi bấm checkbox chọn tất cả', () => {
    const onToggleAll = vi.fn()
    render(
      <BulkSelectBar
        selectedCount={0}
        totalCount={10}
        allSelected={false}
        someSelected={false}
        onToggleAll={onToggleAll}
        onClear={vi.fn()}
        onDelete={vi.fn()}
        itemLabel="bài viết"
      />,
    )
    fireEvent.click(screen.getByRole('checkbox', { name: /chọn tất cả/i }))
    expect(onToggleAll).toHaveBeenCalledTimes(1)
  })

  it('gọi onClear khi bấm bỏ chọn', () => {
    const onClear = vi.fn()
    render(
      <BulkSelectBar
        selectedCount={2}
        totalCount={10}
        allSelected={false}
        someSelected
        onToggleAll={vi.fn()}
        onClear={onClear}
        onDelete={vi.fn()}
        itemLabel="bài viết"
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /bỏ chọn/i }))
    expect(onClear).toHaveBeenCalledTimes(1)
  })
})
