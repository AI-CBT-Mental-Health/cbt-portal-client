import { BookOpen, Loader2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { useClientEnrollments } from '@/features/curricula/data/useClientEnrollments'
import { useCurriculum } from '@/features/curricula/data/useCurricula'
import { useSessionReviews } from '@/features/curricula/data/useSessionStudy'
import { CurriculumRoadmap } from '@/features/curricula/ui/CurriculumRoadmap'
import { SessionStudyModal } from '@/features/curricula/ui/SessionStudyModal'
import { calculateCurriculumProgress } from '@/features/treatment/domain/curriculum'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'
import { useAuthStore } from '@/stores/authStore'

/**
 * @file ClientCurriculumPage — client xem các chương trình counselor đã giao.
 *
 * Nhân vật chính của mỗi chương trình là buổi hiện tại trong lộ trình
 * (`CurriculumRoadmap`): số buổi lớn nhất trang, mục tiêu của buổi và thanh
 * tiến độ chia theo từng buổi. Buổi đã học/đang học mở `SessionStudyModal`
 * để đọc giáo án, xem tài liệu và tự đánh giá mức nhớ (lịch ôn FSRS).
 *
 * Dữ liệu: enrollments thật của client từ
 * `GET /api/v1/curricula/enrollments/client/:clientId`, rồi mỗi enrollment
 * fetch chi tiết qua `useCurriculum(id)`. Auto-refetch mỗi 20s (xem
 * `useClientEnrollments`) để chương trình vừa giao trong chat hiện ra gần như
 * real-time.
 */

const ENROLLMENT_PRIORITY = { active: 2, completed: 1 }
const priorityOf = (status) => ENROLLMENT_PRIORITY[status] ?? 0

/**
 * BE có thể trả nhiều enrollment trùng `clientId+curriculumId` (counselor bấm
 * giao 2 lần trước khi BE idempotent). Giữ một enrollment mỗi curriculum:
 * active > completed > archived, cùng mức thì lấy row mới hơn.
 */
function dedupeEnrollments(raw) {
  const byCurriculum = new Map()
  for (const e of raw) {
    const prev = byCurriculum.get(e.curriculumId)
    if (!prev) {
      byCurriculum.set(e.curriculumId, e)
      continue
    }
    const next = priorityOf(e.status) >= priorityOf(prev.status) ? e : prev
    byCurriculum.set(
      e.curriculumId,
      new Date(e.createdAt || 0) > new Date(prev.createdAt || 0) ? e : next,
    )
  }
  return Array.from(byCurriculum.values()).sort(
    (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
  )
}

/** Một enrollment → một roadmap. Hook `useCurriculum` tự fetch detail kèm sessions. */
function EnrolledCurriculum({ enrollment }) {
  const { data: curriculum, isLoading } = useCurriculum(enrollment.curriculumId)
  const { data: reviews } = useSessionReviews(enrollment.curriculumId)
  const [studying, setStudying] = useState(null)

  if (isLoading || !curriculum) {
    return (
      <div className="cbt-surface space-y-2 p-6" aria-busy="true">
        <div className="cbt-skeleton h-5 w-1/3 rounded" />
        <div className="cbt-skeleton h-4 w-2/3 rounded" />
        <div className="cbt-skeleton h-32 rounded-2xl" />
      </div>
    )
  }

  // Chưa có submission API theo buổi: ưu tiên `enrollment.progress` do BE ghi khi enroll.
  const progress =
    typeof enrollment.progress === 'number'
      ? enrollment.progress
      : calculateCurriculumProgress(curriculum, [])

  return (
    <>
      <CurriculumRoadmap
        curriculum={curriculum}
        progress={progress}
        reviews={reviews}
        onOpenSession={setStudying}
      />
      <SessionStudyModal
        curriculumId={enrollment.curriculumId}
        session={studying}
        review={reviews?.find((r) => r.sessionNumber === studying?.number)}
        onClose={() => setStudying(null)}
      />
    </>
  )
}

export function ClientCurriculumPage() {
  const user = useAuthStore((s) => s.user)
  const { data: enrollmentsData, isLoading } = useClientEnrollments(user?.id)
  const rawEnrollments = useMemo(() => enrollmentsData?.enrollments || [], [enrollmentsData])
  const enrollments = useMemo(() => dedupeEnrollments(rawEnrollments), [rawEnrollments])

  if (isLoading) {
    return (
      <div
        className="flex items-center justify-center gap-2 py-12 text-sm text-slate-600"
        role="status"
      >
        <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />{' '}
        Đang tải chương trình giảng dạy của bạn...
      </div>
    )
  }

  if (enrollments.length === 0) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-8 py-6 sm:py-8">
        <ClientPageHeader
          title="Chương trình trị liệu"
          description="Chương trình sẽ xuất hiện ở đây khi tham vấn viên giao trong phiên chat."
        />
        <div className="cbt-surface space-y-3 px-6 py-14 text-center">
          <BookOpen
            className="mx-auto h-9 w-9 text-brand-700"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <h2 className="text-lg font-semibold text-slate-900">Chưa có chương trình</h2>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-600">
            Khi tham vấn viên giao chương trình giảng dạy trong chat, bạn sẽ thấy nó ở đây.
          </p>
          <Link to="/client/chat" className="cbt-action">
            Mở hộp thư chat
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 py-6 sm:py-8">
      <ClientPageHeader
        title="Chương trình trị liệu"
        description={`${enrollments.length} chương trình do tham vấn viên giao cho bạn.`}
      />
      <div className="space-y-8">
        {enrollments.map((enrollment) => (
          <EnrolledCurriculum key={enrollment.id} enrollment={enrollment} />
        ))}
      </div>
    </div>
  )
}
