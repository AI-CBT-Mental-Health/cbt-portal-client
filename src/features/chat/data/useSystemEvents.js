/**
 * @file useSystemEvents — fetch + write system events cho 1 thread.
 *
 * Phase 10: counselor giao chương trình giảng dạy/quiz trong chat → ghi 1 system event
 * qua `POST /chat/threads/:id/system-events`. Cả counselor & client đều
 * thấy qua `GET /chat/threads/:id/system-events`. Sau đó `ChatMessage`
 * component render event đó như 1 bubble centered với icon + link anchor
 * tới curriculum/quiz tương ứng.
 *
 * @example
 *   const { events, addEvent } = useSystemEvents(threadId)
 *   addEvent({ kind: 'curriculum', title: 'CBT cho Trầm cảm', linkTarget: '/client/curriculum' })
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @typedef {{ id: string, threadId: string, kind: 'curriculum'|'quiz',
 *   title: string, linkTarget: string, createdAt: string, createdBy: string }} SystemEvent
 */

const RESOURCE = 'chat'

/**
 * @param {string} threadId
 */
export function useSystemEvents(threadId) {
  return useQuery({
    queryKey: [RESOURCE, 'threads', threadId, 'system-events'],
    queryFn: async () => {
      const data = await apiFetch(`${RESOURCE}/threads/${threadId}/system-events`)
      return /** @type {{ events: SystemEvent[] }} */ (data).events
    },
    enabled: !!threadId,
    staleTime: 30_000,
    refetchInterval: 10_000,
  })
}

/**
 * @param {string} threadId
 */
export function useAddSystemEvent(threadId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (
      /** @type {{ kind: 'curriculum'|'quiz', title: string, linkTarget?: string }} */ body,
    ) => {
      const data = await apiFetch(`${RESOURCE}/threads/${threadId}/system-events`, {
        method: 'POST',
        body: JSON.stringify({
          kind: body.kind,
          title: body.title,
          linkTarget:
            body.linkTarget ||
            (body.kind === 'quiz' ? '/client/sessions?tab=mine' : '/client/curriculum'),
        }),
      })
      return /** @type {{ event: SystemEvent }} */ (data).event
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [RESOURCE, 'threads', threadId, 'system-events'] })
    },
  })
}
