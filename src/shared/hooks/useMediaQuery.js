import { useCallback, useSyncExternalStore } from 'react'

/**
 * @file useMediaQuery — theo dõi 1 media query bằng `window.matchMedia`.
 *
 * Repo CHƯA có hook media query dùng chung (grep `matchMedia` chỉ ra
 * `useSheetGesture` đọc 1 lần `prefers-reduced-motion`) → hook này là nơi
 * tập trung để các caller khác không phải tự viết lại `matchMedia`.
 *
 * ## VÌ SAO CẦN
 *
 * Một số layout không thể biết bằng CSS thuần: vd `ScrollView` cần biết
 * **số cột** của grid để chia trang mà không cắt đôi 1 hàng. Số cột ấy là
 * thuộc tính runtime → phải đọc từ media query.
 *
 * ## CÁCH TRIỂN KHAI
 *
 * `useSyncExternalStore` là API chuẩn của React 18 để đọc trạng thái từ
 * nguồn ngoài (ở đây là `window.matchMedia`). Nó tránh được pattern
 * `setState` trong `useEffect` (gây render lặp/cascading render).
 *
 * ## SSR / jsdom
 *
 * Trong SSR (không có `window`) → `false`; trong jsdom `matchMedia` có sẵn nhưng
 * luôn trả `matches: false` → cũng `false`. Test có thể override
 * `window.matchMedia` để mô phỏng breakpoint cụ thể.
 *
 * @example
 *   const isLg = useMediaQuery('(min-width: 1024px)')
 *
 * @param {string} query — media query, vd '(min-width: 768px)'
 * @returns {boolean} — query có khớp không
 */
export function useMediaQuery(query) {
  const subscribe = useCallback(
    (onStoreChange) => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return () => {}
      }
      const mql = window.matchMedia(query)
      if (!mql) return () => {}

      // `addEventListener` là API chuẩn; `addListener` là fallback cho browser cũ.
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', onStoreChange)
        return () => mql.removeEventListener('change', onStoreChange)
      }
      if (typeof mql.addListener === 'function') {
        mql.addListener(onStoreChange)
        return () => mql.removeListener(onStoreChange)
      }
      return () => {}
    },
    [query],
  )

  const getSnapshot = useCallback(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
    return Boolean(window.matchMedia(query)?.matches)
  }, [query])

  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}
