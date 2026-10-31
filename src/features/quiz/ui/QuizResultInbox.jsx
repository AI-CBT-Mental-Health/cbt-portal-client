/**
 * @file QuizResultInbox.jsx — tab "Kết quả quiz" cho tham vấn viên.
 *
 * MỤC ĐÍCH: thay thế phần chấm tay bằng việc ĐỌC kết quả bệnh nhân tự làm.
 * Bài được chấm trên BE (`POST /quizzes/submit` → `gradeQuiz`), lưu vào
 * `QuizAttempt.responses`, và tái dựng chi tiết từng câu qua
 * `GET /quizzes/assignments/:id/result`.
 *
 * Trước đây kết quả nằm trong localStorage (`cbt-quiz-results`) — tham vấn
 * viên mở máy khác là không thấy, và dữ liệu lâm sàng thì không được để trên
 * thiết bị người dùng.
 *
 * LƯU Ý: assignment seed có sẵn `score` nhưng không có `QuizAttempt`, nên
 * `result` là `null` — panel phải nói rõ "chưa có dữ liệu chi tiết" thay vì
 * hiển thị rỗng/giả.
 */

import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock,
  Inbox,
  ListChecks,
  Loader2,
  Search,
  XCircle,
} from 'lucide-react'
import { useMemo, useState } from 'react'

import { Badge, Button, EditorialEmpty, EditorialTabBar, Input } from '@/components/ui'
import { formatDate } from '@/core/format'
import { getCurrentUser } from '@/data/mockAuth'
import { useAssignmentResult, useQuizzes } from '@/features/quiz/data/useQuizzes'
import {
  assignmentTitle,
  describeAnswer,
  displayedScore,
  filterByCounselor,
  filterByTab,
  hasPerQuestion,
  INBOX_STATUS,
} from '@/features/quiz/domain/quizResultInbox'
import { TYPE_LABELS } from '@/features/quiz/domain/quizSchema'
import { cn } from '@/lib/utils'

const TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'completed', label: 'Đã nộp' },
  { id: 'in_progress', label: 'Đang làm' },
  { id: 'assigned', label: 'Chờ nộp' },
]

/**
 * @returns {import('react').ReactElement}
 */
