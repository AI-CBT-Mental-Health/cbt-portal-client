/**
 * @file QuizAssignmentDialog — wizard giao bài tập cho bệnh nhân.
 *
 * BUG P0 đã sửa: trước đây dialog chỉ có 1 bước (mở QuizBuilder) và khi bấm
 * "Giao bài tập" thì gán thẳng `clientId: 'client-default'` — một id không tồn
 * tại trong `clients.json`, nên không ai nhận được bài. 2 trang cha cũng chỉ
 * `console.log`. Nay thành wizard 3 bước thật:
 *
 *   1. Dựng bài        → QuizBuilder (soạn câu hỏi)
 *   2. Chọn bệnh nhân  → danh sách client của therapist + hạn nộp + buổi học
 *   3. Xác nhận        → tóm tắt trước khi giao
 *
 * Trạng thái `step` cũ từng được khai báo nhưng không dùng (biến chết, gây lint
 * error); nay nó điều khiển thật luồng.
 */

import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Send, Users, X } from 'lucide-react'

import { Badge, Button, Card, Input } from '@/components/ui'
import { useMyClients } from '@/features/quiz/data/useQuizzes'
import { cn } from '@/lib/utils'

import { QuizBuilder } from './QuizBuilder'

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
 * @param {object} props.courseContext - { title, sessions, courseId }
 */
