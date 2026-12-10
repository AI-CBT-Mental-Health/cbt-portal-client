import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { normalizeCatalogHandout } from '../domain/handoutCatalog'

import { apiFetch } from '@/core/http/httpClient'


const HANDOUT_CATALOG_KEY = ['handout-catalog']

const CATALOG_PATH = '/handout-catalog'

/**
 * Handout catalog from the API.
 *
 * No static fallback: a failed request returns `isError` + `error` so the UI can
 * show an explicit error instead of silently presenting outdated content.
 * Callers that want the textbook catalog use `STATIC_HANDOUTS` directly.
 */
export function useHandouts(page, limit = 50) {
  const query = useQuery({
    queryKey: HANDOUT_CATALOG_KEY,
    queryFn: () => apiFetch(CATALOG_PATH),
    staleTime: 60_000,
  })

  // Explicit loading/error: never fall back to STATIC_HANDOUTS here, otherwise
  // a network failure looks like a successful (but stale) catalog.
  if (!query.data) return { ...query, data: undefined }

  const handouts = (query.data.handouts || []).map(normalizeCatalogHandout)
  const start = page ? (page - 1) * limit : 0
  const visibleHandouts = page ? handouts.slice(start, start + limit) : handouts

  return {
    ...query,
    data: { ...query.data, handouts: visibleHandouts, total: handouts.length },
  }
}

export function useHandout(id) {
  const query = useHandouts()
  const data = query.data?.handouts?.find((item) => item.id === id)
  return {
    ...query,
    data,
    error:
      query.error || (id && !query.isLoading && !data ? new Error('Không tìm thấy bài tập') : null),
  }
}

export function useHandoutsByCategory(category) {
  const query = useHandouts()
  return {
    ...query,
    data: query.data?.handouts?.filter((item) => item.category === category) || [],
  }
}

/**
 * Fields accepted when creating a personal copy (mirrors the POST schema).
 *
 * The caller owns the copy's title/description/layout: `WorksheetLibrary` adds
 * the "(bản cá nhân)" suffix, and the personal copy editor passes the values
 * the counselor edited before POSTing.
 */
function personalCopyBody(handout) {
  return {
    title: handout.title,
    category: handout.category,
    duration: handout.duration,
    source: handout.source,
    description: handout.description,
    fields: handout.fields,
    layout: handout.layout,
  }
}

export function useCreatePersonalHandoutCopy() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (handout) =>
      apiFetch(CATALOG_PATH, {
        method: 'POST',
        body: personalCopyBody(handout),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: HANDOUT_CATALOG_KEY }),
  })
}

/**
 * Edit a handout in the catalog (owner edits a personal handout, admin edits a
 * global template). `PUT /handout-catalog/:id` increments the version.
 */
export function useHandoutCatalogUpdate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...patch }) =>
      apiFetch(`${CATALOG_PATH}/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: patch,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: HANDOUT_CATALOG_KEY }),
  })
}
