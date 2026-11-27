import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileQuestion,
  GraduationCap,
  Loader2,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useId, useState } from 'react'

import {
  Badge,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
  Label,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  notify,
} from '@/components/ui'
import { apiFetch } from '@/core/http/httpClient'
import { useAddSystemEvent } from '@/features/chat/data/useSystemEvents'
import { useMyCurricula } from '@/features/curricula/data/useMyCurricula'
import { useAssignQuiz, useQuizzes } from '@/features/quiz/data/useQuizzes'

/** Inset-grouped list row: full-width, hairline-separated, left-aligned. */
const ROW_BUTTON =
  'group h-auto w-full items-start justify-start gap-3 whitespace-normal rounded-none px-4 py-3 text-left font-normal hover:bg-slate-900/[0.035] active:scale-[0.99] disabled:opacity-60'

/**
 * @file AssignDialog — counselor giao chương trình điều trị / bài tập / quiz ngay trong
 * session chat, không phải mở trang courses riêng (đã bỏ `/therapist/courses`).
 *
 * UI dùng Shadcn primitives: `Dialog` + `Tabs` (3 tab) + `Card` + `Badge`.
 * Sau khi giao thành công → ghi 1 system event qua API
 * `POST /chat/threads/:id/system-events` để cả counselor & client đều thấy
 * feedback anchor link trong cùng thread chat.
 *
 * @param {object} props
 * @param {string} props.threadId    - ID thread chat
 * @param {string} props.clientId    - ID client trong thread
 * @param {string} props.counselorId - ID counselor đang đăng nhập
 * @param {function} [props.onAssigned] - optional callback sau khi giao
 */
