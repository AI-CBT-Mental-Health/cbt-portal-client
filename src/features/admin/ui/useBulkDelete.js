import { useState } from 'react'

import { useBulkSelection } from './useBulkSelection'

import { notify } from '@/components/ui/notify'

/**
 * @file useBulkDelete — ghép chọn nhiều + xoá hàng loạt cho trang admin.
 *
 * Gom logic dùng chung để 9 trang admin không phải viết lại state chọn,
 * gọi mutation, mở dialog xác nhận và xử lý lỗi.
 *
 * ## Vì sao cần dialog xác nhận
 *
 * Xoá hàng loạt là thao tác phá huỷ không thể hoàn tác. `ConfirmDialog` của
 * design system dùng `Dialog` (Radix) nên: render qua portal (luôn nằm trên
 * cùng), focus trap, Escape, và **không tự focus nút xác nhận** (mặc định
 * an toàn cho thao tác phá huỷ).
 *
 * @param {object} options
 * @param {() => { mutateAsync: (vars: { ids: string[] }) => Promise<unknown>, isPending: boolean }} options.useBulkRemove
 *   Mutation xoá hàng loạt (thường là `useContentAdmin(...).useBulkRemove`).
 * @param {string[]} options.itemIds
 *   Danh sách id của các mục đang hiển thị.
 * @param {string} [options.itemLabel]
 *   Danh từ để ghép vào câu thông báo, vd `"bài viết"` → "Xoá 3 bài viết?".
 * @returns {{
 *   selection: ReturnType<typeof useBulkSelection>,
 *   ids: string[],
 *   count: number,
 *   allSelected: boolean,
 *   someSelected: boolean,
 *   isSelected: (id: string) => boolean,
 *   toggle: (id: string) => void,
 *   toggleAll: () => void,
 *   clear: () => void,
 *   openConfirm: () => void,
 *   confirmDelete: () => Promise<void>,
 *   isPending: boolean,
 *   confirmOpen: boolean,
 * }}
 */
export function useBulkDelete({ useBulkRemove, itemIds, itemLabel = 'mục' }) {
  const selection = useBulkSelection(itemIds)
  const bulkRemove = useBulkRemove()
  const [confirmOpen, setConfirmOpen] = useState(false)

  const openConfirm = () => {
    if (selection.count === 0) return
    setConfirmOpen(true)
  }

  const confirmDelete = async () => {
    const ids = [...selection.selected]
    if (ids.length === 0) return
    try {
      await bulkRemove.mutateAsync({ ids })
      notify.success(`Đã xoá ${ids.length} ${itemLabel}.`)
      selection.clear()
      setConfirmOpen(false)
    } catch (err) {
      // Giữ nguyên lựa chọn để người dùng thử lại được.
      notify.error(err?.message || `Không xoá được ${itemLabel}.`)
    }
  }

  return {
    selection,
    ids: [...selection.selected],
    count: selection.count,
    allSelected: selection.allSelected,
    someSelected: selection.someSelected,
    isSelected: selection.isSelected,
    toggle: selection.toggle,
    toggleAll: selection.toggleAll,
    clear: selection.clear,
    openConfirm,
    confirmDelete,
    isPending: bulkRemove.isPending,
    confirmOpen,
    setConfirmOpen,
  }
}
