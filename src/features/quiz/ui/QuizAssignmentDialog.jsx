/**
 * @file QuizAssignmentDialog — wizard giao bài tập cho bệnh nhân.
 *
 * BUG P0 đã sửa: trước đây dialog chỉ có 1 bước (mở QuizBuilder) và khi bấm
 * "Giao bài tập" thì gán thẳng `clientId: 'client-default'` — một id không tồn
 * tại trong `clients.json`, nên không ai nhận được bài. 2 trang cha cũng chỉ
 * `console.log`. Nay thành wizard 3 bước thật:
 *
 *   1. Dựng bài        → QuizBuilder (soạn câu hỏi)
 *   2. Chọn bệnh nhân  → danh sách client + hạn nộp + chương trình/phiên điều trị
 *   3. Xác nhận        → tóm tắt trước khi giao
 *
 * Bài tập LUÔN đi kèm chương trình + phiên điều trị của bệnh nhân (quy tắc lâm sàng
 * xem `@/features/treatment/domain/homeworkPolicy.js`): mỗi bệnh nhân đang
 * chữa trị chương trình riêng, ở buổi riêng — nên bước 2 hiển thị chương trình
 * đang trị của từng người và khoá theo nó, bác sĩ không giao lệch.
 *
 * Nguồn chương trình/buổi (theo thứ tự ưu tiên) — xem
 * `@/features/treatment/domain/enrollmentContext.js`:
 *   1. `courseContext.enrollment` — truyền từ lịch (đã gắn sẵn courseId + sessionNumber)
 *   2. `client.enrolledCourseId` — trường nghiệp vụ
 *   3. Suy ra từ buổi hẹn gần nhất của bệnh nhân trong lịch
 *   4. Không rõ → bác sĩ chọn tay trong dropdown
 *
 * Trạng thái `step` cũ từng được khai báo nhưng không dùng (biến chết, gây lint
 * error); nay nó điều khiển thật luồng.
 */

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  GraduationCap,
  Send,
  Users,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'

import { QuizBuilder } from './QuizBuilder'

import { Badge, Button, Checkbox, Dialog, DialogContent, DialogTitle, Input } from '@/components/ui'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { clientDisplayName } from '@/core/format/displayIdentity'
import { useCurricula } from '@/features/curricula/data/useCurricula'
import { useMyClients } from '@/features/quiz/data/useQuizzes'
import { useScheduleSessions } from '@/features/schedule/data/useSchedule'
import { listClientEnrollments } from '@/features/treatment/domain/enrollmentContext'
import { cn } from '@/lib/utils'

/** Ngày hết hạn mặc định: 7 ngày kể từ hôm nay (yyyy-mm-dd). */
function defaultDueDate() {
  return new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().slice(0, 10)
}

const STEPS = [
  { key: 'builder', label: 'Dựng bài' },
  { key: 'clients', label: 'Chọn bệnh nhân' },
  { key: 'confirm', label: 'Xác nhận' },
]

/**
 * @param {object} props
 * @param {boolean} props.open
 * @param {function} props.onClose
 * @param {function} props.onSubmit - (quiz, assignment) => void
 * @param {object} props.courseContext - {
 *   title?, courseId?,
 *   sessions?,            // danh sách buổi để gợi ý (khi mở từ trang chương trình điều trị)
 *   enrollment?,          // { courseId, sessionNumber } — gắn sẵn (khi mở từ lịch)
 *   clientId?,            // bệnh nhân duy nhất (khi mở từ buổi hẹn)
 * }
 */
