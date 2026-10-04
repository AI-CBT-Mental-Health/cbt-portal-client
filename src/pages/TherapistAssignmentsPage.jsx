/**
 * @file TherapistAssignmentsPage — trung tâm bài tập cho tham vấn viên.
 *
 * LÝ DO TÁCH RA KHỎI TRANG "KHOÁ HỌC":
 * Giao bài tập là việc độc lập với khóa học — tham vấn viên có thể giao bài
 * cho bệnh nhân bất kể bệnh nhân có đang theo chương trình nào hay không. Trước
 * đây nút giao chỉ nằm trong `/therapist/courses` nên tìm rất khó, và không
 * có chỗ nào xem lại "đã giao gì, ai làm được mấy điểm".
 *
 * 2 tab:
 *   - "Bài tập đã giao": danh sách + bộ lọc + số liệu tổng quan
 *   - "Soạn mới": QuizBuilder (thủ công / Excel / AI sinh tự động)
 */

import { useMemo, useState } from 'react'
import {
  Bot,
  CheckCircle2,
  Clock,
  FileQuestion,
  GraduationCap,
  Plus,
  Search,
  Send,
  Sparkles,
  TriangleAlert,
  Users,
} from 'lucide-react'

import { Badge, Button, Card, CardContent, Input } from '@/components/ui'
import { QuizAssignmentDialog } from '@/features/quiz/ui/QuizAssignmentDialog'
import { QuizBuilder } from '@/features/quiz/ui/QuizBuilder'
import { useQuizAssignment } from '@/features/quiz/data/useQuizAssignment'
import { useQuizzes } from '@/features/quiz/data/useQuizzes'
import { useCurricula } from '@/features/curricula/data/useCurricula'
import {
  countByStatus,
  filterAssignments,
  statusMeta,
  summarize,
} from '@/features/quiz/domain/assignmentFilters'
import { formatDate } from '@/core/format'
import { cn } from '@/lib/utils'

const STATUS_TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'assigned', label: 'Chờ nộp' },
  { id: 'in_progress', label: 'Đang làm' },
  { id: 'overdue', label: 'Quá hạn' },
  { id: 'completed', label: 'Đã nộp' },
]