export function QuizAssignmentDialog({ open, onClose, onSubmit, courseContext }) {
  const [step, setStep] = useState('builder')
  const [quiz, setQuiz] = useState(null)
  const [selected, setSelected] = useState([])
  const [dueDate, setDueDate] = useState(defaultDueDate)
  const [sessionNumber, setSessionNumber] = useState('')
  const [error, setError] = useState('')
  const { data: clientsData } = useMyClients()

  const myClients = clientsData?.clients || []
  const sessions = courseContext?.sessions || []

  // Mỗi lần mở dialog phải về sạch trạng thái bước trước.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setStep('builder')
      setQuiz(null)
      setSelected([])
      setDueDate(defaultDueDate())
      setSessionNumber('')
      setError('')
    }
  }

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
    const clients = selected.map((id) => {
      const c = myClients.find((x) => x.id === id)
      return { id: c?.id || id, fullName: c?.fullName || c?.name || '' }
    })
    onSubmit?.(quiz, {
      clients,
      dueDate: new Date(`${dueDate}T23:59:00`).toISOString(),
      courseId: courseContext?.courseId,
      sessionNumber: sessionNumber ? Number(sessionNumber) : undefined,
    })
    onClose?.()
  }

  const title = courseContext?.title
    ? `Tạo bài tập cho "${courseContext.title}"`
    : 'Tạo bài tập'

  if (!open) return null

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- lớp phủ nền chỉ bắt click để đóng modal; phần tương tác thật nằm trong `Card` bên dưới.
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <Card
        className="max-h-[90vh] w-full max-w-5xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose?.()
        }}
      >
        <div className="flex items-center justify-between border-b bg-white p-4">
          <div>
            <h3 className="text-lg font-bold">{title}</h3>
            {/* Thanh tiến trình 3 bước */}
            <ol className="mt-1.5 flex items-center gap-2 text-xs">
              {STEPS.map((s, i) => (
                <li key={s.key} className="flex items-center gap-2">
                  <span
                    className={cn(
                      'flex items-center gap-1 rounded-full px-2 py-0.5',
                      i === stepIndex
                        ? 'bg-brand-600 font-semibold text-white'
                        : i < stepIndex
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-gray-100 text-[var(--color-muted)]',
                    )}
                  >
                    {i < stepIndex ? <Check className="h-3 w-3" /> : <span>{i + 1}</span>}
                    {s.label}
                  </span>
                  {i < STEPS.length - 1 && <span className="text-[var(--color-muted)]">›</span>}
                </li>
              ))}
            </ol>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Đóng">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto p-4">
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
              <div>
                <div className="text-xs font-semibold" id="qa-clients-label">
                  Giao cho bệnh nhân nào? ({selected.length} đã chọn)
                </div>
                {myClients.length === 0 ? (
                  <p className="mt-2 rounded bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    Chưa có bệnh nhân nào trong danh sách của bạn.
                  </p>
                ) : (
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {myClients.map((c) => {
                      const checked = selected.includes(c.id)
                      const inputId = `qa-client-${c.id}`
                      const clientName = c.fullName || c.name || 'Bệnh nhân'
                      return (
                        <label
                          key={c.id}
                          htmlFor={inputId}
                          aria-label={`Chọn bệnh nhân ${clientName}`}
                          className={cn(
                            'flex cursor-pointer items-start gap-2 rounded-lg border p-3 transition',
                            checked
                              ? 'border-brand-500 bg-brand-50'
                              : 'border-[var(--color-border)] hover:border-brand-300',
                          )}
                        >
                          <input
                            id={inputId}
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleClient(c.id)}
                            className="mt-0.5 accent-brand-500"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold">
                              {c.fullName || c.name}
                            </span>
                            <span className="block text-[11px] text-[var(--color-muted)]">
                              {c.severity ? `Mức độ: ${c.severity}` : 'Bệnh nhân'}
                              {c.phq9Score != null ? ` · PHQ-9: ${c.phq9Score}` : ''}
                            </span>
                          </span>
                        </label>
                      )
                    })}
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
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

              {sessions.length > 0 && (
                <div className="space-y-1.5">
                  <label htmlFor="qa-session" className="text-xs font-semibold">
                    Gắn buổi học (tùy chọn)
                  </label>
                  <select
                    id="qa-session"
                    value={sessionNumber}
                    onChange={(e) => setSessionNumber(e.target.value)}
                    className="cbt-input-pill h-10 w-full text-sm"
                  >
                    <option value="">— Không gắn —</option>
                    {sessions.map((s) => (
                      <option key={s.number} value={s.number}>
                        Buổi {s.number} — {s.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              </div>

              {error && (
                <p className="rounded bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
              )}
            </div>
          )}

          {step === 'confirm' && quiz && (
            <ConfirmStep
              quiz={quiz}
              clients={myClients.filter((c) => selected.includes(c.id))}
              dueDate={dueDate}
              sessionNumber={sessionNumber}
              sessions={sessions}
            />
          )}
        </div>

        {/* Chân modal: điều hướng bước, chỉ hiện ở 2 bước sau vì bước 1 do
            QuizBuilder tự quản lý nút của nó. */}
        {step !== 'builder' && (
          <div className="flex items-center justify-between gap-2 border-t bg-brand-50/30 p-4">
            <Button variant="outline" onClick={() => setStep(stepIndex === 2 ? 'clients' : 'builder')}>
              <ArrowLeft className="mr-1 h-4 w-4" /> Quay lại
            </Button>
            {step === 'clients' ? (
              <Button variant="brand" onClick={goConfirm}>
                Tiếp tục <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button variant="brand" onClick={handleAssign}>
                <Send className="mr-1 h-4 w-4" /> Giao bài tập
              </Button>
            )}
          </div>
        )}
      </Card>
    </div>
  )
}

/**
 * Bước 3 — tóm tắt trước khi giao.
 *
 * @param {object} props
 */
function ConfirmStep({ quiz, clients, dueDate, sessionNumber, sessions }) {
  const linkedSession = useMemo(
    () => sessions.find((s) => String(s.number) === String(sessionNumber)),
    [sessions, sessionNumber],
  )
  const questionCount = (quiz.questions || []).length

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-brand-200 bg-brand-50/40 p-4">
        <div className="flex items-start gap-2">
          <Send className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold">{quiz.title || 'Bài tập'}</div>
            <div className="text-xs text-[var(--color-muted)]">
              {questionCount} câu hỏi
              {linkedSession ? ` • Buổi ${linkedSession.number}: ${linkedSession.title}` : ''}
            </div>
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          <Users className="h-3.5 w-3.5" />
          Giao cho {clients.length} bệnh nhân
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {clients.map((c) => (
            <Badge key={c.id} variant="info">
              {c.fullName || c.name}
            </Badge>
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
