import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ListPagination } from './ListPagination'

describe('ListPagination', () => {
  it('shows five starting pages and navigates to the last page', () => {
    const onPageChange = vi.fn()
    render(
      <ListPagination
        page={1}
        total={2170}
        pageSize={50}
        onPageChange={onPageChange}
        onPageSizeChange={vi.fn()}
      />,
    )
    for (const page of [1, 2, 3, 4, 5, 44])
      expect(screen.getByRole('button', { name: `Trang ${page}`, exact: true })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Trang đầu' })).toBeDisabled()
    expect(screen.getByRole('combobox', { name: 'Số mục mỗi trang' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Trang cuối' }))
    expect(onPageChange).toHaveBeenLastCalledWith(44)
  })

  it('marks the active page and disables navigation during loading', () => {
    render(<ListPagination page={8} total={1000} pageSize={50} onPageChange={vi.fn()} isFetching />)
    expect(screen.getByRole('button', { name: 'Trang 8', exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    )
    for (const button of screen.getAllByRole('button')) expect(button).toBeDisabled()
  })
})