export function QuizAssignmentDialog({ open, onClose, onSubmit, courseContext }) {
  const [step, setStep] = useState('builder')
  const [quiz, setQuiz] = useState(null)
  const [selected, setSelected] = useState([])
  const [dueDate, setDueDate] = useState(defaultDueDate)
  // Khoá chọn theo từng bệnh nhân: { [clientId]: { courseId, sessionNumber } }.
  // Giao cho nhiều người ở các chương trình khác nhau là chuyện bình thường.
  const [placement, setPlacement] = useState({})
  const [error, setError] = useState('')
  // Modal không có load-more → lấy trang lớn để bác sĩ thấy hết bệnh nhân
  // được gán (BE chặn `limit` ở 500).
  const { clients: clientsData } = useMyClients({ limit: 500 })
  const { data: curriculaData } = useCurricula()
  const { sessions: scheduleSessions } = useScheduleSessions()

  // `|| []` tạo array mới mỗi render nên phải bọc memo, nếu không useMemo bên
  // dưới sẽ tính lại vô hạn lần.
  const myClients = useMemo(() => clientsData || [], [clientsData])
  const curricula = useMemo(() => curriculaData?.curricula || [], [curriculaData])
  const contextSessions = useMemo(() => courseContext?.sessions || [], [courseContext])

  // Khoá "đã tick sẵn cho client nào" — xem ghi chú ở chỗ dùng.
  const [autoTickedFor, setAutoTickedFor] = useState(null)

  // Mỗi lần mở dialog phải về sạch trạng thái bước trước.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setStep('builder')
      setQuiz(null)
      setSelected([])
      setDueDate(defaultDueDate())
      setPlacement({})
      setError('')
      // Cho phép tick sẵn lại ở lần mở sau (buổi hẹn khác → client khác).
      setAutoTickedFor(null)
    }
  }

  // Mở từ 1 buổi hẹn thì bệnh nhân của buổi đó đã chắc chắn — tick sẵn thay
  // vì bắt bác sĩ tự chọn lại đúng người vừa bấm vào.
  //
  // Tick lúc render chứ không phải trong `useEffect`: `myClients` là query bất
  // đồng bộ, lúc modal vừa mở danh sách thường chưa có nên effect sẽ bỏ sót.
  const autoClientId = courseContext?.clientId
  if (open && autoClientId && myClients.length > 0 && autoTickedFor !== autoClientId) {
    setAutoTickedFor(autoClientId)
    setSelected(myClients.filter((c) => c.id === autoClientId).map((c) => c.id))
  }

  /**
   * Chương trình + buổi mà mỗi bệnh nhân đang học.
   * Ưu tiên dữ liệu gắn sẵn từ lịch, sau đó tới trường nghiệp vụ, rồi suy
   * từ buổi hẹn gần nhất.
   */
  const enrollmentsByClient = useMemo(() => {
    const map = {}
    for (const c of myClients) {
      const fromSchedule = listClientEnrollments({
        client: c,
        sessions: scheduleSessions,
        curricula,
      })
      // Khi mở từ trang lịch, `courseContext.enrollment` là nguồn chính xác nhất
      // (đúng buổi đang xem) — ghi đè giá trị suy ra.
      if (courseContext?.enrollment?.courseId && courseContext.clientId === c.id) {
        const preset = courseContext.enrollment
        const matched = curricula.find((x) => x.id === preset.courseId)
        map[c.id] = matched
          ? [
              {
                curriculum: matched,
                courseId: matched.id,
                sessionNumber: preset.sessionNumber,
                primary: true,
              },
            ]
          : fromSchedule
      } else {
        map[c.id] = fromSchedule
      }
    }
    return map
  }, [myClients, curricula, scheduleSessions, courseContext])

  /** Khoá đang chọn của 1 bệnh nhân, có fallback về khoá đang trị. */
  const placementFor = (clientId) => {
    const chosen = placement[clientId]
    const rows = enrollmentsByClient[clientId] || []
    if (chosen) return chosen
    const primary = rows.find((r) => r.primary) || rows[0]
    return {
      courseId: primary?.courseId || '',
      sessionNumber: primary?.sessionNumber ? String(primary.sessionNumber) : '',
    }
  }

  const setPlacementFor = (clientId, patch) =>
    setPlacement((prev) => ({ ...prev, [clientId]: { ...placementFor(clientId), ...patch } }))

  const stepIndex = STEPS.findIndex((s) => s.key === step)

  /** Chuyển bước "dựng bài" → "chọn bệnh nhân", giữ quiz vừa soạn. */
  const handleBuilderNext = (builtQuiz) => {
    setQuiz(builtQuiz)
    setStep('clients')
  }

  const toggleClient = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]))
  }

  const goConfirm = () => {
    if (selected.length === 0) {
      setError('Chọn ít nhất 1 bệnh nhân để giao bài.')
      return
    }
    // Bệnh nhân chưa rõ chương trình nào → bắt buộc bác sĩ chọn, không cho giao mù.
    const missing = selected.filter((id) => !placementFor(id).courseId)
    if (missing.length > 0) {
      const names = missing
        .map((id) => {
          const client = myClients.find((c) => c.id === id)
          return client ? clientDisplayName(client) : null
        })
        .filter(Boolean)
      setError(
        `Chưa rõ chương trình đang trị của: ${names.join(', ')}. Hãy chọn chương trình cho họ trước khi giao.`,
      )
      return
    }
    setError('')
    setStep('confirm')
  }

  const handleSaveDraft = (builtQuiz) => {
    // Lưu nháp = chỉ lưu quiz, chưa giao cho ai.
    onSubmit?.(builtQuiz, null)
    onClose?.()
  }

  const handleAssign = () => {
    if (!quiz) return
    // Mỗi bệnh nhân có thể ở chương trình/buổi khác nhau → gom nhóm theo cặp
    // (courseId, sessionNumber). Gửi 1 lần để hook lưu quiz đúng 1 bản rồi
    // giao từng nhóm — nếu gọi onSubmit nhiều lần sẽ sinh nhiều quiz rác.
    const groups = new Map()
    for (const id of selected) {
      const c = myClients.find((x) => x.id === id)
      const p = placementFor(id)
      const key = `${p.courseId}|${p.sessionNumber || ''}`
      if (!groups.has(key)) {
        groups.set(key, {
          clients: [],
          courseId: p.courseId || undefined,
          courseTitle: curricula.find((x) => x.id === p.courseId)?.title || undefined,
          sessionNumber: p.sessionNumber ? Number(p.sessionNumber) : undefined,
        })
      }
      groups.get(key).clients.push({ id: c?.id || id, displayName: c ? clientDisplayName(c) : '' })
    }
    onSubmit?.(quiz, {
      deliveries: [...groups.values()],
      dueDate: new Date(`${dueDate}T23:59:00`).toISOString(),
    })
    onClose?.()
  }

  const title = courseContext?.title ? `Tạo bài tập cho "${courseContext.title}"` : 'Tạo bài tập'

  if (!open) return null

  // shadcn Dialog (Radix): focus trap, Escape, click-outside and scroll lock.
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose?.()}>
      <DialogContent
        hideClose
        aria-describedby={undefined}
        className="max-w-5xl gap-0 overflow-hidden rounded-3xl border-0 p-0"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-900/[0.06] px-5 py-4">
          <div className="min-w-0">
            <DialogTitle className="truncate text-[17px] font-semibold leading-tight text-slate-900">
              {title}
            </DialogTitle>
            {/* Thanh tiến trình 3 bước */}
            <ol className="mt-1.5 flex items-center gap-2 text-xs">
              {STEPS.map((s, i) => (
                <li key={s.key} className="flex items-center gap-2">
                  <span
                    className={cn(
                      'flex items-center gap-1 rounded-full px-2.5 py-1',
                      i === stepIndex
                        ? 'bg-brand-600 font-semibold text-white'
                        : i < stepIndex
                          ? 'bg-emerald-600/10 font-medium text-emerald-700'
                          : 'bg-slate-900/[0.05] text-slate-600',
                    )}
                  >
                    {i < stepIndex ? <Check className="h-3 w-3" /> : <span>{i + 1}</span>}
                    {s.label}
                  </span>
                  {i < STEPS.length - 1 && (
                    <span className="text-slate-400" aria-hidden="true">
                      ›
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            className="shrink-0 rounded-full bg-slate-900/[0.05] text-slate-600 hover:bg-slate-900/[0.08]"
            onClick={onClose}
            aria-label="Đóng"
          >
            <X />
          </Button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto p-5">
          {step === 'builder' && (
            <QuizBuilder
              initialQuiz={{ title: title ? `${title} — Quiz` : '' }}
              courseContext={courseContext}
              onSave={handleSaveDraft}
              onAssign={handleBuilderNext}
            />
          )}

          {step === 'clients' && (
            <div className="space-y-4">
              {/* Ngữ cảnh buổi hẹn: bác sĩ mở từ lịch thì thấy ngay đang giao
                  cho ai, khoá nào, buổi nào — không phải suy ra. */}
              {courseContext?.enrollment?.courseId && (
                <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-brand-600/[0.06] p-3 text-xs">
                  <Calendar className="h-4 w-4 shrink-0 text-brand-600" />
                  <span className="font-semibold">Buổi hẹn này đã gắn sẵn:</span>
                  <Badge variant="brand">
                    {curricula.find((x) => x.id === courseContext.enrollment.courseId)
                      ?.shortTitle ||
                      curricula.find((x) => x.id === courseContext.enrollment.courseId)?.title ||
                      'Chương trình'}
                  </Badge>
                  {courseContext.enrollment.sessionNumber ? (
                    <Badge variant="info">Buổi {courseContext.enrollment.sessionNumber}</Badge>
                  ) : null}
                </div>
              )}
              <div>
                <div className="text-xs font-semibold" id="qa-clients-label">
                  Giao cho bệnh nhân nào? ({selected.length} đã chọn)
                </div>
                {myClients.length === 0 ? (
                  <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    Chưa có bệnh nhân nào trong danh sách của bạn.
                  </p>
                ) : (
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {myClients.map((c) => {
                      const checked = selected.includes(c.id)
                      const inputId = `qa-client-${c.id}`
                      const clientName = clientDisplayName(c)
                      const p = placementFor(c.id)
                      const rows = enrollmentsByClient[c.id] || []
                      const current = curricula.find((x) => x.id === p.courseId)
                      return (
                        <label
                          key={c.id}
                          htmlFor={inputId}
                          className={cn(
                            'flex cursor-pointer items-start gap-2.5 rounded-2xl p-3.5 transition-colors',
                            checked
                              ? 'bg-brand-600/[0.08] ring-1 ring-brand-600/30'
                              : 'bg-slate-900/[0.03] hover:bg-slate-900/[0.05]',
                          )}
                        >
                          <Checkbox
                            id={inputId}
                            checked={checked}
                            onCheckedChange={() => toggleClient(c.id)}
                            className="mt-0.5 border-slate-300 data-[state=checked]:border-brand-600 data-[state=checked]:bg-brand-600 data-[state=checked]:text-white"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold">
                              {clientName}
                            </span>
                            <span className="block text-[11px] text-[var(--color-muted)]">
                              {c.severity ? `Mức độ: ${c.severity}` : 'Bệnh nhân'}
                              {c.phq9Score != null ? ` · PHQ-9: ${c.phq9Score}` : ''}
                            </span>
                            {checked && (
                              <EnrollmentPicker
                                rows={rows}
                                fallbackSessions={contextSessions}
                                value={p}
                                onChange={(patch) => setPlacementFor(c.id, patch)}
                                label={clientName}
                              />
                            )}
                            {checked && !current && (
                              <p className="mt-1 text-[11px] text-amber-700">
                                Chưa rõ chương trình đang trị — hãy chọn bên dưới.
                              </p>
                            )}
                          </span>
                        </label>
                      )
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-1.5 sm:max-w-xs">
                <label htmlFor="qa-due-date" className="text-xs font-semibold">
                  Hạn nộp
                </label>
                <Input
                  id="qa-due-date"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>

              {error && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
                  {error}
                </p>
              )}
            </div>
          )}

          {step === 'confirm' && quiz && (
            <ConfirmStep
              quiz={quiz}
              clients={myClients.filter((c) => selected.includes(c.id))}
              dueDate={dueDate}
              curricula={curricula}
              placementFor={placementFor}
            />
          )}
        </div>

        {/* Chân modal: điều hướng bước, chỉ hiện ở 2 bước sau vì bước 1 do
            QuizBuilder tự quản lý nút của nó. */}
        {step !== 'builder' && (
          <div className="flex items-center justify-between gap-2 border-t border-slate-900/[0.06] bg-slate-50/80 px-5 py-4">
            <Button
              variant="tinted"
              onClick={() => setStep(stepIndex === 2 ? 'clients' : 'builder')}
            >
              <ArrowLeft aria-hidden="true" /> Quay lại
            </Button>
            {step === 'clients' ? (
              <Button variant="brand" className="rounded-full" onClick={goConfirm}>
                Tiếp tục <ArrowRight aria-hidden="true" />
              </Button>
            ) : (
              <Button variant="brand" className="rounded-full" onClick={handleAssign}>
                <Send aria-hidden="true" /> Giao bài tập
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

/**
 * Chọn chương trình + phiên điều trị cho 1 bệnh nhân.
 *
 * Mặc định đã khoá theo chương trình đang trị (primary trong `rows`). Bác sĩ
 * vẫn đổi được khi bệnh nhân chuyển khoá giữa chừng, nhưng luôn thấy rõ họ
 * đang ở chương trình nào, buổi nào.
 */
function EnrollmentPicker({ rows, fallbackSessions, value, onChange, label }) {
  const baseId = `qa-enroll-${label.replace(/\s+/g, '-').toLowerCase()}`
  const selectedRow = rows.find((r) => r.courseId === value.courseId)
  const sessions = selectedRow?.curriculum?.sessions || fallbackSessions || []

  // Bệnh nhân chưa có chương trình nào trong lịch → cho chọn trong toàn bộ khoá.
  const options = rows.length > 0 ? rows : []

  if (options.length === 0) {
    return (
      <div className="mt-1.5 space-y-1.5 rounded-md border border-amber-300 bg-amber-50 p-2">
        <span className="block text-[11px] font-semibold text-amber-800">
          Chưa gán chương trình cho bệnh nhân này
        </span>
        <input
          type="hidden"
          value={value.courseId}
          readOnly
          aria-label={`${label} — chưa gán chương trình`}
        />
        <NoEnrollmentHint />
      </div>
    )
  }

  return (
    <div className="mt-1.5 space-y-1.5 rounded-md border border-brand-200 bg-white/70 p-2">
      <label
        htmlFor={`${baseId}-course`}
        className="flex items-center gap-1 text-[11px] font-semibold text-[var(--color-muted)]"
      >
        <GraduationCap className="h-3 w-3" aria-hidden="true" />
        Chương trình đang trị
      </label>
      <Select
        id={`${baseId}-course`}
        value={value.courseId}
        onValueChange={(v) => onChange({ courseId: v, sessionNumber: '' })}
      >
        <SelectTrigger id={`${baseId}-course`} className="cbt-input-pill h-8 w-full text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((r) => (
            <SelectItem key={r.courseId} value={r.courseId}>
              {r.curriculum.shortTitle || r.curriculum.title}
              {r.primary ? ' (đang trị)' : ''}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <label
        htmlFor={`${baseId}-session`}
        className="flex items-center gap-1 text-[11px] font-semibold text-[var(--color-muted)]"
      >
        <BookOpen className="h-3 w-3" aria-hidden="true" />
        Phiên điều trị
      </label>
      <Select
        id={`${baseId}-session`}
        value={value.sessionNumber}
        onValueChange={(v) => onChange({ sessionNumber: v })}
        disabled={sessions.length === 0}
      >
        <SelectTrigger id={`${baseId}-session`} className="cbt-input-pill h-8 w-full text-xs">
          <SelectValue placeholder="— Chưa xếp buổi —" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="">— Chưa xếp buổi —</SelectItem>
          {sessions.map((s) => (
            <SelectItem key={s.number} value={s.number}>
              {/* `title` trong curricula.json đã có sẵn tiền tố "Buổi N —",
                  thêm lần nữa sẽ thành "Buổi 3 — Buổi 3 — ...". */}
              {/^Buổi\s*\d+/i.test(s.title || '') ? s.title : `Buổi ${s.number} — ${s.title}`}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function NoEnrollmentHint() {
  return (
    <p className="text-[11px] text-amber-800">
      Bệnh nhân mới chưa có lịch hẹn nào gắn chương trình. Hãy gán chương trình điều trị ở trang
      Lịch trước, hoặc giao bài không gắn buổi.
    </p>
  )
}

/**
 * Bước 3 — tóm tắt trước khi giao.
 *
 * @param {object} props
 */
function ConfirmStep({ quiz, clients, dueDate, curricula, placementFor }) {
  const questionCount = (quiz.questions || []).length

  const rows = useMemo(
    () =>
      clients.map((c) => {
        const p = placementFor(c.id)
        const curriculum = curricula.find((x) => x.id === p.courseId)
        const session = (curriculum?.sessions || []).find(
          (s) => String(s.number) === String(p.sessionNumber),
        )
        return { client: c, curriculum, session }
      }),
    [clients, curricula, placementFor],
  )

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-brand-200 bg-brand-50/40 p-4">
        <div className="flex items-start gap-2">
          <Send className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold">{quiz.title || 'Bài tập'}</div>
            <div className="text-xs text-[var(--color-muted)]">{questionCount} câu hỏi</div>
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          <Users className="h-3.5 w-3.5" />
          Giao cho {clients.length} bệnh nhân
        </div>
        <div className="mt-2 space-y-1.5">
          {rows.map(({ client, curriculum, session }) => (
            <div
              key={client.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-brand-50/50 p-2 text-xs"
            >
              <span className="font-semibold">{client.displayName || client.name}</span>
              {curriculum ? (
                <span className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--color-muted)]">
                  <Badge variant="brand" className="text-[11px]">
                    {curriculum.shortTitle || curriculum.title}
                  </Badge>
                  {session && (
                    <Badge variant="info" className="text-[11px]">
                      {/* curricula.json đã để sẵn "Buổi N —" trong title. */}
                      {/^Buổi\s*\d+/i.test(session.title || '')
                        ? session.title
                        : `Buổi ${session.number}: ${session.title}`}
                    </Badge>
                  )}
                </span>
              ) : (
                <span className="text-[11px] text-amber-700">Chưa gắn chương trình</span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="text-xs font-semibold">Hạn nộp</div>
        <div className="text-sm">{dueDate}</div>
      </div>
    </div>
  )
}
