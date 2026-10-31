import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Hooks học từ giáo trình + ôn tập theo FSRS.
 *
 * Endpoint (treatment.routes.ts):
 *  - `GET  /curricula/:id/sessions/:number/study`  — giáo án + tài liệu 1 buổi
 *  - `GET  /curricula/:id/reviews`                 — lịch ôn của client
 *  - `POST /curricula/:id/sessions/:number/review` — ghi mức nhớ `{ grade }`
 */

const studyKey = (curriculumId, number) => ['curricula', curriculumId, 'study', number]
const reviewsKey = (curriculumId) => ['curricula', curriculumId, 'reviews']

const sessionPath = (curriculumId, number) =>
  `curricula/${encodeURIComponent(curriculumId)}/sessions/${encodeURIComponent(number)}`

/**
 * @param {string|undefined} curriculumId
 * @param {number|null|undefined} sessionNumber - `null` khi chưa mở buổi nào
 */
export function useSessionStudyContent(curriculumId, sessionNumber) {
  return useQuery({
    queryKey: studyKey(curriculumId, sessionNumber),
    queryFn: () => apiFetch(`${sessionPath(curriculumId, sessionNumber)}/study`),
    enabled: Boolean(curriculumId) && Number.isInteger(sessionNumber),
    staleTime: 5 * 60 * 1000,
  })
}

/** @param {string|undefined} curriculumId */
export function useSessionReviews(curriculumId) {
  return useQuery({
    queryKey: reviewsKey(curriculumId),
    queryFn: async () => {
      const data = await apiFetch(`curricula/${encodeURIComponent(curriculumId)}/reviews`)
      return Array.isArray(data?.reviews) ? data.reviews : []
    },
    enabled: Boolean(curriculumId),
    staleTime: 60 * 1000,
  })
}

/** @param {string} curriculumId */
export function useSubmitSessionReview(curriculumId) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (
      /** @type {{ sessionNumber: number, grade: string }} */ { sessionNumber, grade },
    ) =>
      apiFetch(`${sessionPath(curriculumId, sessionNumber)}/review`, {
        method: 'POST',
        body: { grade },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reviewsKey(curriculumId) }),
  })
}