export function AssignDialog({ threadId, clientId, counselorId, onAssigned }) {
  const [open, setOpen] = useState(false)
  const addSystemEvent = useAddSystemEvent(threadId)
  const handleAssigned = (item, kind) => {
    // Ghi system event để cả 2 bên thấy anchor link trong chat.
    addSystemEvent.mutate({
      kind,
      title: item.title,
      linkTarget:
        kind === 'quiz'
          ? '/client/sessions?tab=mine'
          : `/client/sessions?invitation=${encodeURIComponent(item.enrollmentId)}`,
    })
    onAssigned?.(item, kind)
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          size="sm"
          variant="brand"
          title="Giao chương trình điều trị, bài tập hoặc quiz cho bệnh nhân đang chat"
          data-testid="btn-assign-open"
        >
          <Send className="h-4 w-4" /> Giao bài
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl" data-testid="assign-dialog">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-brand-600" />
            Giao bài trong session chat
          </DialogTitle>
          <DialogDescription>
            Mọi thứ giao cho bệnh nhân sẽ hiện ngay trong cả cuộc trò chuyện này và trang chương
            trình của họ.
          </DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="curriculum" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="curriculum" data-testid="tab-curriculum">
              <BookOpen className="h-3.5 w-3.5" /> Chương trình điều trị
            </TabsTrigger>
            <TabsTrigger value="quiz" data-testid="tab-quiz">
              <FileQuestion className="h-3.5 w-3.5" /> Quiz
            </TabsTrigger>
            <TabsTrigger value="create" data-testid="tab-create">
              <Sparkles className="h-3.5 w-3.5" /> Tạo nhanh
            </TabsTrigger>
          </TabsList>

          <TabsContent value="curriculum" className="max-h-[55vh] overflow-y-auto">
            <CurriculumTab
              clientId={clientId}
              counselorId={counselorId}
              onAssigned={(item) => {
                handleAssigned(item, 'curriculum')
                setOpen(false)
              }}
            />
          </TabsContent>

          <TabsContent value="quiz" className="max-h-[55vh] overflow-y-auto">
            <QuizTab
              clientId={clientId}
              onAssigned={(item) => {
                handleAssigned(item, 'quiz')
                setOpen(false)
              }}
            />
          </TabsContent>

          <TabsContent value="create" className="max-h-[55vh] overflow-y-auto">
            <CreateCurriculumTab
              clientId={clientId}
              counselorId={counselorId}
              onAssigned={(item) => {
                handleAssigned(item, 'curriculum')
                setOpen(false)
              }}
            />
          </TabsContent>
        </Tabs>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ─────────────── Tab 1: chọn từ khoá có sẵn ─────────────── */

function CurriculumTab({ clientId, counselorId, onAssigned }) {
  const { data: mineData, isLoading } = useMyCurricula()
  const myCourses = mineData?.curricula || []
  const [submitting, setSubmitting] = useState(null)
  const handleAssign = async (course) => {
    if (submitting) return
    setSubmitting(course.id)
    try {
      const enrollment = await apiFetch('/curricula/enroll', {
        method: 'POST',
        body: JSON.stringify({
          curriculumId: course.id,
          clientId,
          counselorId,
        }),
      })
      notify.success(`Đã giao "${course.title}" cho bệnh nhân.`)
      onAssigned({
        id: course.id,
        title: course.title,
        kind: 'curriculum',
        enrollmentId: enrollment.id,
      })
    } catch (err) {
      notify.error(err?.message || 'Không giao được chương trình điều trị.')
    } finally {
      setSubmitting(null)
    }
  }
  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-8 text-sm text-[var(--color-muted)]">
        <Loader2 className="h-4 w-4 animate-spin" /> Đang tải chương trình điều trị...
      </div>
    )
  }
  if (myCourses.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <p className="text-sm text-[var(--color-muted)]">
            Bạn chưa có chương trình điều trị nào trong kho. Chuyển sang tab{' '}
            <strong>Tạo nhanh</strong> để soạn mới.
          </p>
        </CardContent>
      </Card>
    )
  }
  return (
    <ul className="cbt-surface divide-y divide-slate-900/[0.06] overflow-hidden">
      {myCourses.map((c) => {
        const isSubmitting = submitting === c.id
        return (
          <li key={c.id}>
            <Button
              variant="ghost"
              disabled={!!submitting}
              onClick={() => handleAssign(c)}
              data-testid={`assign-curriculum-${c.id}`}
              className={ROW_BUTTON}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <BookOpen className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-semibold text-slate-900">{c.title}</div>
                {c.summary && (
                  <p className="mt-0.5 line-clamp-2 text-xs text-[var(--color-muted)]">
                    {c.summary}
                  </p>
                )}
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--color-muted)]">
                  <Badge variant="info" className="text-[11px]">
                    {c.sessionCount ?? '—'} buổi
                  </Badge>
                  <Badge variant="outline" className="text-[11px]">
                    {c.sessionDurationMin ?? 50} phút/buổi
                  </Badge>
                </div>
              </div>
              {isSubmitting ? (
                <Badge variant="warning">Đang giao...</Badge>
              ) : (
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[var(--color-muted)] transition-colors group-hover:text-brand-600" />
              )}
            </Button>
          </li>
        )
      })}
    </ul>
  )
}

/* ─────────────── Tab 2: Quiz ─────────────── */