export function TherapistAssignmentsPage() {
  const [tab, setTab] = useState('assigned')
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [courseId, setCourseId] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)

  const { data, isLoading } = useQuizzes()
  const { data: curriculaData } = useCurricula()
  const { handleQuizSubmit } = useQuizAssignment()

  const all = data?.assignments || []
  const curricula = curriculaData?.curricula || []

  const counts = useMemo(() => countByStatus(all), [all])
  const stats = useMemo(() => summarize(all), [all])

  const visible = useMemo(
    () => filterAssignments(all, { status, search, courseId }),
    [all, status, search, courseId],
  )

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Bài tập</h6>
        <h4>Quản lý <em>bài tập</em></h4>
        <p>
          Soạn quiz bằng tay, import từ Excel, hoặc để AI tự sinh — rồi giao
          thẳng cho bệnh nhân và theo dõi kết quả tại đây.
        </p>
      </div>

      {/* Thẻ thống kê */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={<Send className="h-4 w-4" />} label="Đã giao" value={stats.total} />
        <StatCard
          icon={<CheckCircle2 className="h-4 w-4" />}
          label="Đã nộp"
          value={`${stats.completed}/${stats.total}`}
          tone="emerald"
        />
        <StatCard
          icon={<TriangleAlert className="h-4 w-4" />}
          label="Quá hạn"
          value={stats.overdue}
          tone={stats.overdue > 0 ? 'red' : 'default'}
        />
        <StatCard
          icon={<Sparkles className="h-4 w-4" />}
          label="Điểm TB"
          value={stats.avgScore != null ? `${stats.avgScore}%` : '—'}
        />
      </div>

      {/* Tabs chính */}
      <div className="flex gap-2 border-b border-[var(--color-border)]">
        {[
          { id: 'assigned', label: 'Bài tập đã giao', icon: Send, count: all.length },
          { id: 'compose', label: 'Soạn mới', icon: Plus },
        ].map((t) => {
          const Icon = t.icon
          const active = tab === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                'flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition',
                active
                  ? 'border-brand-500 text-brand-700'
                  : 'border-transparent text-[var(--color-muted)] hover:text-brand-900',
              )}
            >
              <Icon className="h-4 w-4" />
              {t.label}
              {t.count != null && (
                <Badge variant="info" className="ml-1">
                  {t.count}
                </Badge>
              )}
            </button>
          )
        })}
      </div>

      {tab === 'compose' ? (
        <ComposeTab onOpenWizard={() => setDialogOpen(true)} />
      ) : (
        <Card>
          <CardContent className="space-y-4 p-5">
            {/* Bộ lọc */}
            <div className="flex flex-wrap items-center gap-2">
              {STATUS_TABS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStatus(s.id)}
                  aria-pressed={status === s.id}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-medium transition',
                    status === s.id
                      ? 'border-brand-500 bg-eduwell text-white'
                      : 'border-[var(--color-border)] bg-white text-[var(--color-muted)] hover:border-brand-300 hover:text-brand-700',
                  )}
                >
                  {s.label}
                  <span className="ml-1 opacity-80">({counts[s.id] ?? 0})</span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="relative min-w-[200px] flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]"
                  aria-hidden="true"
                />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm theo tên bài hoặc tên bệnh nhân…"
                  className="pl-9"
                  aria-label="Tìm bài tập"
                />
              </div>
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="cbt-input-pill h-10 w-full max-w-[220px] text-sm"
                aria-label="Lọc theo khóa học"
              >
                <option value="">— Mọi khóa học —</option>
                {curricula.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.shortTitle || c.title}
                  </option>
                ))}
              </select>
              <Button variant="brand" onClick={() => setDialogOpen(true)}>
                <Plus className="mr-1.5 h-4 w-4" /> Giao bài mới
              </Button>
            </div>

            {/* Danh sách */}
            {isLoading ? (
              <div className="cbt-skeleton h-40 rounded-2xl" />
            ) : visible.length === 0 ? (
              <EmptyState onCreate={() => setDialogOpen(true)} hasAny={all.length > 0} />
            ) : (
              <div className="space-y-2">
                {visible.map((a) => (
                  <AssignmentRow key={a.id} assignment={a} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <QuizAssignmentDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        courseContext={{ title: 'Bài tập', courseId: courseId || undefined }}
        onSubmit={handleQuizSubmit}
      />
    </div>
  )
}

function ComposeTab({ onOpenWizard }) {
  return (
    <div className="space-y-4">
      <Card className="border-l-4 border-l-brand-500 bg-gradient-to-r from-brand-50 to-white">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-eduwell text-white shadow-glow-brand">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h4 className="font-bold">Muốn giao nhiều người cùng lúc?</h4>
              <p className="text-xs text-[var(--color-muted)]">
                Wizard 3 bước: dựng bài → tick bệnh nhân → xác nhận. Có hạn nộp và
                buổi học tương ứng.
              </p>
            </div>
          </div>
          <Button variant="brand" onClick={onOpenWizard}>
            <FileQuestion className="mr-1.5 h-4 w-4" /> Mở wizard giao bài
          </Button>
        </CardContent>
      </Card>

      <QuizBuilder
        initialQuiz={{ title: '' }}
        onSave={onOpenWizard}
        onAssign={onOpenWizard}
      />
    </div>
  )
}

function AssignmentRow({ assignment }) {
  const meta = statusMeta(assignment)
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3 transition hover:border-brand-300">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate font-semibold">
            {assignment.quizTitle || assignment.title || 'Bài tập'}
          </span>
          <Badge variant={meta.variant} className="text-[10px]">
            {meta.label}
          </Badge>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--color-muted)]">
          <span className="flex items-center gap-1">
            <Users className="h-3 w-3" /> {assignment.clientName || 'Bệnh nhân'}
          </span>
          {assignment.dueDate && (
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" /> hạn {formatDate(assignment.dueDate)}
            </span>
          )}
          {assignment.courseId && (
            <span className="flex items-center gap-1">
              <GraduationCap className="h-3 w-3" /> {assignment.courseId}
              {assignment.sessionNumber ? ` · buổi ${assignment.sessionNumber}` : ''}
            </span>
          )}
          {assignment.score != null && (
            <span className="font-bold text-brand-700">{assignment.score}%</span>
          )}
        </div>
      </div>
    </div>
  )
}

function StatCard({ icon, label, value, tone = 'default' }) {
  const tones = {
    default: 'text-brand-500',
    emerald: 'text-emerald-500',
    red: 'text-red-500',
  }
  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-white p-4">
      <div className={cn('flex items-center gap-1.5 text-xs', tones[tone])}>
        {icon}
        {label}
      </div>
      <div className="mt-1 text-2xl font-bold text-[var(--color-text)]">{value}</div>
    </div>
  )
}

function EmptyState({ onCreate, hasAny }) {
  return (
    <div className="rounded-lg border border-dashed border-[var(--color-border)] p-10 text-center">
      <FileQuestion className="mx-auto h-10 w-10 text-[var(--color-muted)]" />
      <h3 className="mt-2 text-base font-bold">
        {hasAny ? 'Không có bài nào khớp bộ lọc' : 'Chưa giao bài tập nào'}
      </h3>
      <p className="mt-1 text-sm text-[var(--color-muted)]">
        {hasAny
          ? 'Thử đổi trạng thái hoặc xoá ô tìm kiếm.'
          : 'Tạo quiz thủ công, import từ Excel, hoặc để AI sinh hộ bạn.'}
      </p>
      {!hasAny && (
        <Button variant="brand" className="mt-4" onClick={onCreate}>
          <Plus className="mr-1.5 h-4 w-4" /> Giao bài tập đầu tiên
        </Button>
      )}
    </div>
  )
}
