import { ChevronRight } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'

import { Badge } from '@/components/ui'
import { EditorialHero } from '@/components/ui/editorial'
import { formatDate } from '@/core/format'
import { useMyAssignments } from '@/features/quiz/data/useQuizzes'

/**
 * @file ClientQuizzesPage — danh sách bài tập quiz được therapist giao.
 *
 * Apple layout: header chuẩn (`EditorialHero`), một hàng số liệu trong một
 * surface, rồi ba nhóm (Chưa làm / Đang làm / Hoàn thành), mỗi nhóm là một
 * danh sách chia bằng hairline. Trạng thái dùng `Badge` tint thay cho vạch
 * màu; keyframes `ed-*` đã có trong index.css nên không inject <style> nữa.
 */
const STATUS_BADGE = {
  assigned: { label: 'Chưa làm', variant: 'warning' },
  in_progress: { label: 'Đang làm', variant: 'info' },
  completed: { label: 'Hoàn thành', variant: 'success' },
  overdue: { label: 'Quá hạn', variant: 'danger' },
}

function isOverdue(dueDate, status) {
  if (status === 'completed') return false
  return new Date(dueDate).getTime() < Date.now()
}

function groupAssignments(list) {
  const buckets = { pending: [], in_progress: [], completed: [] }
  for (const a of list) {
    if (a.status === 'completed') buckets.completed.push(a)
    else if (a.status === 'in_progress') buckets.in_progress.push(a)
    else buckets.pending.push(a)
  }
  return buckets
}

export function ClientQuizzesPage() {
  const { assignments, isLoading } = useMyAssignments()
  const buckets = useMemo(() => groupAssignments(assignments), [assignments])

  const stats = {
    total: assignments.length,
    pending: buckets.pending.length,
    inProgress: buckets.in_progress.length,
    completed: buckets.completed.length,
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-10 py-6 sm:py-8">
      <EditorialHero
        eyebrow={`Quiz · ${stats.total} bài tập`}
        title="Quiz & bài tập"
        em="CBT"
        description="Hoàn thành các bài quiz do tham vấn viên giao để củng cố kiến thức CBT."
      />

      <section
        aria-label="Tổng quan bài tập"
        className="cbt-surface cbt-reveal grid grid-cols-2 divide-slate-900/[0.06] sm:grid-cols-4 sm:divide-x"
      >
        <Stat label="Tổng" value={stats.total} />
        <Stat label="Chưa làm" value={stats.pending} />
        <Stat label="Đang làm" value={stats.inProgress} />
        <Stat label="Hoàn thành" value={stats.completed} />
      </section>

      {isLoading && (
        <div className="cbt-surface space-y-px overflow-hidden" aria-busy="true">
          <div className="cbt-skeleton h-20" />
          <div className="cbt-skeleton h-20" />
        </div>
      )}

      {!isLoading && assignments.length === 0 && <EmptyState />}

      {!isLoading && buckets.pending.length > 0 && (
        <Group
          eyebrow="Ưu tiên"
          title="Chưa làm"
          description="Hoàn thành trước hạn để được tham vấn viên theo dõi tiến trình."
          items={buckets.pending}
          ctaLabel="Làm bài"
        />
      )}

      {!isLoading && buckets.in_progress.length > 0 && (
        <Group
          eyebrow="Tiếp tục"
          title="Đang làm"
          description="Bạn đã bắt đầu, tiếp tục để hoàn thành."
          items={buckets.in_progress}
          ctaLabel="Tiếp tục"
        />
      )}

      {!isLoading && buckets.completed.length > 0 && (
        <Group
          eyebrow="Lịch sử"
          title="Đã hoàn thành"
          description="Xem lại đáp án và phản hồi từ tham vấn viên."
          items={buckets.completed}
          ctaLabel="Xem lại"
        />
      )}
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="px-5 py-4">
      <div className="text-3xl font-semibold leading-none tracking-[-0.02em] text-slate-900 tabular-nums">
        {value}
      </div>
      <div className="mt-1.5 text-xs font-medium text-slate-500">{label}</div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="cbt-surface px-6 py-14 text-center">
      <p className="text-lg font-semibold text-slate-900">Chưa có bài tập nào.</p>
      <p className="mt-2 text-sm text-slate-600">
        Khi tham vấn viên giao bài tập quiz, chúng sẽ xuất hiện ở đây.
      </p>
    </div>
  )
}

function Group({ eyebrow, title, description, items, ctaLabel }) {
  return (
    <section aria-label={title} className="cbt-reveal">
      <div className="mb-3 px-1">
        <p className="text-sm font-semibold text-brand-700">{eyebrow}</p>
        <h2 className="text-xl font-semibold tracking-[-0.01em] text-slate-900">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-slate-600">{description}</p>}
      </div>
      <ul className="cbt-surface divide-y divide-slate-900/[0.06] overflow-hidden" role="list">
        {items.map((a) => (
          <AssignmentRow key={a.id} assignment={a} ctaLabel={ctaLabel} />
        ))}
      </ul>
    </section>
  )
}

function AssignmentRow({ assignment, ctaLabel }) {
  const status = isOverdue(assignment.dueDate, assignment.status)
    ? STATUS_BADGE.overdue
    : STATUS_BADGE[assignment.status] || STATUS_BADGE.assigned

  return (
    <li>
      <Link
        to={`/client/quizzes/${assignment.id}`}
        className="group flex min-h-16 items-center gap-4 px-4 py-3.5 transition-colors duration-150 hover:bg-slate-900/[0.035] active:bg-slate-900/[0.06] sm:px-5"
      >
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-medium text-slate-900">
            {assignment.quizTitle}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-600">
            <span>
              Hạn: <span className="text-slate-800">{formatDate(assignment.dueDate)}</span>
            </span>
            {assignment.courseId && <span>Khóa: {assignment.courseId}</span>}
            {assignment.sessionId && <span>Buổi {assignment.sessionId}</span>}
            {assignment.score != null && (
              <span className="font-semibold text-secondary-700">Điểm: {assignment.score}%</span>
            )}
          </div>
        </div>
        <Badge variant={status.variant} className="shrink-0">
          {status.label}
        </Badge>
        <span className="hidden shrink-0 text-sm font-medium text-brand-700 sm:inline">
          {ctaLabel}
        </span>
        <ChevronRight
          className="h-4 w-4 shrink-0 text-slate-300 transition-transform duration-150 group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </Link>
    </li>
  )
}
