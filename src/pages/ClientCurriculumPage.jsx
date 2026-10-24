import {
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  Sparkles,
  Target,
} from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'

import {
  Badge,
  Button,
  Card,
  CardContent,
  Progress,
  SectionHeading,
} from '@/components/ui'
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
      const priority = (s) =>
        s === 'active' ? 2 : s === 'completed' ? 1 : 0
      const next = priority(e.status) >= priority(prev.status) ? e : prev
      // Cùng status → lấy row mới hơn.
      byCurriculum.set(
        key,
        new Date(e.createdAt || 0) > new Date(prev.createdAt || 0) ? e : next,
      )
    }
    return Array.from(byCurriculum.values()).sort(
      (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
    )
  }, [rawEnrollments])

  if (loadingEnrollments) {
    return (
      <div className="flex items-center justify-center gap-2 py-12 text-sm text-[var(--color-muted)]">
        <Loader2 className="h-4 w-4 animate-spin" /> Đang tải chương trình giảng dạy của bạn...
      </div>
    )
  }

  if (enrollments.length === 0) {
    return (
      <div className="space-y-6">
        <div className="cbt-section-heading" data-divider="true">
          <h6>Chương trình</h6>
          <h4>
            Chương trình <em>trị liệu</em>
          </h4>
          <p>
            Chưa có chương trình giảng dạy nào được tham vấn viên giao. Chương trình giảng dạy sẽ xuất hiện
            ở đây khi tham vấn viên giao trong phiên chat.
          </p>
        </div>
        <Card>
          <CardContent className="space-y-3 p-12 text-center">
            <BookOpen className="mx-auto h-10 w-10 text-[var(--color-muted)]" />
            <h3 className="font-bold">Chưa có chương trình</h3>
            <p className="text-sm text-[var(--color-muted)]">
              Khi tham vấn viên giao chương trình giảng dạy trong chat, bạn sẽ thấy nó ở đây
              và có thể xem trước tài liệu.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Chương trình</h6>
        <h4>
          Chương trình <em>trị liệu</em>
        </h4>
        <p>{enrollments.length} chương trình giảng dạy được tham vấn viên giao.</p>
      </div>

      <div className="space-y-6">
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
      <Card>
        <CardContent className="space-y-2 p-6">
          <div className="cbt-skeleton h-5 w-1/3 rounded" />
          <div className="cbt-skeleton h-4 w-2/3 rounded" />
          <div className="cbt-skeleton h-32 rounded-2xl" />
        </CardContent>
      </Card>
    )
  }

  // Progress: hiện chưa có submission API thật (treatment/routes chưa trả
  // session submissions cho client). Phase 5B+ sẽ wire. Tạm tính progress
  // theo enrollment.progress (BE ghi khi enroll).
  const completedSessions = []
  const progress = typeof enrollment.progress === 'number'
    ? enrollment.progress
    : calculateCurriculumProgress(curriculum, completedSessions)
  const sessions = curriculum.sessions || []
  const completedCount = Math.round((progress / 100) * sessions.length)

  return (
    <Card variant="gradient-border" className="overflow-hidden">
      <div className="h-1.5 bg-eduwell" />
      <CardContent className="space-y-4 p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="info">{curriculum.shortTitle || curriculum.title}</Badge>
              {enrollment.status === 'active' && <Badge variant="success">Đang học</Badge>}
              {enrollment.status === 'completed' && <Badge variant="success">Hoàn thành</Badge>}
            </div>
            <h2 className="mt-2 text-xl font-bold leading-tight">{curriculum.title}</h2>
            <p className="mt-1 text-sm text-[var(--color-muted)]">{curriculum.summary}</p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-black text-brand-700">{progress}%</div>
            <div className="text-xs text-[var(--color-muted)]">Hoàn thành</div>
          </div>
        </div>

        <Progress value={progress} />

        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--color-muted)]">
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" /> {curriculum.sessionCount} buổi × {curriculum.sessionDurationMin} phút
          </span>
          {curriculum.maxSeverity && (
            <span className="flex items-center gap-1">
              <Award className="h-3 w-3" /> {curriculum.maxSeverity}
            </span>
          )}
          {curriculum.targetSpecialty?.length > 0 && (
            <span className="flex items-center gap-1">
              <Target className="h-3 w-3" /> {curriculum.targetSpecialty.join(', ')}
            </span>
          )}
        </div>

        {/* Sessions list */}
        <div className="space-y-2 border-t pt-3">
          <SectionHeading eyebrow="Buổi trị liệu" title={`Lộ trình ${sessions.length} buổi`} />
          {sessions.map((s) => {
            const isDone = s.number <= completedCount
            const isCurrent = s.number === completedCount + 1
            return (
              <div
                key={s.number}
                className={`flex items-start gap-3 rounded-lg border p-3 ${
                  isCurrent ? 'border-brand-300 bg-brand-50' : ''
                }`}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full">
                  {isDone ? (
                    <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                  ) : isCurrent ? (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-500 text-sm font-bold text-white">
                      {s.number}
                    </div>
                  ) : (
                    <Circle className="h-6 w-6 text-[var(--color-muted)]" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold">
                      Buổi {s.number}
                      {/^Buổi\s*\d+/i.test(s.title || '') ? `: ${s.title}` : `: ${s.title}`}
                    </h3>
                    {isCurrent && <Badge variant="brand">Hiện tại</Badge>}
                    {isDone && <Badge variant="success">Đã hoàn thành</Badge>}
                  </div>
                  {s.objectives?.length > 0 && (
                    <ul className="mt-2 space-y-1 text-sm text-[var(--color-muted)]">
                      {s.objectives.map((o, i) => (
                        <li key={i} className="flex items-start gap-1">
                          <span className="text-brand-500">•</span>
                          {o}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Techniques */}
        {curriculum.techniques?.length > 0 && (
          <div className="space-y-2 border-t pt-3">
            <SectionHeading eyebrow="Kỹ thuật" title="Các kỹ thuật sẽ học" icon={Sparkles} />
            <div className="mt-3 flex flex-wrap gap-2">
              {curriculum.techniques.map((t) => (
                <Badge key={t} variant="info" className="px-3 py-1.5">
                  {t}
                </Badge>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end border-t pt-2">
          <Link to="/client/chat/ai">
            <Button variant="outline" size="sm">
              Quay lại chat với TVV
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}