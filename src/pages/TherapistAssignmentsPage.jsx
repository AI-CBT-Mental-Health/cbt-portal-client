/**
 * @file TherapistAssignmentsPage — trung tâm bài tập cho tham vấn viên.
 *
 * LÝ DO TÁCH RA KHỎI TRANG "CHƯƠNG TRÌNH GIẢNG DẠY":
 * Giao bài tập là việc độc lập với chương trình điều trị — tham vấn viên có thể giao bài
 * cho bệnh nhân bất kể bệnh nhân có đang theo chương trình nào hay không. Trước
 * đây nút giao chỉ nằm trong `/therapist/courses` nên tìm rất khó, và không
 * có chỗ nào xem lại "đã giao gì, ai làm được mấy điểm".
 *
 * 2 tab:
 *   - "Bài tập đã giao": danh sách + bộ lọc + số liệu tổng quan
 *   - "Soạn mới": QuizBuilder (thủ công / Excel / AI sinh tự động)
 *
 * Nhân vật chính: hàng đợi bài tập đã giao và trạng thái nộp của từng bài.
 * Bốn tile số liệu (quá hạn tô màu) → segmented lọc trạng thái → inset list
 * với Badge trạng thái và điểm lớn bên phải. "Giao bài mới" là nút thật
 * mở `QuizAssignmentDialog`. Tab "Soạn mới" vẫn dùng `QuizBuilder`.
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
  Alert,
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

const STATUS_BADGE = {
  slate: 'outline',
  amber: 'warning',
  rose: 'danger',
  emerald: 'success',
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
    <div className="mx-auto w-full max-w-5xl space-y-8 py-6 sm:py-8">
      <EditorialHero
        className="max-w-none"
        title="Bài tập"
        em="đã giao"
        description="Theo dõi ai đã nộp, ai quá hạn. Soạn quiz thủ công, từ Excel hoặc nhờ AI rồi giao thẳng cho khách hàng."
        actions={
          <Button variant="brand" className="rounded-full" onClick={() => setDialogOpen(true)}>
            <Plus aria-hidden="true" /> Giao bài mới
          </Button>
        }
      />

      <section
        aria-label="Tổng quan bài tập"
        className="ed-rise grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        <EditorialStat icon={Send} value={isLoading ? null : stats.total} caption="Đã giao" />
        <EditorialStat
          icon={CheckCircle2}
          value={isLoading ? null : stats.completed}
          suffix={`/ ${stats.total}`}
          caption="Đã nộp"
        />
        <EditorialStat
          icon={TriangleAlert}
          value={isLoading ? null : stats.overdue}
          caption="Quá hạn"
          severity={stats.overdue > 0 ? (stats.overdue > 3 ? 'severe' : 'moderate') : null}
        />
        <EditorialStat
          icon={Sparkles}
          value={isLoading ? null : stats.avgScore != null ? stats.avgScore : null}
          suffix="%"
          caption="Điểm trung bình"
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
      <div className="space-y-3">
        <EditorialTabBar
          tabs={STATUS_TABS.map((s) => ({ id: s.id, label: `${s.label} (${counts[s.id] ?? 0})` }))}
          active={status}
          onChange={setStatus}
        />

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
              <SelectTrigger aria-label="Lọc theo chương trình điều trị" className="w-full">
                <SelectValue placeholder="— Mọi chương trình điều trị —" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">— Mọi chương trình điều trị —</SelectItem>
                {curricula.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.shortTitle || c.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {isLoading ? (
        <EditorialEmpty eyebrow="Đang tải" message="Đang lấy danh sách bài tập." />
      ) : visible.length === 0 ? (
        <EmptyState onCreate={onOpenDialog} hasAny={all.length > 0} />
      ) : (
        <EditorialSection
          title="Danh sách bài tập"
          meta={`${visible.length} bài`}
          animationDelay={200}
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
      <Alert variant="brand" className="flex flex-wrap items-center gap-3 rounded-2xl">
        <Bot className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-brand-900">Giao cho nhiều người</div>
          <p className="text-sm text-slate-700">
            Ba bước: dựng bài, chọn khách hàng, xác nhận. Có hạn nộp và phiên điều trị tương ứng.
          </p>
        </div>
        <Button variant="tinted" size="sm" onClick={onOpenWizard}>
          <FileQuestion aria-hidden="true" /> Mở trình giao bài
        </Button>
      </Alert>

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
    <EditorialRow>
      <div className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: dot }}
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="truncate text-[15px] font-medium text-slate-900">
              {assignment.quizTitle || assignment.title || 'Bài tập'}
            </span>
            <Badge variant={STATUS_BADGE[tone]}>{meta.label}</Badge>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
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
          <span className="shrink-0 text-2xl font-semibold leading-none tracking-[-0.02em] text-slate-900 tabular-nums">
            {assignment.score}
            <span className="ml-0.5 text-sm font-medium text-slate-400">%</span>
          </span>
        )}
      </div>
    </EditorialRow>
  )
}

function EmptyState({ onCreate, hasAny }) {
  return (
    <EditorialEmpty
      icon={FileQuestion}
      eyebrow={hasAny ? 'Không có kết quả' : 'Chưa giao bài nào'}
      message={
        hasAny
          ? 'Không có bài nào khớp bộ lọc. Thử đổi trạng thái hoặc xoá ô tìm kiếm.'
          : 'Tạo quiz thủ công, import từ Excel, hoặc để AI sinh hộ bạn.'
      }
      cta={
        !hasAny ? (
          <Button variant="tinted" size="sm" onClick={onCreate}>
            <Plus aria-hidden="true" /> Giao bài tập đầu tiên
          </Button>
        ) : null
      }
    />
  )
}
