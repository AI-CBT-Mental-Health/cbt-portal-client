import { Link } from 'react-router-dom'
import { useMemo } from 'react'

import { formatDate } from '@/core/format'
import { useMyAssignments } from '@/features/quiz/data/useQuizzes'

/**
 * @file ClientQuizzesPage — Danh sách bài tập quiz được therapist giao.
 *
 * Design: editorial tracker — 1 header serif ngắn gọn, 3 sections (Chưa
 * làm / Đang làm / Hoàn thành) là 3 chương trong sổ tay, mỗi assignment là
 * 1 row typography. Không hero gradient, không DecorativeBlob.
 */
const STATUS_LABEL = {
  assigned: { label: 'Chưa làm', tone: '#d97706' },
  in_progress: { label: 'Đang làm', tone: '#0891b2' },
  completed: { label: 'Hoàn thành', tone: '#059669' },
  overdue: { label: 'Quá hạn', tone: '#dc2626' },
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
    <div className="relative">
      <style>{`
        @keyframes ed-rise {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes ed-fade {
          from { opacity: 0; } to { opacity: 1; }
        }
        .ed-rise { animation: ed-rise 0.55s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
        .ed-fade { animation: ed-fade 0.6s ease-out both; }
      `}</style>

      <div className="mx-auto max-w-4xl">
        {/* ─── Editorial header ─── */}
        <section className="ed-rise pb-8">
          <div className="mb-3 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
            <span className="h-px w-6 bg-slate-400" />
            <span>Quiz · {stats.total} bài tập</span>
          </div>

          <h1
            className="text-[44px] font-medium leading-[1.05] tracking-[-0.02em] text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Quiz &amp; bài tập
            <em className="bg-gradient-to-r from-brand-700 to-emerald-700 bg-clip-text italic text-transparent">
              {' '}
              CBT
            </em>.
          </h1>

          <p
            className="ed-fade mt-5 max-w-2xl text-[15px] leading-relaxed text-slate-600"
            style={{ animationDelay: '180ms' }}
          >
            Hoàn thành các bài quiz do tham vấn viên giao để củng cố kiến thức CBT.
          </p>
        </section>

        {/* ─── Stats row ─── */}
        <section
          className="ed-fade mb-10 grid grid-cols-4 gap-px border-y border-slate-200"
          style={{ animationDelay: '240ms' }}
        >
          <Stat label="Tổng" value={stats.total} />
          <Stat label="Chưa làm" value={stats.pending} />
          <Stat label="Đang làm" value={stats.inProgress} />
          <Stat label="Hoàn thành" value={stats.completed} />
        </section>

        {isLoading && (
          <div className="space-y-3">
            <div className="h-24 animate-pulse border-b border-slate-200" />
            <div className="h-24 animate-pulse border-b border-slate-200" />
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
    </div>
  )
}

/* ──────────── Stat (1 ô trong row) ──────────── */
function Stat({ label, value }) {
  return (
    <div className="py-5 pr-4 first:pl-0 last:pr-0">
      <div
        className="text-3xl font-medium leading-none text-slate-900 tabular-nums"
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        {value}
      </div>
      <div className="mt-1.5 text-[11px] uppercase tracking-[0.16em] text-slate-400">
        {label}
      </div>
    </div>
  )
}

/* ──────────── Empty state ──────────── */
function EmptyState() {
  return (
    <div className="ed-fade border-y border-slate-200 py-16 text-center">
      <p
        className="text-[22px] font-medium text-slate-400"
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        Chưa có bài tập nào.
      </p>
      <p className="mt-2 text-[14px] text-slate-500">
        Khi tham vấn viên giao bài tập quiz, chúng sẽ xuất hiện ở đây.
      </p>
    </div>
  )
}

/* ──────────── Section (1 chương) ──────────── */
function Section({ eyebrow, title, description, items, ctaLabel }) {
  return (
    <section className="ed-fade mb-10">
      <header className="mb-5 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-2">
        <div>
          <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
            {eyebrow}
          </div>
          <h2
            className="mt-1 text-[28px] font-medium leading-[1.1] tracking-[-0.015em] text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {title}
          </h2>
        </div>
        {description && (
          <p className="max-w-md text-right text-[13px] text-slate-500">{description}</p>
        )}
      </header>

      <ol>
        {items.map((a, i) => (
          <AssignmentRow key={a.id} assignment={a} ctaLabel={ctaLabel} index={i} />
        ))}
      </ol>
    </section>
  )
}

/* ──────────── Assignment row ──────────── */
function AssignmentRow({ assignment, ctaLabel, index }) {
  const status = isOverdue(assignment.dueDate, assignment.status)
    ? STATUS_LABEL.overdue
    : STATUS_LABEL[assignment.status] || STATUS_LABEL.assigned

  return (
    <li
      className="ed-rise border-b border-slate-200"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <div className="grid gap-4 py-5 sm:grid-cols-12 sm:items-center sm:gap-6">
        {/* Status indicator */}
        <div className="flex items-center gap-3 sm:col-span-2">
          <div className="hidden h-12 w-1 sm:block" style={{ backgroundColor: status.tone }} aria-hidden="true" />
          <div>
            <div
              className="text-[10px] font-medium uppercase tracking-[0.2em]"
              style={{ color: status.tone }}
            >
              {status.label}
            </div>
          </div>
        </div>

        {/* Title + meta */}
        <div className="sm:col-span-7">
          <h3
            className="text-[18px] font-medium leading-tight text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {assignment.quizTitle}
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-slate-500">
            <span>
              Hạn: <span className="text-slate-700">{formatDate(assignment.dueDate)}</span>
            </span>
            {assignment.courseId && <span>Khóa: {assignment.courseId}</span>}
            {assignment.sessionId && <span>Buổi {assignment.sessionId}</span>}
            {assignment.score != null && (
              <span className="font-semibold text-emerald-600">
                Điểm: {assignment.score}%
              </span>
            )}
          </div>
        </div>

        {/* CTA */}
        <div className="sm:col-span-3 sm:text-right">
          <Link
            to={`/client/quizzes/${assignment.id}`}
            className="group inline-flex items-center gap-1 border-b-2 border-slate-900 pb-0.5 text-[13px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
          >
            {ctaLabel}
            <svg
              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
              viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            >
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </Link>
        </div>
      </div>
    </li>
  )
}