export function QuizResultInbox() {
  const { data, isLoading } = useQuizzes()
  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(null)

  // Chỉ đọc current user 1 lần mỗi render: `getCurrentUser` là hàm thuần đọc
  // localStorage, không cần state.
  const user = useMemo(() => getCurrentUser(), [])

  const mine = useMemo(
    () => filterByCounselor(data?.assignments || [], user?.id),
    [data, user],
  )

  const filtered = useMemo(() => {
    const byTab = filterByTab(mine, tab)
    const q = search.trim().toLowerCase()
    if (!q) return byTab
    return byTab.filter(
      (a) =>
        a.clientName?.toLowerCase().includes(q) ||
        assignmentTitle(a).toLowerCase().includes(q),
    )
  }, [mine, tab, search])

  const selected = filtered.find((a) => a.id === selectedId) || filtered[0]

  // Câu hỏi gốc để hiện `prompt` trong panel chi tiết. `mergeWithSeed` có thể trả
  // quiz rỗng (assignment giao từ UI chưa lưu quiz kèm theo) — chịu được.
  const selectedQuestions = useMemo(() => {
    if (!selected) return undefined
    const quiz = (data?.quizzes || []).find((q) => q.id === selected.quizId)
    return Array.isArray(quiz?.questions) ? quiz.questions : undefined
  }, [data, selected])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12 text-[var(--color-muted)]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Đang tải kết quả...
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Segmented filter + search, no card around them */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <EditorialTabBar
          tabs={TABS.map((t) => ({
            id: t.id,
            label: `${t.label} · ${t.id === 'all' ? mine.length : filterByTab(mine, t.id).length}`,
          }))}
          active={tab}
          onChange={setTab}
        />
        <div className="relative min-w-[200px] max-w-xs flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <Input
            placeholder="Tìm theo tên hoặc bài..."
            aria-label="Tìm kết quả quiz"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="cbt-input-pill pl-10"
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Danh sách */}
        <div className="cbt-stagger space-y-2 lg:col-span-1">
          {filtered.length === 0 ? (
            <EditorialEmpty icon={Inbox} message="Không có kết quả quiz nào." />
          ) : (
            filtered.map((a) => (
              <QuizResultRow
                key={a.id}
                assignment={a}
                isSelected={selected?.id === a.id}
                onSelect={() => setSelectedId(a.id)}
              />
            ))
          )}
        </div>

        {/* Chi tiết — key bắt buộc để remount khi đổi người (như SubmissionDetail) */}
        <div className="lg:col-span-2">
          {selected ? (
            <QuizResultDetail
              key={selected.id}
              assignment={selected}
              questions={selectedQuestions}
            />
          ) : (
            <EditorialEmpty message="Chọn một bài bên trái để xem kết quả." className="py-16" />
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * @param {object} props
 * @param {import('@/features/quiz/domain/quizResultInbox').InboxAssignment} props.assignment
 * @param {boolean} props.isSelected
 * @param {function} props.onSelect
 */
function QuizResultRow({ assignment: a, isSelected, onSelect }) {
  const status = INBOX_STATUS[a.status] || INBOX_STATUS.assigned
  const { result } = useAssignmentResult(a.id)
  const score = displayedScore(a, result)

  return (
    <Button
      variant="ghost"
      onClick={onSelect}
      aria-current={isSelected}
      className={cn(
        'h-auto w-full flex-col items-stretch gap-0 rounded-2xl p-3 text-left font-normal whitespace-normal',
        isSelected
          ? 'bg-brand-600/[0.08] ring-1 ring-brand-600/30 hover:bg-brand-600/[0.1]'
          : 'bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.05)] hover:bg-slate-50',
      )}
    >
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
          {a.clientName?.charAt(0) || '?'}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-bold">{a.clientName}</div>
          <div className="truncate text-xs text-[var(--color-muted)]">
            {assignmentTitle(a)}
          </div>
        </div>
        {score !== null ? (
          <Badge variant={status.variant}>{score}%</Badge>
        ) : (
          <Badge variant={status.variant}>{status.label}</Badge>
        )}
      </div>
      <div className="mt-1 flex items-center gap-1 text-[11px] text-[var(--color-muted)]">
        <Clock className="h-3 w-3" />
        {a.completedAt
          ? `Nộp ${formatDate(a.completedAt)}`
          : `Hạn ${formatDate(a.dueDate)}`}
      </div>
    </Button>
  )
}

/**
 * Panel chi tiết — read-only, không có nút chấm/ghi điểm.
 *
 * @param {object} props
 * @param {import('@/features/quiz/domain/quizResultInbox').InboxAssignment} props.assignment
 * @param {object[]} [props.questions]
 */
function QuizResultDetail({ assignment: a, questions }) {
  const status = INBOX_STATUS[a.status] || INBOX_STATUS.assigned
  const { result, isLoading } = useAssignmentResult(a.id)
  const detailed = hasPerQuestion(result)
  const score = displayedScore(a, result)

  return (
    <section className="cbt-surface space-y-4 p-6">
        {/* Header */}
        <div className="flex items-center gap-3 rounded-lg bg-brand-50 p-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-eduwell text-white">
            <ListChecks className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold">{assignmentTitle(a)}</div>
            <div className="text-xs text-[var(--color-muted)]">
              {a.clientName} • Hạn {formatDate(a.dueDate)}
            </div>
          </div>
          <Badge variant={status.variant}>
            {status.icon} {status.label}
          </Badge>
        </div>

        {/* Bảng điểm tự chấm */}
        {a.status === 'assigned' || a.status === 'in_progress' || isLoading ? (
          <div className="flex items-center gap-3 rounded-lg border border-dashed border-[var(--color-border)] p-4 text-sm text-[var(--color-muted)]">
            <Clock className="h-5 w-5 shrink-0" />
            {isLoading
              ? 'Đang tải kết quả…'
              : 'Bệnh nhân chưa nộp bài — hệ thống sẽ hiện điểm ngay khi họ bấm "Nộp bài".'}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
            <div className="flex items-center gap-2">
              {score !== null && score >= 70 ? (
                <CheckCircle2 className="h-6 w-6 text-emerald-600" />
              ) : (
                <XCircle className="h-6 w-6 text-red-500" />
              )}
              <div>
                <div className="text-xs font-semibold text-emerald-800">
                  Điểm tự chấm
                </div>
                <div className="text-2xl font-bold text-emerald-900">
                  {score !== null ? `${score}%` : 'Chưa có điểm'}
                </div>
              </div>
            </div>
            {result?.score !== undefined && result?.total !== undefined && (
              <div className="text-right text-xs text-emerald-800">
                {result.score}/{result.total} điểm
                <div className="mt-0.5">
                  Nộp lúc {formatDate(result.submittedAt ?? result.completedAt)}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Chi tiết từng câu */}
        {detailed ? (
          <PerQuestionList result={result} questions={questions} />
        ) : (
          a.status === 'completed' &&
            !isLoading && (
              <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <ClipboardList className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <div className="font-bold">Chưa có chi tiết từng câu</div>
                  <p className="mt-1 text-xs">
                    Bài này chỉ có tổng điểm trong dữ liệu mẫu. Chi tiết từng câu
                    sẽ xuất hiện sau khi bệnh nhân tự làm bài trên hệ thống.
                  </p>
                </div>
              </div>
            )
        )}
    </section>
  )
}

/**
 * Danh sách câu hỏi dạng thu gọn, mở rộng để xem giải thích.
 * Mượn cấu trúc từ `QuizResults.jsx` nhưng bỏ phần dành cho client (nút "Làm
 * lại", văn phong khen/ nhắc) vì đây là màn hình của tham vấn viên.
 *
 * @param {object} props
 * @param {{ perQuestion: object[], submittedAt?: string }} props.result
 * @param {object[]} [props.questions] - câu hỏi gốc để lấy `prompt`
 */
function PerQuestionList({ result, questions }) {
  const [expandedId, setExpandedId] = useState(null)

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-bold">Chi tiết từng câu</h3>
      {result.perQuestion.map((pq, i) => {
        const question = questions?.[i]
        const isOpen = expandedId === pq.id
        const labels = describeAnswer(pq, question)
        return (
          <div key={pq.id} className="overflow-hidden rounded-2xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.05)]">
            <Button
              variant="ghost"
              aria-expanded={isOpen}
              onClick={() => setExpandedId(isOpen ? null : pq.id)}
              className="h-auto w-full justify-start gap-2 rounded-none p-3 text-left font-normal whitespace-normal active:scale-100"
            >
              {pq.isCorrect ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
              ) : (
                <XCircle className="h-5 w-5 shrink-0 text-red-500" />
              )}
              <span className="text-xs text-[var(--color-muted)]">
                {TYPE_LABELS[pq.type]?.icon}
              </span>
              <span className="flex-1 truncate text-sm">
                {question?.prompt || `Câu ${i + 1}`}
              </span>
              <Badge
                variant={pq.isCorrect ? 'success' : 'danger'}
                className="text-[11px]"
              >
                +{pq.earned}/{pq.points}
              </Badge>
              {isOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </Button>
            {isOpen && (
              <div className="space-y-2 border-t border-slate-900/[0.06] bg-slate-50/70 p-3 text-xs">
                <div>
                  <strong className="text-[var(--color-muted)]">Trả lời: </strong>
                  <span className="break-words">{labels.answer}</span>
                </div>
                {labels.hasCorrect && (
                  <div>
                    <strong className="text-[var(--color-muted)]">Đáp án: </strong>
                    <span className="break-words">{labels.correct}</span>
                  </div>
                )}
                {pq.explanation && (
                  <div className="rounded-md border border-blue-200 bg-blue-50 p-2 text-blue-900">
                    <strong>Giải thích:</strong> {pq.explanation}
                  </div>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
