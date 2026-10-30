import { Award, BookOpen, CheckCircle2, Circle, Clock, Loader2, Target } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'

import { Badge, Progress } from '@/components/ui'
import { EditorialHero } from '@/components/ui/editorial'
import { useClientEnrollments } from '@/features/curricula/data/useClientEnrollments'
import { useCurriculum } from '@/features/curricula/data/useCurricula'
import { calculateCurriculumProgress } from '@/features/treatment/domain/curriculum'
import { useAuthStore } from '@/stores/authStore'

/**
 * @file ClientCurriculumPage — client xem các chương trình giảng dạy counselor vừa giao
 * qua phiên chat, kèm tiến độ từng buổi.
 *
 * Trước đây page này mock — lấy curriculum đầu tiên từ `useCurricula` và
 * giả lập 3 buổi đã hoàn thành. Nay:
 *  1. Lấy enrollments thật của client hiện tại từ
 *     `GET /api/v1/curricula/enrollments/client/:clientId`
 *  2. Với mỗi enrollment, fetch curriculum detail qua `useCurriculum(id)` để
 *     hiển thị sessions + objectives + agenda.
 *  3. Progress tính từ `calculateCurriculumProgress` với placeholder (chưa có
 *     submission API nângõ — Phase 5B của treatment sẽ wire sau).
 *
 * Auto-refetch mỗi 20s (xem `useClientEnrollments`) để client nhận chương trình giảng dạy
 * counselor vừa giao qua chat gần như real-time.
 */
