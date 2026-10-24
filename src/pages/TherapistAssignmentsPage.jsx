/**
 * @file TherapistAssignmentsPage — trung tâm bài tập cho tham vấn viên.
 *
 * LÝ DO TÁCH RA KHỎI TRANG "CHƯƠNG TRÌNH GIẢNG DẠY":
 * Giao bài tập là việc độc lập với chương trình giảng dạy — tham vấn viên có thể giao bài
 * cho bệnh nhân bất kể bệnh nhân có đang theo chương trình nào hay không. Trước
 * đây nút giao chỉ nằm trong `/therapist/courses` nên tìm rất khó, và không
 * có chỗ nào xem lại "đã giao gì, ai làm được mấy điểm".
 *
 * 2 tab:
 *   - "Bài tập đã giao": danh sách + bộ lọc + số liệu tổng quan
 *   - "Soạn mới": QuizBuilder (thủ công / Excel / AI sinh tự động)
 *
 * EDITORIAL REDESIGN (Phase 3a):
 *  - Hero cũ (cbt-section-heading) → EditorialHero serif 44px.
 *  - 4 StatCard box → EditorialStat 4-up với serif 42px.
 *  - Tab cũ → EditorialTabBar underline.
 *  - Filter "rounded-full bg-eduwell" pill → EditorialTabBar-style underline.
 *  - Assignment row "rounded-lg border bg-surface-2" → EditorialRowList divide-y.
 *  - StatCard, EmptyState component bị bỏ.
 *  - ComposeTab giữ nguyên `QuizBuilder` (out of scope).
 */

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
import { useMemo, useState } from 'react'

import {
  Badge,
  Button,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialStat,
  EditorialTabBar,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import { formatDate } from '@/core/format'
import { useCurricula } from '@/features/curricula/data/useCurricula'
import { useQuizAssignment } from '@/features/quiz/data/useQuizAssignment'
import { useQuizzes } from '@/features/quiz/data/useQuizzes'
import {
  countByStatus,
  filterAssignments,
  statusMeta,
  summarize,
} from '@/features/quiz/domain/assignmentFilters'
import { QuizAssignmentDialog } from '@/features/quiz/ui/QuizAssignmentDialog'
import { QuizBuilder } from '@/features/quiz/ui/QuizBuilder'
import { cn } from '@/lib/utils'

const STATUS_TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'assigned', label: 'Chờ nộp' },
  { id: 'in_progress', label: 'Đang làm' },
  { id: 'overdue', label: 'Quá hạn' },
  { id: 'completed', label: 'Đã nộp' },
]

const PAGE_TABS = [
  { id: 'assigned', label: 'Bài tập đã giao' },
  { id: 'compose', label: 'Soạn mới' },
]

const STATUS_TONE = {
  assigned: 'slate',
  in_progress: 'amber',
  overdue: 'rose',
  completed: 'emerald',
}

const STATUS_DOT = {
  slate: '#64748b',
  amber: '#f59e0b',
  rose: '#ef4444',
  emerald: '#10b981',
}

