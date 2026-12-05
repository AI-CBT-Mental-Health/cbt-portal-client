import { STATIC_HANDOUTS } from './staticHandouts'

const catalog = Object.freeze({ handouts: STATIC_HANDOUTS, total: STATIC_HANDOUTS.length })

export function useHandouts(page, limit = 50) {
  const data = page
    ? { ...catalog, handouts: STATIC_HANDOUTS.slice((page - 1) * limit, page * limit) }
    : catalog
  return { data, isLoading: false, isFetching: false, error: null }
}

export function useHandout(id) {
  const data = STATIC_HANDOUTS.find((item) => item.id === id)
  return { data, isLoading: false, error: id && !data ? new Error('Không tìm thấy bài tập') : null }
}

export function useHandoutsByCategory(category) {
  return {
    data: STATIC_HANDOUTS.filter((item) => item.category === category),
    isLoading: false,
    error: null,
  }
}
