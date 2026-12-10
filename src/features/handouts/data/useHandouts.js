import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'
import { STATIC_HANDOUTS } from './staticHandouts'

const HANDOUT_CATALOG_KEY = ['handout-catalog']

function normalizeCatalogHandout(handout) {
  if (!handout) return handout
  let fields = handout.fields
  if (typeof fields === 'string') {
    try {
      fields = JSON.parse(fields)
    } catch {
      fields = []
    }
  }
  return { ...handout, fields: Array.isArray(fields) ? fields : [] }
}

export function useHandouts(page, limit = 50) {
  const query = useQuery({
    queryKey: HANDOUT_CATALOG_KEY,
    queryFn: () => apiFetch('/handout-catalog'),
    staleTime: 60_000,
  })
  const apiHandouts = query.data?.handouts?.map(normalizeCatalogHandout) || []
  const handouts = apiHandouts.length ? apiHandouts : STATIC_HANDOUTS
  const start = page ? (page - 1) * limit : 0
  const visibleHandouts = page ? handouts.slice(start, start + limit) : handouts
  return {
    ...query,
    data: query.data ? { ...query.data, handouts: visibleHandouts, total: handouts.length } :
      query.isLoading ? undefined : { handouts: visibleHandouts, total: handouts.length },
  }
}

export function useHandout(id) {
  const query = useHandouts()
  const data = query.data?.handouts?.find((item) => item.id === id)
  return { ...query, data, error: query.error || (id && !query.isLoading && !data ? new Error('Không tìm thấy bài tập') : null) }
}

export function useHandoutsByCategory(category) {
  const query = useHandouts()
  return { ...query, data: query.data?.handouts?.filter((item) => item.category === category) || [] }
}

export function useCreatePersonalHandoutCopy() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (handout) => apiFetch('/handout-catalog', {
      method: 'POST',
      body: {
        title: `${handout.title} (bản cá nhân)`,
        category: handout.category,
        duration: handout.duration,
        source: handout.source,
        description: handout.description,
        fields: handout.fields,
        layout: handout.layout,
      },
    }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: HANDOUT_CATALOG_KEY }),
  })
}