function QuizTab({ clientId, onAssigned }) {
  const { data, isLoading } = useQuizzes()
  const quizzes = (data?.quizzes || []).filter((q) => q.createdByMe !== false)
  const [submitting, setSubmitting] = useState(null)
  const assignMut = useAssignQuiz()
  const handleAssign = async (quiz) => {
    if (submitting) return
    setSubmitting(quiz.id)
    try {
      await assignMut.mutateAsync({
        quizId: quiz.id,
        clientIds: [clientId],
      })
      notify.success(`Đã giao quiz "${quiz.title}".`)
      onAssigned({ id: quiz.id, title: quiz.title, kind: 'quiz' })
    } catch (err) {
      notify.error(err?.message || 'Không giao được quiz.')
    } finally {
      setSubmitting(null)
    }
  }
  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-8 text-sm text-[var(--color-muted)]">
        <Loader2 className="h-4 w-4 animate-spin" /> Đang tải quiz...
      </div>
    )
  }
  if (quizzes.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <p className="text-sm text-[var(--color-muted)]">
            Bạn chưa có quiz nào trong ngân hàng. Tạo quiz ở <strong>Ngân hàng câu hỏi</strong>{' '}
            trong sidebar trước.
          </p>
        </CardContent>
      </Card>
    )
  }
  return (
    <ul className="cbt-surface divide-y divide-slate-900/[0.06] overflow-hidden">
      {quizzes.map((q) => {
        const isSubmitting = submitting === q.id
        return (
          <li key={q.id}>
            <Button
              variant="ghost"
              disabled={!!submitting}
              onClick={() => handleAssign(q)}
              data-testid={`assign-quiz-${q.id}`}
              className={ROW_BUTTON}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white">
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileQuestion className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-semibold text-slate-900">{q.title}</div>
                {q.description && (
                  <p className="mt-0.5 line-clamp-2 text-xs text-[var(--color-muted)]">
                    {q.description}
                  </p>
                )}
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--color-muted)]">
                  <Badge variant="outline" className="text-[11px]">
                    {q.questionCount ?? '—'} câu
                  </Badge>
                  {q.durationMin && (
                    <Badge variant="outline" className="text-[11px]">
                      {q.durationMin} phút
                    </Badge>
                  )}
                </div>
              </div>
              {isSubmitting ? (
                <Badge variant="warning">Đang giao...</Badge>
              ) : (
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[var(--color-muted)] transition-colors group-hover:text-brand-600" />
              )}
            </Button>
          </li>
        )
      })}
    </ul>
  )
}

/* ─────────────── Tab 3: tạo nhanh curriculum ─────────────── */

