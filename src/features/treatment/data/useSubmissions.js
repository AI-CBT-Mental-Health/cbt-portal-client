import { useMutation, useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'

import { apiFetch } from '@/core/http/httpClient'
import { toSubmissions } from '@/features/treatment/domain/submissionMapper'

/**
 * @file useSubmissions — bài nộp cần chấm của bệnh nhân (counselor).
 *
 * - `GET  /exercises?status=submitted,graded` → danh sách bài đã nộp/đã chấm.
 *   BE tự giới hạn therapist vào bệnh nhân đã được giám sát viên gán cho mình
 *   và mask tên, nên FE không lọc lại.
 * - `POST /exercises/:id/grade`               → lưu điểm + nhận xét.
 */

const RESOURCE = 'exercises'
const SUBMISSIONS_KEY = [RESOURCE, 'submissions']

export function useSubmissions(filters = {}) {
  const query = useInfiniteQuery({
    queryKey: [...SUBMISSIONS_KEY, filters],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      apiFetch(RESOURCE, {
        params: { status: 'submitted,graded', ...filters, limit: 50, page: pageParam },
      }),
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
    staleTime: 30 * 1000,
  })

  const submissions = useMemo(
    () => toSubmissions(query.data?.pages.flatMap((page) => page.exercises ?? [])),
    [query.data],
  )

  return { ...query, submissions }
}

/** Chấm điểm 1 bài nộp. Sau khi chấm, làm mới danh sách. */
export function useGradeSubmission() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, score, feedback }) =>
      apiFetch(`${RESOURCE}/${encodeURIComponent(id)}/grade`, {
        method: 'POST',
        body: { score, feedback: feedback || null },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [RESOURCE] })
      queryClient.invalidateQueries({ queryKey: ['learning'] })
    },
  })
}

/**
 * Yêu cầu thân chủ **nộp lại** bài nộp một lượt (đường nộp cũ).
 *
 * Bài nộp có phiên bản dùng `POST /:id/work/review` với `action: 'revision'`;
 * endpoint này dành cho bài cũ chỉ có `exercises.answer`.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useRequestResubmission() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, feedback }) =>
      apiFetch(`${RESOURCE}/${encodeURIComponent(id)}/request-resubmission`, {
        method: 'POST',
        body: { feedback },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [RESOURCE] })
      queryClient.invalidateQueries({ queryKey: ['learning'] })
      queryClient.invalidateQueries({ queryKey: ['homework'] })
      queryClient.invalidateQueries({ queryKey: ['exercise-work'] })
    },
  })
}