export function TherapistAssignmentsPage() {
  const [tab, setTab] = useState('assigned')
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [courseId, setCourseId] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)

  const { data, isLoading } = useQuizzes()
  const { data: curriculaData } = useCurricula()
  const { handleQuizSubmit } = useQuizAssignment()

  // useMemo riêng cho `all` để identity ổn định giữa các render — nếu không,
  // dependency của các useMemo bên dưới đổi mỗi lần render
  // (cảnh báo react-hooks/exhaustive-deps).
  const all = useMemo(() => data?.assignments || [], [data])
  const curricula = useMemo(() => curriculaData?.curricula || [], [curriculaData])

  const counts = useMemo(() => countByStatus(all), [all])
  const stats = useMemo(() => summarize(all), [all])

  const visible = useMemo(
    () => filterAssignments(all, { status, search, courseId }),
    [all, status, search, courseId],
  )

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow="Bài tập."
        title="Quản lý"
        em="bài tập"
        description="Soạn quiz bằng tay, import từ Excel, hoặc để AI tự sinh — rồi giao thẳng cho bệnh nhân và theo dõi kết quả tại đây."
        cta={{ label: 'Giao bài mới', href: '/therapist/assignments' }}
      />

      {/* Stats — 4 EditorialStat */}
      <section
        className="ed-rise grid gap-8 sm:grid-cols-2 lg:grid-cols-4"
        style={{ animationDelay: '120ms' }}
      >
        <EditorialStat
          value={isLoading ? null : stats.total}
          caption="Đã giao"
        />
        <EditorialStat
          value={isLoading ? null : `${stats.completed}/${stats.total}`}
          caption="Đã nộp"
          severity={stats.completed === stats.total && stats.total > 0 ? 'mild' : null}
        />
        <EditorialStat
          value={isLoading ? null : stats.overdue}
          caption="Quá hạn"
          severity={stats.overdue > 0 ? (stats.overdue > 3 ? 'severe' : 'moderate') : null}
        />
        <EditorialStat
          value={isLoading ? null : stats.avgScore != null ? `${stats.avgScore}%` : '—'}
          caption="Điểm TB"
        />
      </section>

      <EditorialTabBar
        tabs={PAGE_TABS.map((t) => ({
          id: t.id,
          label: t.id === 'assigned' ? `${t.label} (${all.length})` : t.label,
        }))}
        active={tab}
        onChange={setTab}
      />

      {tab === 'compose' ? (
        <ComposeTab onOpenWizard={() => setDialogOpen(true)} />
      ) : (
        <AssignmentsBody
          visible={visible}
          all={all}
          isLoading={isLoading}
          counts={counts}
          curricula={curricula}
          status={status}
          setStatus={setStatus}
          search={search}
          setSearch={setSearch}
          courseId={courseId}
          setCourseId={setCourseId}
          onOpenDialog={() => setDialogOpen(true)}
        />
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

/* === Body cho tab "Bài tập đã giao" ====================================== */

function AssignmentsBody({
  visible,
  all,
  isLoading,
  counts,
  curricula,
  status,
  setStatus,
  search,
  setSearch,
  courseId,
  setCourseId,
  onOpenDialog,
}) {
  return (
    <div className="space-y-6">
      {/* Filter + search row */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 text-[13px]">
          <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400">
            Trạng thái
          </span>
          {STATUS_TABS.map((s) => {
            const selected = status === s.id
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStatus(s.id)}
                aria-pressed={selected}
                className={cn(
                  'relative -mb-px border-b-2 pb-1 transition',
                  selected
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-400 hover:text-slate-700',
                )}
              >
                {s.label}
                <span className="ml-1.5 text-[11px] uppercase tracking-[0.14em] opacity-80">
                  ({counts[s.id] ?? 0})
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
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
          <div className="max-w-[220px]">
            <Select value={courseId} onValueChange={setCourseId}>
              <SelectTrigger
                aria-label="Lọc theo chương trình giảng dạy"
                className="h-10 w-full rounded-none border-0 border-b border-slate-300 bg-transparent px-1 text-sm shadow-none focus:border-brand-600 focus:ring-0 data-[placeholder]:text-[var(--color-muted)]"
              >
                <SelectValue placeholder="— Mọi chương trình giảng dạy —" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">— Mọi chương trình giảng dạy —</SelectItem>
                {curricula.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.shortTitle || c.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button variant="brand" onClick={onOpenDialog} className="gap-1.5">
            <Plus className="h-4 w-4" /> Giao bài mới
          </Button>
        </div>
      </div>

      {/* List */}
      {isLoading ? (
        <EditorialEmpty eyebrow="Tải..." message="Đang lấy danh sách bài tập." />
      ) : visible.length === 0 ? (
        <EmptyState onCreate={onOpenDialog} hasAny={all.length > 0} />
      ) : (
        <EditorialSection
          title="Danh sách bài tập"
          animationDelay={200}
          className="border-b-0"
        >
          <EditorialRowList stagger={240} increment={50} scroll="Danh sách bài tập">
            {visible.map((a) => (
              <AssignmentRow key={a.id} assignment={a} />
            ))}
          </EditorialRowList>
        </EditorialSection>
      )}
    </div>
  )
}

/* === Compose tab (QuizBuilder) — giữ nguyên theo risk flag ============== */

function ComposeTab({ onOpenWizard }) {
  return (
    <div className="space-y-4">
      <aside className="border-l border-brand-300 bg-brand-50/40 px-4 py-3 text-[14px] leading-relaxed text-slate-700">
        <div className="mb-1 inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">
          <Bot className="h-3 w-3" /> Giao nhiều người
        </div>
        <p>
          Wizard 3 bước: dựng bài → tick bệnh nhân → xác nhận. Có hạn nộp và
          buổi học tương ứng.{' '}
          <button
            type="button"
            onClick={onOpenWizard}
            className="group inline-flex items-center gap-1 border-b border-slate-900 pb-0.5 font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
          >
            <FileQuestion className="h-3.5 w-3.5" /> Mở wizard giao bài
          </button>
        </p>
      </aside>

      <QuizBuilder initialQuiz={{ title: '' }} onSave={onOpenWizard} onAssign={onOpenWizard} />
    </div>
  )
}

/* === Row 1 assignment =================================================== */

function AssignmentRow({ assignment }) {
  const meta = statusMeta(assignment)
  const tone = STATUS_TONE[assignment.status] || 'slate'
  const dot = STATUS_DOT[tone] || STATUS_DOT.slate
  return (
    <EditorialRow interactive>
      <div className="flex flex-wrap items-center gap-4">
        {/* Status dot */}
        <span
          aria-hidden="true"
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: dot }}
        />

        {/* Title + meta */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span
              className="truncate text-[16px] font-medium text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {assignment.quizTitle || assignment.title || 'Bài tập'}
            </span>
            <span
              className="text-[11px] uppercase tracking-[0.14em]"
              style={{ color: dot }}
            >
              {meta.label}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3 w-3" />
              {assignment.clientName || 'Bệnh nhân'}
            </span>
            {assignment.dueDate && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" /> hạn {formatDate(assignment.dueDate)}
              </span>
            )}
            {assignment.courseId && (
              <span className="inline-flex items-center gap-1">
                <GraduationCap className="h-3 w-3" /> {assignment.courseId}
                {assignment.sessionNumber ? ` · buổi ${assignment.sessionNumber}` : ''}
              </span>
            )}
          </div>
        </div>

        {/* Score */}
        {assignment.score != null && (
          <span
            className="text-[22px] font-medium leading-none tabular-nums"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {assignment.score}
            <span className="ml-0.5 text-sm text-slate-400">%</span>
          </span>
        )}
      </div>
    </EditorialRow>
  )
}

function EmptyState({ onCreate, hasAny }) {
  return (
    <EditorialEmpty
      eyebrow={hasAny ? 'Trống.' : 'Mới.'}
      message={
        hasAny
          ? 'Không có bài nào khớp bộ lọc. Thử đổi trạng thái hoặc xoá ô tìm kiếm.'
          : 'Tạo quiz thủ công, import từ Excel, hoặc để AI sinh hộ bạn.'
      }
      cta={
        !hasAny ? (
          <Button variant="brand" onClick={onCreate} className="gap-1.5">
            <Plus className="h-4 w-4" /> Giao bài tập đầu tiên
          </Button>
        ) : null
      }
    />
  )
}
