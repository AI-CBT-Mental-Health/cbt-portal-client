import { useQuery } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'

import { useLearning } from '../data/useLearning'
import { withoutBookPages } from '../domain/bookDisplay'
import { backHrefOf, backLabelOf } from '../domain/clientWorkRoute'

import { AssignmentTiming } from './AssignmentTiming'
import { LessonWorksheet } from './LessonWorksheet'

import { Badge } from '@/components/ui'
import { formatDate } from '@/core/format'
import { apiFetch } from '@/core/http/httpClient'
import { useAuthStore } from '@/stores/authStore'

/**
 * @file Trang **làm bài tập** riêng của client.
 *
 * Tab "Bài tập trị liệu" trong buổi chỉ liệt kê bài được giao (`ClientAssignmentList`);
 * bấm vào một hàng mới mở trang này. Lý do tách route:
 *
 *  - Worksheet CBT (Thought Record 7 cột, ABC…) cần **bề ngang và chiều cao**
 *    của cả trang; nhét nhiều bài vào một tab biến buổi trị liệu thành một
 *    trang cuộn dài không biết đang làm bài nào.
 *  - URL riêng giữ được ngữ cảnh khi tải lại / quay lại từ chat / mở từ thông
 *    báo, và cho phép "Quay lại" của trình duyệt trả về đúng danh sách bài.
 *  - Cùng mô hình phía tham vấn viên (`AssignmentComposerPage`,
 *    `AssignmentEditorPage`): việc nặng thì có trang riêng.
 *
 * Toàn bộ logic nộp bài (form worksheet, tệp, nộp lại, huỷ bài nộp, lịch sử,
 * nhận xét) vẫn nằm ở `LessonWorksheet` — trang này chỉ lo khung trang, dữ
 * liệu bài giao và đường quay lại.
 */
export function ClientAssignmentWorkPage() {
  const { exerciseId } = useParams()
  const [searchParams] = useSearchParams()
  const sessionNumber = searchParams.get('sessionNumber')
  const courseId = searchParams.get('courseId')
  const from = searchParams.get('from')
  const user = useAuthStore((state) => state.user)

  const learning = useLearning(user?.id)
  const assignments = learning.data?.assignments ?? []
  const fromList = assignments.find((item) => item.id === exerciseId) ?? null

  /**
   * Bài giao có thể không nằm trong `learning.assignments` (vừa giao, dữ liệu
   * buổi chưa tải), nên đọc thêm endpoint bài nộp — chính là dữ liệu
   * `LessonWorksheet` dùng, query key trùng nên không phát sinh request thứ hai.
   */
  const work = useQuery({
    queryKey: ['exercise-work', exerciseId],
    queryFn: () => apiFetch(`/exercises/${encodeURIComponent(exerciseId)}/work`),
    enabled: Boolean(exerciseId) && !fromList,
  })

  const remote = work.data?.assignment
  const exercise = fromList
    ? fromList
    : remote
      ? {
          ...remote,
          gradeScore: null,
        }
      : null

  /**
   * Đường quay lại, theo thứ tự ưu tiên:
   *  1. `from` — vị trí người dùng vừa rời đi (tab nào, lịch ngày nào, trang
   *     nào của danh sách), do `ClientExercisesPage`/`AssignmentCalendar` gắn
   *     vào link.
   *  2. không gian buổi trị liệu khi bài được mở từ trong buổi.
   *  3. danh sách bài tập.
   */
  const backHref = backHrefOf({ from, courseId, sessionNumber })
  const backLabel = backLabelOf(backHref)

  const loading = !fromList && work.isLoading
  const error = !fromList ? work.error : null

  return (
    <div className="course-assignment-page mx-auto w-full max-w-5xl space-y-6 py-6 sm:py-8">
      <Link to={backHref} className="inline-flex items-center gap-2 text-sm text-slate-600">
        <ArrowLeft size={16} aria-hidden="true" /> {backLabel}
      </Link>

      {loading ? (
        <p role="status" className="p-4">
          Đang tải bài tập…
        </p>
      ) : error ? (
        <p role="alert" className="p-4 text-red-700">
          {error.message}
        </p>
      ) : !exercise ? (
        <section role="alert" className="cbt-surface p-6 sm:p-8">
          <h1 className="text-xl font-semibold text-slate-900">Không tìm thấy bài tập</h1>
          <p className="mt-2 text-sm text-slate-600">
            Bài tập có thể đã bị thu hồi. Xem lại danh sách bài được giao trong buổi trị liệu.
          </p>
          <Link
            to={backHref}
            className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-700"
          >
            <ArrowLeft size={16} aria-hidden="true" /> Danh sách bài tập
          </Link>
        </section>
      ) : (
        <>
          <header className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">
                {sessionNumber ? `Buổi ${sessionNumber} · ` : ''}Bài tập trị liệu
              </p>
              <StatusBadge exercise={exercise} />
            </div>
            <h1 className="text-balance text-2xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-3xl">
              {withoutBookPages(exercise.title)}
            </h1>
            <p className="text-sm text-slate-500">
              {exercise.dueDate
                ? `Hạn nộp: ${formatDate(exercise.dueDate)} · 23:59 (giờ Việt Nam)`
                : 'Không giới hạn hạn nộp'}
            </p>
            <AssignmentTiming exercise={exercise} />
          </header>
          {/* Tiêu đề và hạn nộp đã nằm ở header trang lẫn trong worksheet —
              ẩn heading của worksheet để không lặp lại tiêu đề. */}
          <LessonWorksheet key={exercise.id} exercise={exercise} heading={false} />
        </>
      )}
    </div>
  )
}

function StatusBadge({ exercise }) {
  if (exercise.status === 'graded') {
    return (
      <Badge variant="success">
        {exercise.gradeScore != null ? `Đã chấm · ${exercise.gradeScore}/100` : 'Đã chấm'}
      </Badge>
    )
  }
  if (exercise.status === 'revision_requested') return <Badge variant="warning">Cần nộp lại</Badge>
  if (exercise.status === 'submitted') return <Badge variant="warning">Đã nộp</Badge>
  if (exercise.status === 'in_progress') return <Badge variant="brand">Đang làm</Badge>
  return <Badge variant="outline">Chờ làm</Badge>
}
