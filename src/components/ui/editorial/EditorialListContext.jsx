import { createContext, useContext } from 'react'

/**
 * @file EditorialListContext — báo cho `EditorialRow` biết nó đang nằm trong
 * một danh sách (`EditorialRowList`) hay không.
 *
 * ## Vì sao cần context (và không dùng `cloneElement`)
 *
 * `EditorialRowList` chỉ ép `as='li'` khi child **trực tiếp** là
 * `EditorialRow`. Nhưng rất nhiều trang bọc row trong một component riêng
 * (`<ClientRow>`, `<CurriculumRow>`, `<RequestRow>`…) → child trực tiếp của list
 * là component đó, không phải `EditorialRow` → `cloneElement` không tác động
 * được → DOM ra `<ol><div>…</div></ol>`.
 *
 * `<ol>` không được phép chứa thẻ `<div>` trực tiếp: trình duyệt phải "vá"
 * cấu trúc, mất ngữ nghĩa danh sách trong accessibility tree và `divide-y`
 * (border giữa các item) áp sai → **section phình to theo số item**.
 *
 * Context giải quyết ở gốc: bất kỳ `EditorialRow` nào nằm (trực tiếp hoặc
 * gián tiếp) trong `EditorialRowList` đều tự render thẻ `<li>`.
 */
export const EditorialListContext = createContext(false)

/** Hook đọc cờ "đang trong danh sách". */
export function useIsInEditorialList() {
  return useContext(EditorialListContext)
}
