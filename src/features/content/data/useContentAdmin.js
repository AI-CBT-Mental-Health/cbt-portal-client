import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file useContentAdmin — factory CRUD generic cho cac bang noi dung marketing.
 *
 * Moi bang landing deu co 1 cap endpoint:
 *  - Public read:  GET  /<table>
 *  - Admin write:  POST /content-admin/<table>
 *                  PUT  /content-admin/<table>/:id
 *                  DELETE /content-admin/<table>/:id
 *
 * Trong khi BE dang o `contentAdmin.routes.ts` chi dang ki 4 bang (articles,
 * faq, how-it-works, handouts), ham nay da duoc thiet ke san cho cac bang se
 * them o Phase 2-6 (partners, testimonials, counselors, courses, stats,
 * crisis-resources, services, home-videos, site-settings).
 *
 * Vi du:
 *   const { useList, useCreate, useUpdate, useRemove } = useContentAdmin('faq')
 *   const { data: faqs = [] } = useList()
 *   const create = useCreate()
 *   create.mutate({ question: '...', answer: '...' })
 */

const ADMIN_PREFIX = 'content-admin'

/** Map ten hook (vd 'how-it-works') → URL path (khop CONTENT_TABLES trong BE). */
const TABLE_PATH = {
  articles: 'articles',
  faq: 'faq',
  'how-it-works': 'how-it-works',
  partners: 'partners',
  testimonials: 'testimonials',
  counselors: 'counselors',
  courses: 'courses',
  'platform-stats': 'stats', // public read ở /stats (xem content.routes.ts)
  'crisis-resources': 'crisis-resources',
  services: 'services',
  'home-videos': 'home-videos',
  'site-settings': 'site-settings',
}

/**
 * Hook CRUD generic cho 1 bang noi dung.
 *
 * @param {string} tableKey - key trong bang (vd 'faq', 'how-it-works')
 * @returns object chua useList, useCreate, useUpdate, useRemove
 */
export function useContentAdmin(tableKey) {
  const path = TABLE_PATH[tableKey]
  if (!path) {
    throw new Error(`useContentAdmin: unknown tableKey "${tableKey}"`)
  }
  const publicResource = path
  const adminResource = `${ADMIN_PREFIX}/${path}`

  const useList = (page, limit = 50) =>
    useQuery({
      queryKey: page ? [publicResource, { page, limit }] : [publicResource],
      queryFn: async () => {
        const data = await apiFetch(publicResource, { params: page ? { page, limit } : {} })
        // Envelope co the tra { faqs }, { partners }, { articles }... tuy theo
        // CONTENT_TABLES.key. Lay mang dau tien co arr value.
        const arrKey = Object.keys(data).find((k) => Array.isArray(data[k]))
        return page
          ? {
              items: arrKey ? data[arrKey] : [],
              total: data.total ?? 0,
              hasMore: data.hasMore ?? false,
            }
          : arrKey
            ? data[arrKey]
            : []
      },
      staleTime: 60 * 1000,
    })

  const useCreate = () => {
    const qc = useQueryClient()
    return useMutation({
      mutationFn: (body) => apiFetch(adminResource, { method: 'POST', body }),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: [publicResource] })
        qc.invalidateQueries({ queryKey: [publicResource, 'all'] })
      },
    })
  }

  const useUpdate = () => {
    const qc = useQueryClient()
    return useMutation({
      mutationFn: ({ id, ...body }) =>
        apiFetch(`${adminResource}/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body,
        }),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: [publicResource] })
        qc.invalidateQueries({ queryKey: [publicResource, 'all'] })
      },
    })
  }

  const useRemove = () => {
    const qc = useQueryClient()
    return useMutation({
      mutationFn: ({ id }) =>
        apiFetch(`${adminResource}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: [publicResource] })
        qc.invalidateQueries({ queryKey: [publicResource, 'all'] })
      },
    })
  }

  /**
   * useBulkRemove — xoá nhiều mục trong MỘT request.
   *
   * Vì sao không gọi `useRemove` N lần:
   *  - `clinicalLimiter` cho phép 30 req / 15 phút → xoá 50 mục sẽ bị 429 giữa
   *    chừng, để lại trạng thái nửa vời.
   *  - BE ghi audit theo từng batch; gọi N lần sẽ tạo N audit row rời rạc
   *    thay vì một bản ghi "xoá 50 mục".
   *
   * BE endpoint: `POST /content-admin/<path>/bulk-delete` body `{ ids }`.
   */
  const useBulkRemove = () => {
    const qc = useQueryClient()
    return useMutation({
      mutationFn: ({ ids }) =>
        apiFetch(`${adminResource}/bulk-delete`, {
          method: 'POST',
          body: { ids },
        }),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: [publicResource] })
        qc.invalidateQueries({ queryKey: [publicResource, 'all'] })
      },
    })
  }

  /**
   * useReorder — sap xep lai toan bo bang mot lan goi.
   *
   * Goi den `PUT /content-admin/<path>/reorder` voi payload `{ ids: string[] }`.
   * Hien chi co `faq` va `how-it-works` dang ki endpoint nay phia BE (xem
   * contentAdmin.routes.ts -> REORDER_TABLES). Neu hook bi goi nham cho bang
   * khac, BE se tra 404 va mutation fail co kiem soat.
   *
   * Caller nen wrap trong SortableList.onReorder de co optimistic UI + rollback.
   */
  const useReorder = () => {
    const qc = useQueryClient()
    return useMutation({
      // Path co `_` phan biet voi /:id (BE dung `_reorder` de tranh Express
      // match nhầm vào handler update).
      mutationFn: (ids) =>
        apiFetch(`${adminResource}/_reorder`, {
          method: 'PUT',
          body: { ids },
        }),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: [publicResource] })
        qc.invalidateQueries({ queryKey: [publicResource, 'all'] })
      },
    })
  }

  return { useList, useCreate, useUpdate, useRemove, useBulkRemove, useReorder }
}