export function ClientCurriculumPage() {
  const user = useAuthStore((s) => s.user)
  const clientId = user?.id
  const { data: enrollmentsData, isLoading: loadingEnrollments } = useClientEnrollments(clientId)
  // Bọc riêng trong useMemo để `rawEnrollments` có identity ổn định giữa các
  // render — nếu không, dependency của useMemo bên dưới sẽ đổi mỗi lần
  // render và memo hoá vô ích (cảnh báo react-hooks/exhaustive-deps).
  const rawEnrollments = useMemo(() => enrollmentsData?.enrollments || [], [enrollmentsData])

  // Dedupe: BE có thể trả về nhiều enrollment trùng `clientId+curriculumId`
  // (do counselor bấm giao 2 lần trước khi fix idempotent). Ưu tiên row
  // mới nhất với status active/completed. Lưu 1 enrollment duy nhất mỗi
  // curriculum để tránh duplicate card trên UI.
  const enrollments = useMemo(() => {
    const byCurriculum = new Map()
    for (const e of rawEnrollments) {
      const key = e.curriculumId
      const prev = byCurriculum.get(key)
      if (!prev) {
        byCurriculum.set(key, e)
        continue
      }
      // Ưu tiên enrollment active hơn completed, completed hơn archived.
      const priority = (s) => (s === 'active' ? 2 : s === 'completed' ? 1 : 0)
      const next = priority(e.status) >= priority(prev.status) ? e : prev
      // Cùng status → lấy row mới hơn.
      byCurriculum.set(key, new Date(e.createdAt || 0) > new Date(prev.createdAt || 0) ? e : next)
    }
    return Array.from(byCurriculum.values()).sort(
      (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
    )
  }, [rawEnrollments])

  if (loadingEnrollments) {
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
        <EditorialHero
          title="Chương trình"
          em="trị liệu"
          description="Chưa có chương trình giảng dạy nào được tham vấn viên giao. Chương trình sẽ xuất hiện ở đây khi tham vấn viên giao trong phiên chat."
        />
        <div className="cbt-surface space-y-3 px-6 py-14 text-center">
          <BookOpen
            className="mx-auto h-9 w-9 text-brand-700"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <h2 className="text-lg font-semibold text-slate-900">Chưa có chương trình</h2>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-600">
            Khi tham vấn viên giao chương trình giảng dạy trong chat, bạn sẽ thấy nó ở đây và có thể
            xem trước tài liệu.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 py-6 sm:py-8">
      <EditorialHero
        title="Chương trình"
        em="trị liệu"
        description={`${enrollments.length} chương trình giảng dạy được tham vấn viên giao.`}
      />

      <div className="space-y-8">
        {enrollments.map((enrollment) => (
          <EnrolledCurriculumCard key={enrollment.id} enrollment={enrollment} />
        ))}
      </div>
    </div>
  )
}

/**
 * Một enrollment → render 1 block card gồm progress + sessions.
 * Hook `useCurriculum` tự fetch detail kèm sessions.
 */
function EnrolledCurriculumCard({ enrollment }) {
  // useCurriculum returns `data` đã được fromCurriculumApi ép sẵn (xem
  // `useCurricula.js`). KHÔNG gọi `.curriculum` ở đây.
  const { data: curriculum, isLoading } = useCurriculum(enrollment.curriculumId)

  // Chưa load xong → skeleton nhẹ để không nhảy layout.
  if (isLoading || !curriculum) {
    return (
      <div className="cbt-surface space-y-2 p-6" aria-busy="true">
        <div className="cbt-skeleton h-5 w-1/3 rounded" />
        <div className="cbt-skeleton h-4 w-2/3 rounded" />
        <div className="cbt-skeleton h-32 rounded-2xl" />
      </div>
    )
  }

  // Progress: hiện chưa có submission API thật (treatment/routes chưa trả
  // session submissions cho client). Phase 5B+ sẽ wire. Tạm tính progress
  // theo enrollment.progress (BE ghi khi enroll).
  const completedSessions = []
  const progress =
    typeof enrollment.progress === 'number'
      ? enrollment.progress
      : calculateCurriculumProgress(curriculum, completedSessions)
  const sessions = curriculum.sessions || []
  const completedCount = Math.round((progress / 100) * sessions.length)

  return (
    <article className="cbt-surface cbt-reveal space-y-5 p-6 sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand">{curriculum.shortTitle || curriculum.title}</Badge>
            {enrollment.status === 'active' && <Badge variant="success">Đang học</Badge>}
            {enrollment.status === 'completed' && <Badge variant="success">Hoàn thành</Badge>}
          </div>
          <h2 className="mt-3 text-balance text-2xl font-semibold leading-tight tracking-[-0.02em] text-slate-900">
            {curriculum.title}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{curriculum.summary}</p>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-4xl font-semibold leading-none tracking-[-0.03em] text-slate-900 tabular-nums">
            {progress}%
          </div>
          <div className="mt-1 text-xs font-medium text-slate-500">Hoàn thành</div>
        </div>
      </div>

      <Progress value={progress} />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
        <span className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {curriculum.sessionCount} buổi ×{' '}
          {curriculum.sessionDurationMin} phút
        </span>
        {curriculum.maxSeverity && (
          <span className="flex items-center gap-1.5">
            <Award className="h-3.5 w-3.5" aria-hidden="true" /> {curriculum.maxSeverity}
          </span>
        )}
        {curriculum.targetSpecialty?.length > 0 && (
          <span className="flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5" aria-hidden="true" />{' '}
            {curriculum.targetSpecialty.join(', ')}
          </span>
        )}
      </div>

      {/* Sessions list */}
      <div className="border-t border-slate-900/[0.06] pt-5">
        <p className="text-sm font-semibold text-brand-700">Buổi trị liệu</p>
        <h3 className="mb-3 text-lg font-semibold tracking-[-0.01em] text-slate-900">
          Lộ trình {sessions.length} buổi
        </h3>
        <ol
          className="divide-y divide-slate-900/[0.06] overflow-hidden rounded-2xl bg-slate-50"
          role="list"
        >
          {sessions.map((s) => {
            const isDone = s.number <= completedCount
            const isCurrent = s.number === completedCount + 1
            return (
              <li
                key={s.number}
                className={`flex items-start gap-3.5 px-4 py-3.5 ${isCurrent ? 'bg-brand-50' : ''}`}
                aria-current={isCurrent ? 'step' : undefined}
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center">
                  {isDone ? (
                    <CheckCircle2
                      className="h-6 w-6 text-secondary-600"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  ) : isCurrent ? (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white tabular-nums">
                      {s.number}
                    </span>
                  ) : (
                    <Circle
                      className="h-6 w-6 text-slate-300"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-[15px] font-medium text-slate-900">
                      Buổi {s.number}: {s.title}
                    </h4>
                    {isCurrent && <Badge variant="brand">Hiện tại</Badge>}
                    {isDone && <Badge variant="success">Đã hoàn thành</Badge>}
                  </div>
                  {s.objectives?.length > 0 && (
                    <ul className="mt-1.5 space-y-1 text-sm leading-relaxed text-slate-600">
                      {s.objectives.map((o, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-brand-600" aria-hidden="true">
                            •
                          </span>
                          {o}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      </div>

      {/* Techniques */}
      {curriculum.techniques?.length > 0 && (
        <div className="border-t border-slate-900/[0.06] pt-5">
          <p className="text-sm font-semibold text-brand-700">Kỹ thuật</p>
          <h3 className="mb-3 text-lg font-semibold tracking-[-0.01em] text-slate-900">
            Các kỹ thuật sẽ học
          </h3>
          <div className="flex flex-wrap gap-2">
            {curriculum.techniques.map((t) => (
              <Badge key={t} variant="brand" className="px-3 py-1.5">
                {t}
              </Badge>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-end border-t border-slate-900/[0.06] pt-4">
        <Link to="/client/chat/ai" className="cbt-action">
          Quay lại chat với TVV
        </Link>
      </div>
    </article>
  )
}
