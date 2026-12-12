import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { MultiSelect } from './multi-select'

const OPTIONS = [
  { value: 'CBT', label: 'CBT — Liệu pháp nhận thức hành vi' },
  { value: 'ACT', label: 'ACT — Liệu pháp chấp nhận & cam kết' },
  { value: 'DBT', label: 'DBT — Liệu pháp biện chứng hành vi' },
  { value: 'Mindfulness', label: 'Mindfulness — Chánh niệm' },
  { value: 'mindfulness', label: 'mindfulness' },
]

describe('MultiSelect', () => {
  it('mở popover và lọc lựa chọn theo ô tìm kiếm', () => {
    render(<MultiSelect options={OPTIONS} value={[]} onChange={() => {}} />)

    fireEvent.click(screen.getByRole('button', { name: 'Chọn...' }))
    expect(screen.getAllByRole('checkbox')).toHaveLength(4)

    fireEvent.change(screen.getByRole('textbox', { name: 'Tìm kiếm...' }), {
      target: { value: 'dbt' },
    })
    expect(screen.getAllByRole('checkbox')).toHaveLength(1)
    expect(screen.getByRole('checkbox', { name: /DBT/ })).toBeInTheDocument()
  })

  it('gộp lựa chọn trùng nghĩa khác hoa thường', () => {
    render(<MultiSelect options={OPTIONS} value={[]} onChange={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Chọn...' }))

    expect(screen.getAllByRole('checkbox', { name: /indfulness/ })).toHaveLength(1)
  })

  it('báo giá trị mới khi chọn và bỏ chọn', () => {
    const onChange = vi.fn()
    render(<MultiSelect options={OPTIONS} value={['CBT']} onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'Chọn thêm giá trị' }))
    fireEvent.click(screen.getByRole('checkbox', { name: /DBT/ }))
    expect(onChange).toHaveBeenCalledWith(['CBT', 'DBT'])

    fireEvent.click(screen.getByRole('button', { name: /^Bỏ chọn CBT/ }))
    expect(onChange).toHaveBeenLastCalledWith([])
  })

  it('hiển thị số lượng đã chọn và xoá tất cả', () => {
    const onChange = vi.fn()
    render(<MultiSelect options={OPTIONS} value={['CBT', 'ACT']} onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'Chọn thêm giá trị' }))
    expect(screen.getByText('Đã chọn 2')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Xoá tất cả' }))
    expect(onChange).toHaveBeenCalledWith([])
  })

  it('giữ giá trị cũ không còn trong danh sách để người dùng bỏ chọn được', () => {
    render(<MultiSelect options={OPTIONS} value={['Liệu pháp cũ']} onChange={() => {}} />)
    expect(screen.getByRole('button', { name: 'Bỏ chọn Liệu pháp cũ' })).toBeInTheDocument()
  })
})
