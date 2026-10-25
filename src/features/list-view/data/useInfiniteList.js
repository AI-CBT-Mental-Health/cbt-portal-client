import { useInfiniteQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file useInfiniteList — hook phân trang cursor (keyset) cho danh sách dài.
 *
 * ## VÌ SAO `useInfiniteQuery`
 *
 * Danh sách trong portal (bệnh nhân, yêu cầu kết nối, cảnh báo, thread chat)
 * có thể hàng trăm row. Tải hết 1 lần → payload nặng + render chậm. Tải theo
 * trang (cursor) → tải đúng thứ cần, và nối trang khi người dùng cuộn tới
 * cuối.
 *
 * `useInfiniteQuery` của TanStack Query làm sẵn phần "nối trang": `getNextPageParam`
 * trả cursor của trang kế tiếp, `fetchNextPage()` tải trang đó, `pages` là mảng
 * các trang đã tải.
 *
 * ## HỢP ĐỒNG BE
 *
 * BE trả `{ <key>: [...], nextCursor: string | null }`. `nextCursor = null` →
 * đã tới cuối danh sách → `hasNextPage = false`.
 *
 * @example
 *   const { data, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteList({
 *     resource: 'alerts',
 *     params: { status: 'pending' },
 *   })
 *   const rows = flattenInfinitePages(data?.pages, 'alerts')
 *
 * @file features/list-view/data/useInfiniteList.js
 */

/**
 * @typedef {Object} InfiniteListOptions
 * @property {string} resource — đường dẫn API, vd `'alerts'` hoặc
 *   `'connection-requests/inbox'`.
 * @property {object} [params] — query params cố định (không đổi theo trang).
 * @property {number} [limit] — số item mỗi trang (mặc định 50).
 * @property {string} [queryKey] — query key gốc; mặc định `['infinite', resource]`.
 * @property {number} [staleTime] — thời gian cache dữ liệu (ms).
 * @property {boolean} [enabled] — có bật query hay không.
 */

/**
 * Hook phân trang cursor cho 1 danh sách.
 *
 * @param {InfiniteListOptions} options
 * @returns {import('@tanstack/react-query').UseInfiniteQueryResult}
 */
export function useInfiniteList({
  resource,
  params = {},
  limit = 50,
  queryKey,
  staleTime = 15 * 1000,
  enabled = true,
}) {
  return useInfiniteQuery({
    queryKey: queryKey ?? ['infinite', resource, params],
    queryFn: ({ pageParam }) =>
      apiFetch(resource, {
        params: {
          ...params,
          limit,
          // Trang đầu không có cursor → không gửi `cursor` (BE coi là lấy đầu).
          ...(pageParam ? { cursor: pageParam } : {}),
        },
      }),
    initialPageParam: /** @type {string|undefined} */ (undefined),
    getNextPageParam: (lastPage) => lastPage?.nextCursor ?? undefined,
    staleTime,
    enabled,
  })
}

/**
 * Gộp các trang đã tải thành 1 mảng phẳng.
 *
 * @param {Array<Record<string, unknown>>|undefined} pages
 * @param {string} selectKey — key chứa mảng item trong từng trang.
 * @returns {Array<unknown>}
 */
export function flattenInfinitePages(pages, selectKey) {
  if (!Array.isArray(pages)) return []
  return pages.flatMap((page) => (Array.isArray(page?.[selectKey]) ? page[selectKey] : []))
}