function CreateCurriculumTab({ clientId, counselorId, onAssigned }) {
  const [meta, setMeta] = useState({
    title: '',
    summary: '',
    sessionDurationMin: 50,
  })
  /**
   * Mỗi buổi = { title, objectives: string[], agenda: string[] }.
   * UI tách mỗi buổi thành 1 accordion với 2 textarea (mỗi dòng = 1 ý/item),
   * counselor có thể thêm/xoá buổi tuỳ ý trước khi giao.
   */
  const [sessions, setSessions] = useState([{ title: 'Buổi 1', objectives: [], agenda: [] }])
  const [submitting, setSubmitting] = useState(false)

  const updateSession = (idx, patch) =>
    setSessions((arr) => arr.map((s, i) => (i === idx ? { ...s, ...patch } : s)))
  const addSession = () =>
    setSessions((arr) => [...arr, { title: `Buổi ${arr.length + 1}`, objectives: [], agenda: [] }])
  const removeSession = (idx) =>
    setSessions((arr) =>
      arr
        .filter((_, i) => i !== idx)
        .map((s, i) => ({
          ...s,
          title: s.title || `Buổi ${i + 1}`,
        })),
    )

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    if (!meta.title.trim()) {
      notify.warning('Nhập tên chương trình điều trị trước.')
      return
    }
    if (sessions.length === 0) {
      notify.warning('Cần ít nhất 1 phiên điều trị.')
      return
    }
    if (submitting) return
    setSubmitting(true)
    try {
      const created = await apiFetch('/curricula', {
        method: 'POST',
        body: JSON.stringify({
          title: meta.title.trim(),
          summary: meta.summary.trim() || null,
          sessionDurationMin: meta.sessionDurationMin,
          format: 'video',
          techniques: [],
          targetSpecialty: [],
          populationSuitability: ['adults'],
          minSeverity: 'mild',
          maxSeverity: 'moderate',
          sessions: sessions.map((s, i) => ({
            number: i + 1,
            title: s.title.trim() || `Buổi ${i + 1}`,
            durationMin: meta.sessionDurationMin,
            objectives: s.objectives,
            agenda: s.agenda,
          })),
        }),
      })
      const enrollment = await apiFetch('/curricula/enroll', {
        method: 'POST',
        body: JSON.stringify({
          curriculumId: created.id,
          clientId,
          counselorId,
        }),
      })
      notify.success(`Đã tạo & giao "${meta.title}" (${sessions.length} buổi).`)
      onAssigned({
        id: created.id,
        title: meta.title,
        kind: 'curriculum',
        enrollmentId: enrollment.id,
      })
    } catch (err) {
      notify.error(err?.message || 'Không tạo được chương trình điều trị.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <p className="text-xs text-[var(--color-muted)]">
        Soạn chương trình điều trị rút gọn rồi tự động giao cho bệnh nhân — bạn có thể sửa chi tiết
        sau từ trang chương trình.
      </p>

      {/* Step 1: metadata */}
      <div className="space-y-2 rounded-2xl bg-slate-900/[0.035] p-4">
        <div className="flex items-baseline justify-between">
          <span className="text-[11px] font-semibold text-brand-700">Bước 1</span>
          <span className="text-[11px] text-[var(--color-muted)]">Thông tin chung</span>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="qc-title" className="text-xs font-medium">
            Tên chương trình điều trị <span className="text-red-500">*</span>
          </Label>
          <Input
            id="qc-title"
            value={meta.title}
            onChange={(e) => setMeta((m) => ({ ...m, title: e.target.value }))}
            placeholder="VD: CBT cho lo âu — 4 buổi"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="qc-summary" className="text-xs font-medium">
            Mô tả ngắn
          </Label>
          <Textarea
            id="qc-summary"
            value={meta.summary}
            onChange={(e) => setMeta((m) => ({ ...m, summary: e.target.value }))}
            rows={2}
            placeholder="Tóm tắt giúp bệnh nhân hiểu chương trình điều trị này nhằm mục đích gì..."
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="qc-count" className="text-xs font-medium">
              Phút/buổi
            </Label>
            <Input
              id="qc-count"
              type="number"
              min={15}
              max={180}
              step={5}
              value={meta.sessionDurationMin}
              onChange={(e) =>
                setMeta((m) => ({
                  ...m,
                  sessionDurationMin: Math.max(15, Math.min(180, Number(e.target.value) || 50)),
                }))
              }
            />
          </div>
          <div className="flex items-end text-[11px] text-[var(--color-muted)]">
            Áp dụng cho mọi buổi. Sau khi tạo có thể sửa riêng từng buổi.
          </div>
        </div>
      </div>

      {/* Step 2: phiên điều trị */}
      <div className="space-y-2 rounded-2xl bg-slate-900/[0.035] p-4">
        <div className="flex items-baseline justify-between">
          <span className="text-[11px] font-semibold text-brand-700">Bước 2</span>
          <span className="text-[11px] text-[var(--color-muted)]">{sessions.length} buổi</span>
        </div>
        <ul className="space-y-1.5">
          {sessions.map((s, i) => (
            <SessionEditor
              key={i}
              index={i}
              session={s}
              durationMin={meta.sessionDurationMin}
              onChange={(patch) => updateSession(i, patch)}
              onRemove={sessions.length > 1 ? () => removeSession(i) : null}
            />
          ))}
        </ul>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addSession}
          className="gap-1"
          data-testid="qc-add-session"
        >
          <Plus className="h-3.5 w-3.5" /> Thêm buổi
        </Button>
      </div>

      <DialogFooter>
        <Button
          type="submit"
          variant="brand"
          disabled={submitting}
          className="gap-1.5"
          data-testid="qc-submit"
        >
          {submitting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang tạo...
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" /> Tạo &amp; giao
            </>
          )}
        </Button>
      </DialogFooter>
    </form>
  )
}

