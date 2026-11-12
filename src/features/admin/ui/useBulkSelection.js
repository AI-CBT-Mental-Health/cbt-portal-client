import { useCallback, useMemo, useState } from 'react'

/**
 * @file useBulkSelection — state chọn nhiều mục cho các trang admin.
 *
 * Dùng `Set` để toggle O(1) và để kiểm tra membership O(1).
 *
 * ## Vì sao `selected` được cắt theo `itemIds`
 *
 * Danh sách admin có thể đổi (xoá một mục, đổi bộ lọc). Id đã chọn nhưng
 * không còn trong danh sách sẽ khiến "Đã chọn N / M" báo sai và có thể gửi
 * id tới API. Vì vậy mỗi lần `itemIds` đổi, ta loại bỏ các id không còn tồn
 * tại.
 *
 * ## Ngữ nghĩa "chọn tất cả"
 *
 * = chọn tất cả mục **đang có trong danh sách**. Các trang CMS này không phân
 * trang server-side (`useContentAdmin.useList` gọi API không có `limit`), nên
 * "đang có" = "tất cả mục khớp bộ lọc". Nếu sau này thêm phân trang server,
 * cần đổi sang phạm vi "tất cả khớp bộ lọc" kèm cảnh báo — hiện tại chọn
 * những mục người dùng thực sự nhìn thấy là an toàn hơn cho thao tác phá huỷ.
 *
 * @param {string[]} itemIds
 *   Danh sách id của các mục đang hiển thị.
 * @returns {{
 *   selected: Set<string>,
 *   count: number,
 *   allSelected: boolean,
 *   someSelected: boolean,
 *   isSelected: (id: string) => boolean,
 *   toggle: (id: string) => void,
 *   selectAll: () => void,
 *   toggleAll: () => void,
 *   clear: () => void,
 * }}
 */
export function useBulkSelection(itemIds = []) {
  const [selected, setSelected] = useState(() => new Set())

  // Id hợp lệ theo danh sách hiện tại — dùng cho cắt state và cho `allSelected`.
  const validIds = useMemo(() => new Set(itemIds), [itemIds])

  /**
   * Lựa chọn đã được cắt theo danh sách hiện tại.
   *
   * Cắt **trong lúc render** thay vì trong `useEffect`: id đã chọn nhưng
   * không còn trong danh sách (mục bị xoá, bộ lọc đổi) sẽ làm "Đã chọn N / M"
   * báo sai và có thể gửi id tới API. Gọi `setState` trong effect để sửa lại
   * sẽ tạo thêm một vòng render (React khuyến cáo tránh `setState` đồng bộ
   * trong effect), nên ta suy ra giá trị đã cắt ngay tại đây.
   *
   * `selected` gốc vẫn giữ id cũ; chỉ khi người dùng hành động (toggle/chọn
   * tất cả/bỏ chọn) thì state mới được ghi lại từ tập đã cắt.
   */
  const prunedSelected = useMemo(() => {
    if (selected.size === 0) return selected
    const next = new Set()
    for (const id of selected) {
      if (validIds.has(id)) next.add(id)
    }
    return next
  }, [selected, validIds])

  const isSelected = useCallback((id) => prunedSelected.has(id), [prunedSelected])

  const toggle = useCallback((id) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const selectAll = useCallback(() => {
    setSelected(new Set(itemIds))
  }, [itemIds])

  const toggleAll = useCallback(() => {
    setSelected((prev) => (prev.size === validIds.size ? new Set() : new Set(itemIds)))
  }, [itemIds, validIds])

  const clear = useCallback(() => setSelected(new Set()), [])

  const allSelected = itemIds.length > 0 && prunedSelected.size === itemIds.length
  const someSelected = prunedSelected.size > 0 && !allSelected

  return {
    selected: prunedSelected,
    count: prunedSelected.size,
    allSelected,
    someSelected,
    isSelected,
    toggle,
    selectAll,
    toggleAll,
    clear,
  }
}
