import { useMemo } from 'react'
import { flattenInfinitePages, useInfiniteList } from '@/features/list-view/data/useInfiniteList'

export function useMyClients({ limit = 50 } = {}) {
  const query = useInfiniteList({
    resource: 'clients',
    queryKey: ['infinite', 'clients', 'mine', limit],
    limit,
    staleTime: 300000,
  })
  const clients = useMemo(
    () => flattenInfinitePages(query.data?.pages, 'clients'),
    [query.data?.pages],
  )
  return { ...query, clients }
}
