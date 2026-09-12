/**
 * @file Mọi tương tác server state của feature "session" đều đi qua file này.
 *
 * Quy ước:
 * - Export `sessionKeys` để mọi hook/component dùng chung query key shape.
 * - Hook query/mutation trả về DTO thô (chưa parse zod) — nếu cần validate,
 *   parse trong `sessionQueries.js` rồi trả về cho UI.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { sessionRepository } from './sessionRepository'

export const sessionKeys = {
  all: ['sessions'],
  detail: (id) => ['sessions', id],
}

/** @param {string|undefined} id */
export const useSessionQuery = (id) =>
  useQuery({
    queryKey: sessionKeys.detail(id),
    queryFn: () => sessionRepository.getById(id),
    enabled: Boolean(id),
  })

export const useSessionListQuery = () =>
  useQuery({
    queryKey: sessionKeys.all,
    queryFn: () => sessionRepository.list(),
  })

export const useStartSessionMutation = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: sessionRepository.create,
    onSuccess: () => qc.invalidateQueries({ queryKey: sessionKeys.all }),
  })
}

/** @param {string} sessionId */
export const useSendMessageMutation = (sessionId) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: sessionRepository.sendMessage,
    onSuccess: () => qc.invalidateQueries({ queryKey: sessionKeys.detail(sessionId) }),
  })
}
