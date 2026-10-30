import { ChevronRight } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'

import { formatDate } from '@/core/format'
import { daysUntilDue } from '@/features/exercises/domain/exercises'
import { useMyAssignments } from '@/features/quiz/data/useQuizzes'
import { organizeAssignments } from '@/features/quiz/domain/assignments'
import { NextQuizHero, QuizStatusBadge } from '@/features/quiz/ui/NextQuizHero'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'

/**
 * @file ClientQuizzesPage — quiz do tham vấn viên giao.
 *
 * Nhân vật chính: quiz cần làm tiếp theo, số ngày còn lại là con số lớn nhất
 * trang (`NextQuizHero`). Các quiz chưa xong còn lại và quiz đã nộp là hai
 * danh sách inset chia bằng hairline.
 */

function GroupHeading({ eyebrow, title }) {
  return (
    <div className="mb-3 px-1">
      <p className="text-sm font-semibold text-brand-700">{eyebrow}</p>
      <h2 className="text-xl font-semibold tracking-[-0.01em] text-slate-900">{title}</h2>
    </div>
  )
}

function AssignmentRow({ assignment, now }) {
  const overdue =
    assignment.status !== 'completed' && (daysUntilDue(assignment.dueDate, now) ?? 0) < 0
  const completed = assignment.status === 'completed'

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
            {assignment.sessionId ? <span>Buổi {assignment.sessionId}</span> : null}
            {assignment.score != null ? (
              <span className="font-semibold text-secondary-700">Điểm: {assignment.score}%</span>
            ) : null}
          </div>
        </div>
        <QuizStatusBadge status={assignment.status} overdue={overdue} />
        <span className="hidden shrink-0 text-sm font-medium text-brand-700 sm:inline">
          {completed ? 'Xem lại' : 'Làm bài'}
        </span>
        <ChevronRight
          className="h-4 w-4 shrink-0 text-slate-300 transition-transform duration-150 group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </Link>
    </li>
  )
}

function Group({ eyebrow, title, items, now }) {
  if (items.length === 0) return null
  return (
    <section aria-label={title} className="cbt-reveal">
      <GroupHeading eyebrow={eyebrow} title={title} />
      <ul className="cbt-surface divide-y divide-slate-900/[0.06] overflow-hidden" role="list">
        {items.map((a) => (
          <AssignmentRow key={a.id} assignment={a} now={now} />
        ))}
      </ul>
    </section>
  )
}

export function ClientQuizzesPage() {
  const { assignments, isLoading } = useMyAssignments()
  const now = useMemo(() => new Date(), [])
  const { next, rest, completed, total } = useMemo(
    () => organizeAssignments(assignments, now),
    [assignments, now],
  )

  return (
    <div className="mx-auto w-full max-w-4xl space-y-10 py-6 sm:py-8">
      <ClientPageHeader
        title="Quiz"
        description="Các bài quiz tham vấn viên giao để củng cố kiến thức CBT."
      />

      {isLoading ? (
        <div className="cbt-surface space-y-px overflow-hidden" aria-busy="true">
          <div className="cbt-skeleton h-20" />
          <div className="cbt-skeleton h-20" />
        </div>
      ) : total === 0 ? (
        <div className="cbt-surface px-6 py-14 text-center">
          <p className="text-lg font-semibold text-slate-900">Chưa có bài tập nào.</p>
          <p className="mt-2 text-sm text-slate-600">
            Khi tham vấn viên giao bài tập quiz, chúng sẽ xuất hiện ở đây.
          </p>
        </div>
      ) : (
        <>
          <NextQuizHero next={next} done={completed.length} total={total} now={now} />
          <Group eyebrow="Sau đó" title="Còn lại" items={rest} now={now} />
          <Group eyebrow="Lịch sử" title="Đã hoàn thành" items={completed} now={now} />
        </>
      )}
    </div>
  )
}
