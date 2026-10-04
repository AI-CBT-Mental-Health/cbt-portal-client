/**
 * @file ClientQuizzesPage — Danh sách bài tập quiz được therapist giao.
 *
 * Sections: "Chưa làm" / "Đang làm" / "Hoàn thành".
 * Mỗi card có nút "Làm bài" / "Xem lại" → navigate /client/quizzes/:assignmentId.
 */
import { Link } from 'react-router-dom'
import { useMemo } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileQuestion,
  Sparkles,
  Timer,
} from 'lucide-react'

import {
  Badge,
  Card,
  CardContent,
  DecorativeBlob,
  SectionHeading,
} from '@/components/ui'
import { formatDate } from '@/core/format'
import { useMyAssignments } from '@/features/quiz/data/useQuizzes'

const STATUS_LABEL = {
  assigned: { label: 'Chưa làm', variant: 'warning', icon: Clock },
  in_progress: { label: 'Đang làm', variant: 'info', icon: Timer },
  completed: { label: 'Hoàn thành', variant: 'success', icon: CheckCircle2 },
  overdue: { label: 'Quá hạn', variant: 'high', icon: Clock },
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
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-[var(--radius-card)] bg-eduwell p-6 text-white shadow-glow-brand sm:p-8">
        <DecorativeBlob color="primary" size="md" position="top-right" opacity={0.25} />
        <DecorativeBlob color="secondary" size="md" position="bottom-left" opacity={0.2} />
        <div className="relative">
          <Badge variant="brand" className="mb-2 bg-white/20 text-white">
            <FileQuestion className="h-3 w-3" /> Bài tập của tôi
          </Badge>
          <h1 className="text-2xl font-extrabold sm:text-3xl">Quiz & Bài tập CBT</h1>
          <p className="mt-1 text-white/90">
            Hoàn thành các bài quiz do tham vấn viên giao để củng cố kiến thức CBT.
          </p>

          <div className="mt-4 grid grid-cols-3 gap-3 sm:max-w-md">
            <Stat label="Tổng" value={stats.total} />
            <Stat label="Đang chờ" value={stats.pending} />
            <Stat label="Hoàn thành" value={stats.completed} />
          </div>
        </div>
      </div>

      {isLoading && (
        <div className="space-y-3">
          <div className="cbt-skeleton h-24 rounded-2xl" />
          <div className="cbt-skeleton h-24 rounded-2xl" />
        </div>
      )}

      {!isLoading && assignments.length === 0 && <EmptyState />}

      {!isLoading && buckets.pending.length > 0 && (
        <Section
          eyebrow="Ưu tiên"
          title="Chưa làm"
          description="Hoàn thành trước hạn để được tham vấn viên theo dõi tiến trình."
          items={buckets.pending}
          ctaLabel="Làm bài"
        />
      )}

      {!isLoading && buckets.in_progress.length > 0 && (
        <Section
          eyebrow="Tiếp tục"
          title="Đang làm"
          description="Bạn đã bắt đầu — tiếp tục để hoàn thành."
          items={buckets.in_progress}
          ctaLabel="Tiếp tục"
        />
      )}

      {!isLoading && buckets.completed.length > 0 && (
        <Section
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
    <div className="rounded-xl bg-white/15 px-3 py-2 backdrop-blur">
      <div className="text-2xl font-black leading-none">{value}</div>
      <div className="mt-1 text-[10px] uppercase tracking-wider text-white/80">{label}</div>
    </div>
  )
}

function EmptyState() {
  return (
    <Card>
      <CardContent className="space-y-3 p-10 text-center">
        <Sparkles className="mx-auto h-12 w-12 text-brand-300" />
        <h3 className="text-lg font-bold">Chưa có bài tập nào</h3>
        <p className="text-sm text-[var(--color-muted)]">
          Khi tham vấn viên giao bài tập quiz, chúng sẽ xuất hiện ở đây.
        </p>
      </CardContent>
    </Card>
  )
}

function Section({ eyebrow, title, description, items, ctaLabel }) {
  return (
    <section className="space-y-3">
      <SectionHeading eyebrow={eyebrow} title={title} description={description} />
      <div className="cbt-stagger space-y-3">
        {items.map((a) => (
          <AssignmentCard key={a.id} assignment={a} ctaLabel={ctaLabel} />
        ))}
      </div>
    </section>
  )
}

function AssignmentCard({ assignment, ctaLabel }) {
  const status = isOverdue(assignment.dueDate, assignment.status)
    ? STATUS_LABEL.overdue
    : STATUS_LABEL[assignment.status] || STATUS_LABEL.assigned
  const Icon = status.icon

  return (
    <Card interactive>
      <CardContent className="flex flex-wrap items-center gap-4 p-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
          <FileQuestion className="h-6 w-6" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="truncate font-bold">{assignment.quizTitle}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--color-muted)]">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" /> Hạn: {formatDate(assignment.dueDate)}
            </span>
            {assignment.courseId && <span>Khóa: {assignment.courseId}</span>}
            {assignment.sessionId && <span>Buổi {assignment.sessionId}</span>}
            {assignment.score != null && (
              <span className="font-semibold text-emerald-600">Điểm: {assignment.score}%</span>
            )}
          </div>
        </div>
        <div>
          <Badge variant={status.variant}>
            <Icon className="mr-1 h-3 w-3" />
            {status.label}
          </Badge>
        </div>
        <Link
          to={`/client/quizzes/${assignment.id}`}
          className="inline-flex h-8 items-center justify-center gap-1 rounded-md bg-eduwell px-3 text-xs font-medium text-white shadow-glow-brand transition-all duration-200 hover:-translate-y-0.5 hover:brightness-105 hover:shadow-glow-brand-hover"
        >
          {ctaLabel}
          <ArrowRight className="ml-1 h-3 w-3" />
        </Link>
      </CardContent>
    </Card>
  )
}