/**
 * Editor cho 1 buổi — accordion collapse/expand. Mỗi dòng trong 2 ô textarea
 * = 1 mục tiêu (objectives) hoặc 1 bước trong agenda. Trước khi gửi BE, các
 * string rỗng bị filter; text đầu/cuối được trim — tránh BE trả 422 vì
 * objectives rỗng.
 */
function SessionEditor({ index, session, durationMin, onChange, onRemove }) {
  const [open, setOpen] = useState(index === 0) // mở sẵn buổi đầu tiên
  return (
    <li className="overflow-hidden rounded-xl bg-white shadow-[0_0_0_0.5px_rgba(0,0,0,0.08)]">
      <Button
        variant="ghost"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="h-auto w-full justify-between gap-2 rounded-none px-2.5 py-2 text-left text-[12px] font-medium hover:bg-slate-900/[0.035] active:scale-100"
        data-testid={`qc-session-toggle-${index}`}
      >
        <span className="flex items-center gap-2">
          {open ? (
            <ChevronUp className="h-3 w-3 text-[var(--color-muted)]" />
          ) : (
            <ChevronDown className="h-3 w-3 text-[var(--color-muted)]" />
          )}
          <span className="truncate">
            Buổi {index + 1}
            {session.title && session.title !== `Buổi ${index + 1}` ? ` · ${session.title}` : ''}
          </span>
        </span>
        <span className="text-[11px] text-[var(--color-muted)]">
          {durationMin} phút · {session.objectives.length || 0} mục tiêu ·{' '}
          {session.agenda.length || 0} bước
        </span>
      </Button>
      {open && (
        <div className="space-y-2 border-t border-[var(--color-border)] p-2.5">
          <div className="space-y-1">
            <Label htmlFor={`qc-session-title-${index}`} className="text-[11px] font-medium">
              Tên buổi
            </Label>
            <Input
              id={`qc-session-title-${index}`}
              value={session.title}
              onChange={(e) => onChange({ title: e.target.value })}
              placeholder={`Buổi ${index + 1}`}
              className="h-8 text-xs"
            />
          </div>
          <LinesField
            label="Mục tiêu"
            helper="Mỗi dòng = 1 mục tiêu."
            lines={session.objectives}
            onChange={(lines) => onChange({ objectives: lines })}
            placeholder="VD: Nhận diện suy nghĩ tự động tiêu cực"
          />
          <LinesField
            label="Nội dung buổi (agenda)"
            helper="Mỗi dòng = 1 bước / 1 hoạt động."
            lines={session.agenda}
            onChange={(lines) => onChange({ agenda: lines })}
            placeholder="VD: Check-in 5 phút · Thảo luận bài tập về nhà"
          />
          {onRemove && (
            <div className="flex justify-end">
              <Button
                variant="destructive-tinted"
                size="sm"
                onClick={onRemove}
                className="h-7 px-2.5 text-[11px]"
                data-testid={`qc-remove-session-${index}`}
              >
                <Trash2 aria-hidden="true" /> Xoá buổi này
              </Button>
            </div>
          )}
        </div>
      )}
    </li>
  )
}

/**
 * Field nhập nhiều dòng — render bằng 1 textarea với placeholder + helper.
 * Trước submit, chuẩn hoá: filter rỗng + trim — đồng nhất với
 * `toCurriculumApiBody` ở `useMyCurricula` để không phải đi qua lại.
 */
function LinesField({ label, helper, lines, onChange, placeholder }) {
  const value = lines.join('\n')
  const fieldId = useId()
  return (
    <div className="space-y-1">
      <Label htmlFor={fieldId} className="text-[11px] font-medium">
        {label}
      </Label>
      <Textarea
        id={fieldId}
        rows={Math.max(2, Math.min(lines.length + 1, 5))}
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          const next = e.target.value
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean)
          onChange(next)
        }}
        className="text-xs"
        data-testid={`qc-lines-${label.toLowerCase().split(' ')[0]}`}
      />
      <p className="text-[11px] text-[var(--color-muted)]">{helper}</p>
    </div>
  )
}
