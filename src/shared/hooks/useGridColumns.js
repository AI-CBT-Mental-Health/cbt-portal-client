import { useMediaQuery } from './useMediaQuery'

import { BREAKPOINTS } from '@/shared/constants/design-tokens'

/**
 * @file useGridColumns — số cột hiệu lực của 1 grid theo breakpoint.
 *
 * ## VÌ SAO CẦN
 *
 * `ScrollView` chia trang theo CHIỀU CAO, nên nếu list là **grid N cột** thì
 * ranh giới trang có thể rơi giữa 1 hàng → hàng dở ở cuối trang N dính sát
 * hàng đầu trang N+1 (mỗi trang là 1 `<section>` riêng) → lưới nhìn méo.
 *
 * Cách sửa: `ScrollView` nhận prop `columns` = số cột HIỆU LỰC ở breakpoint
 * hiện tại, rồi chia trang theo bội số của số cột → hàng không bao giờ bị cắt.
 *
 * Hook này là phần "JS biết CSS đang làm gì": CSS vẫn là nguồn sự thật về
 * **giao diện** (các class `md:grid-cols-2 lg:grid-cols-3`), hook chỉ cung cấp
 * **số liệu** cho JS để chia trang. Vì vậy breakpoint ở đây phải KHỚP với
 * class Tailwind mà caller dùng — ví dụ grid `md:grid-cols-2 lg:grid-cols-3`
 * thì truyền `{ sm: 1, md: 2, lg: 3 }`.
 *
 * ## DÙNG NHƯ THẾ NÀO
 *
 * ```jsx
 * const columns = useGridColumns({ sm: 1, md: 2, lg: 3 })
 * // …
 * <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
 * <ScrollView columns={columns} … />
 * ```
 *
 * @param {object} counts — số cột theo breakpoint: `{ sm, md, lg }` (thiếu → 1)
 * @returns {number} số cột hiệu lực ở breakpoint hiện tại (>= 1)
 */
export function useGridColumns(counts = {}) {
  const { sm = 1, md = 1, lg = 1 } = counts

  // Ưu tiên breakpoint LỚN nhất đang khớp → khớp với cách Tailwind áp
  // `lg:grid-cols-3` (đè lên `md:grid-cols-2`).
  const isLg = useMediaQuery(`(min-width: ${BREAKPOINTS.lg}px)`)
  const isMd = useMediaQuery(`(min-width: ${BREAKPOINTS.md}px)`)
  const isSm = useMediaQuery(`(min-width: ${BREAKPOINTS.sm}px)`)

  if (isLg) return Math.max(1, Number(lg) || 1)
  if (isMd) return Math.max(1, Number(md) || 1)
  if (isSm) return Math.max(1, Number(sm) || 1)
  return 1
}
