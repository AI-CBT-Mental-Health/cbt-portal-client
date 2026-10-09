import {
  BookOpen,
  CheckCircle2,
  FileQuestion,
  GraduationCap,
  Loader2,
  Plus,
  Send,
  Sparkles,
} from 'lucide-react'
import { useState } from 'react'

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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  notify,
} from '@/components/ui'
import { apiFetch } from '@/core/http/httpClient'
import { useMyCurricula } from '@/features/curricula/data/useMyCurricula'
import { useAssignQuiz, useQuizzes } from '@/features/quiz/data/useQuizzes'
import { useAddSystemEvent } from '@/features/chat/data/useSystemEvents'
import { cn } from '@/lib/utils'

/**
 * @file AssignDialog — counselor giao khoá học / bài tập / quiz ngay trong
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
      linkTarget: kind === 'quiz' ? '/client/quizzes' : '/client/curriculum',
    })
    onAssigned?.(item, kind)
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          size="sm"
          variant="brand"
          title="Giao khoá học, bài tập hoặc quiz cho bệnh nhân đang chat"
          data-testid="btn-assign-open"
        >
          <Send className="h-4 w-4" /> Giao bài
        </Button>
      </DialogTrigger>
      <DialogContent
        className="max-w-2xl"
        data-testid="assign-dialog"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-brand-600" />
            Giao bài trong session chat
          </DialogTitle>
          <DialogDescription>
            Mọi thứ giao cho bệnh nhân sẽ hiện ngay trong cả cuộc trò chuyện
            này và trang chương trình của họ.
          </DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="curriculum" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="curriculum" data-testid="tab-curriculum">
              <BookOpen className="h-3.5 w-3.5" /> Khoá học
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
      await apiFetch('/curricula/enroll', {
        method: 'POST',
        body: JSON.stringify({
          curriculumId: course.id,
          clientId,
          counselorId,
        }),
      })
      notify.success(`Đã giao "${course.title}" cho bệnh nhân.`)
      onAssigned({ id: course.id, title: course.title, kind: 'curriculum' })
    } catch (err) {
      notify.error(err?.message || 'Không giao được khoá học.')
    } finally {
      setSubmitting(null)
    }
  }
  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-8 text-sm text-[var(--color-muted)]">
        <Loader2 className="h-4 w-4 animate-spin" /> Đang tải khoá học...
      </div>
    )
  }
  if (myCourses.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <p className="text-sm text-[var(--color-muted)]">
            Bạn chưa có khoá học nào trong kho. Chuyển sang tab{' '}
            <strong>Tạo nhanh</strong> để soạn mới.
          </p>
        </CardContent>
      </Card>
    )
  }
  return (
    <ul className="space-y-2">
      {myCourses.map((c) => {
        const isSubmitting = submitting === c.id
        return (
          <li key={c.id}>
            <button
              type="button"
              disabled={!!submitting}
              onClick={() => handleAssign(c)}
              data-testid={`assign-curriculum-${c.id}`}
              className={cn(
                'group flex w-full items-start gap-3 rounded-lg border border-[var(--color-border)] p-3 text-left',
                'transition-all duration-200',
                'hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-md',
                'disabled:opacity-60',
              )}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-eduwell text-white shadow-glow-brand">
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <BookOpen className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold">{c.title}</div>
                {c.summary && (
                  <p className="mt-0.5 line-clamp-2 text-xs text-[var(--color-muted)]">
                    {c.summary}
                  </p>
                )}
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--color-muted)]">
                  <Badge variant="info" className="text-[10px]">
                    {c.sessionCount ?? '—'} buổi
                  </Badge>
                  <Badge variant="outline" className="text-[10px]">
                    {c.sessionDurationMin ?? 50} phút/buổi
                  </Badge>
                </div>
              </div>
              {isSubmitting ? (
                <Badge variant="warning">Đang giao...</Badge>
              ) : (
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[var(--color-muted)] transition-colors group-hover:text-brand-600" />
              )}
            </button>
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
            Bạn chưa có quiz nào trong ngân hàng. Tạo quiz ở{' '}
            <strong>Ngân hàng câu hỏi</strong> trong sidebar trước.
          </p>
        </CardContent>
      </Card>
    )
  }
  return (
    <ul className="space-y-2">
      {quizzes.map((q) => {
        const isSubmitting = submitting === q.id
        return (
          <li key={q.id}>
            <button
              type="button"
              disabled={!!submitting}
              onClick={() => handleAssign(q)}
              data-testid={`assign-quiz-${q.id}`}
              className={cn(
                'group flex w-full items-start gap-3 rounded-lg border border-[var(--color-border)] p-3 text-left',
                'transition-all duration-200',
                'hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-md',
                'disabled:opacity-60',
              )}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-white">
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileQuestion className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold">{q.title}</div>
                {q.description && (
                  <p className="mt-0.5 line-clamp-2 text-xs text-[var(--color-muted)]">
                    {q.description}
                  </p>
                )}
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--color-muted)]">
                  <Badge variant="outline" className="text-[10px]">
                    {q.questionCount ?? '—'} câu
                  </Badge>
                  {q.durationMin && (
                    <Badge variant="outline" className="text-[10px]">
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
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/* ─────────────── Tab 3: tạo nhanh curriculum ─────────────── */

