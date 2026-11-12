import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { useBulkSelection } from './useBulkSelection'

describe('useBulkSelection', () => {
  const ids = ['a', 'b', 'c']

  it('bắt đầu chưa chọn gì', () => {
    const { result } = renderHook(() => useBulkSelection(ids))
    expect(result.current.count).toBe(0)
    expect(result.current.allSelected).toBe(false)
    expect(result.current.someSelected).toBe(false)
  })

  it('toggle bật/tắt một id', () => {
    const { result } = renderHook(() => useBulkSelection(ids))
    act(() => result.current.toggle('a'))
    expect(result.current.isSelected('a')).toBe(true)
    expect(result.current.count).toBe(1)
    expect(result.current.someSelected).toBe(true)

    act(() => result.current.toggle('a'))
    expect(result.current.isSelected('a')).toBe(false)
    expect(result.current.count).toBe(0)
  })

  it('selectAll chọn tất cả id hiện có', () => {
    const { result } = renderHook(() => useBulkSelection(ids))
    act(() => result.current.selectAll())
    expect(result.current.count).toBe(3)
    expect(result.current.allSelected).toBe(true)
    expect(result.current.someSelected).toBe(false)
  })

  it('toggleAll bỏ chọn khi đang chọn tất cả', () => {
    const { result } = renderHook(() => useBulkSelection(ids))
    act(() => result.current.selectAll())
    act(() => result.current.toggleAll())
    expect(result.current.count).toBe(0)
  })

  it('clear bỏ chọn tất cả', () => {
    const { result } = renderHook(() => useBulkSelection(ids))
    act(() => result.current.selectAll())
    act(() => result.current.clear())
    expect(result.current.count).toBe(0)
    expect(result.current.allSelected).toBe(false)
  })

  it('loại bỏ id không còn tồn tại khỏi lựa chọn', () => {
    const { result, rerender } = renderHook(({ items }) => useBulkSelection(items), {
      initialProps: { items: ids },
    })
    act(() => result.current.selectAll())
    expect(result.current.count).toBe(3)

    rerender({ items: ['a'] })
    expect(result.current.count).toBe(1)
    expect(result.current.allSelected).toBe(true)
  })

  it('allSelected chỉ đúng khi đã chọn hết id hiện có', () => {
    const { result } = renderHook(() => useBulkSelection(ids))
    act(() => result.current.toggle('a'))
    expect(result.current.allSelected).toBe(false)
    expect(result.current.someSelected).toBe(true)
  })

  it('danh sách rỗng thì allSelected = false', () => {
    const { result } = renderHook(() => useBulkSelection([]))
    expect(result.current.allSelected).toBe(false)
    act(() => result.current.selectAll())
    expect(result.current.count).toBe(0)
  })
})
