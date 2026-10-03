import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Articles data hooks.
 */

/** @typedef {{
 *   id: string, category: string, title: string, excerpt: string,
 *   author: string, readTime: number, ts: number, published: boolean,
 *   image: string, body: string
 * }} Article */

const RESOURCE = 'articles'

/** @returns {import('@tanstack/react-query').UseQueryResult<{articles: Article[]}>} */
export function useArticles() {
  return useQuery({
    queryKey: [RESOURCE],
    queryFn: async () => {
      const data = await apiFetch(RESOURCE)
      const items = (data.articles || []).filter((a) => a.published)
      items.sort((a, b) => b.ts - a.ts)
      return items
    },
    staleTime: 60 * 1000,
  })
}

/**
 * @param {string} id
 */
export function useArticle(id) {
  return useQuery({
    queryKey: [RESOURCE, id],
    queryFn: async () => {
      const data = await apiFetch(RESOURCE)
      const found = (data.articles || []).find((a) => a.id === id)
      if (!found) throw new Error('Không tìm thấy bài viết')
      return found
    },
    enabled: !!id,
    staleTime: 60 * 1000,
  })
}