function CreateCurriculumTab({ clientId, counselorId, onAssigned }) {
  const [form, setForm] = useState({
    title: '',
    summary: '',
    sessionCount: 4,
    sessionDurationMin: 50,
  })
  const [submitting, setSubmitting] = useState(false)
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) {
      notify.warning('Nhập tên khoá học trước.')
      return
    }
    if (submitting) return
    setSubmitting(true)
    try {
      const created = await apiFetch('/curricula', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title.trim(),
          summary: form.summary.trim() || null,
          sessionDurationMin: form.sessionDurationMin,
          format: 'video',
          techniques: [],
          targetSpecialty: [],
          populationSuitability: ['adults'],
          minSeverity: 'mild',
          maxSeverity: 'moderate',
          sessions: Array.from({ length: form.sessionCount }, (_, i) => ({
            number: i + 1,
            title: `Buổi ${i + 1}`,
            durationMin: form.sessionDurationMin,
            objectives: [],
            agenda: [],
          })),
        }),
      })
      await apiFetch('/curricula/enroll', {
        method: 'POST',
        body: JSON.stringify({
          curriculumId: created.id,
          clientId,
          counselorId,
        }),
      })
      notify.success(`Đã tạo & giao "${form.title}".`)
      onAssigned({ id: created.id, title: form.title, kind: 'curriculum' })
    } catch (err) {
      notify.error(err?.message || 'Không tạo được khoá học.')
    } finally {
      setSubmitting(false)
    }
  }
  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <p className="text-xs text-[var(--color-muted)]">
        Tạo curriculum rút gọn rồi tự động giao cho bệnh nhân — bạn có thể
        sửa chi tiết sau từ trang chương trình.
      </p>
      <div className="space-y-1.5">
        <label htmlFor="qc-title" className="text-xs font-medium">
          Tên khoá học <span className="text-red-500">*</span>
        </label>
        <Input
          id="qc-title"
          value={form.title}
          onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          placeholder="VD: CBT cho lo âu — 4 buổi"
          required
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="qc-summary" className="text-xs font-medium">
          Mô tả ngắn
        </label>
        <Textarea
          id="qc-summary"
          value={form.summary}
          onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
          rows={3}
          placeholder="Tóm tắt giúp bệnh nhân hiểu khoá học này nhằm mục đích gì..."
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label htmlFor="qc-count" className="text-xs font-medium">
            Số buổi
          </label>
          <Input
            id="qc-count"
            type="number"
            min={1}
            max={20}
            value={form.sessionCount}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                sessionCount: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
              }))
            }
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="qc-duration" className="text-xs font-medium">
            Phút/buổi
          </label>
          <Input
            id="qc-duration"
            type="number"
            min={15}
            max={180}
            step={5}
            value={form.sessionDurationMin}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                sessionDurationMin: Math.max(
                  15,
                  Math.min(180, Number(e.target.value) || 50),
                ),
              }))
            }
          />
        </div>
      </div>
      <DialogFooter>
        <Button type="submit" variant="brand" disabled={submitting} className="gap-1.5">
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
