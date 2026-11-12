/**
 * @file useMyHomework — bài được giao của bệnh nhân, gộp từ 2 nguồn.
 *
 * Nguồn:
 *   - `GET /exercises`           → bài tập (worksheet) tham vấn viên giao
 *   - `GET /quizzes/assignments` → bài kiểm tra tham vấn viên giao
 *
 * Cả 2 đều là "bài được giao" với deadline và nghĩa vụ phải nộp, nên gộp
 * về 1 danh sách ở đây (chuẩn hoá status + title) thay vì để UI rẽ nhánh ở
 * mọi nơi. Xem `domain/homeworkNormalize.js` để biết chi tiết mapping.
 *
 * Lưu ý: `GET /quizzes/assignments` cho client đã bị BE ép
 * `clientId = req.user.id`, tương tự `GET /exercises` — không cần lọc lại.
 */

import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'
import { mergeHomework } from '@/features/exercises/domain/homeworkNormalize'

const STALE = 30 * 1000

/**
 * @typedef {import('@/features/exercises/domain/homeworkNormalize').HomeworkItem} HomeworkItem
 */

/**
 * Danh sách bài được giao (bài tập + quiz), đã chuẩn hoá.
 *
 * @returns {{
 *   homework: HomeworkItem[],
 *   exercises: HomeworkItem[],
 *   quizzes: HomeworkItem[],
 *   isLoading: boolean,
 *   isError: boolean,
 *   refetch: () => void,
 * }}
 */
export function useMyHomework() {
  const query = useQuery({
    queryKey: ['homework', 'mine'],
    queryFn: async () => {
      const [exercises, assignments] = await Promise.all([
        apiFetch('exercises'),
        apiFetch('quizzes/assignments'),
      ])
      return {
        exercises: exercises?.exercises || [],
        assignments: assignments?.assignments || [],
      }
    },
    staleTime: STALE,
  })

  const homework = mergeHomework(query.data?.exercises, query.data?.assignments)

  return {
    ...query,
    homework,
    exercises: homework.filter((h) => h.source === 'exercise'),
    quizzes: homework.filter((h) => h.source === 'quiz'),
  }
}
