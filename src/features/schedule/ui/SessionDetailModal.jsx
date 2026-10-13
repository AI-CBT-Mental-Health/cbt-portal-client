/**
 * @file SessionDetailModal — click vào session card → mở modal xem/sửa.
 *
 * Read mode: hiển thị info + buttons (Edit/Delete/Join)
 * Edit mode: form sửa (title, client, type, datetime, duration, location, notes, videoUrl, recurring)
 */

import {
  AlertCircle,
  Calendar,
  Clock,
  Edit,
  ExternalLink,
  FileQuestion,
  MapPin,
  Paperclip,
  Save,
  Trash2,
  Users,
  Video,
  X,
} from 'lucide-react'
import { useState } from 'react'

import { RecurringRuleEditor } from './RecurringRuleEditor'

import { Badge, Button, Card, CardContent, Input, Textarea } from '@/components/ui'
import { useCurricula } from '@/features/curricula/data/useCurricula'
import { useQuizAssignment } from '@/features/quiz/data/useQuizAssignment'
import { QuizAssignmentDialog } from '@/features/quiz/ui/QuizAssignmentDialog'
import { formatVietnamese, formatTime } from '@/features/schedule/domain/calendarUtils'
import {
  detectConflictsForSession,
  detectSeverity,
} from '@/features/schedule/domain/conflictDetector'
import { formatConflictReason } from '@/features/schedule/domain/conflictMessages'
import { SESSION_TYPES } from '@/features/schedule/domain/sessionTypes'

/**
 * Tra curriculum theo `courseId` của buổi hẹn.
 *
 * `courseId` giờ là curriculum id chuẩn (`curriculum-depression-001`) vì BE đã
 * tự ánh xạ các slug cũ (`depression-cbt`) sang id đầy đủ ở cả route ghi và
 * route đọc, nên FE so trực tiếp `===`.
 *
 * @param {{ courseId?: string }} session
 * @param {{ curricula?: object[] }} curriculaData
 * @returns {object|null}
 */
function findCurriculumForSession(session, curriculaData) {
  if (!session?.courseId) return null
  return (curriculaData?.curricula || []).find((c) => c.id === session.courseId) || null
}

/**
 * @param {object} props
 * @param {boolean} props.open
 * @param {function} props.onClose
 * @param {object} props.session
 * @param {object[]} props.allSessions
 * @param {function} props.onSave - (patch) => void
 * @param {function} props.onDelete - () => void
 * @param {boolean} [props.isCreating] - mở ở chế độ tạo buổi mới
 */
export function SessionDetailModal({
  open,
  onClose,
  session,
  allSessions,
  onSave,
  onDelete,
  isCreating = false,
}) {
  const [mode, setMode] = useState('read')
  const [draft, setDraft] = useState(session)
  const [titleError, setTitleError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [quizDialogOpen, setQuizDialogOpen] = useState(false)
  const { data: curriculaData } = useCurricula()
  const { handleQuizSubmit } = useQuizAssignment()

  /**
   * Reset form khi đổi buổi được chọn.
   *
   * Cố tình KHÔNG dùng `useEffect` cho việc này: setState trong effect tạo thêm
   * 1 vòng render và có thể lộ trạng thái trung gian (form cũ hiện 1 nháy trước
   * khi khớp với buổi mới). React khuyến nghị "adjust state during render" —
   * so sánh với giá trị đã lưu, nếu lệch thì set ngay trong render.
   *
   * BUG P0 đã sửa: mở modal "Tạo buổi mới" phải vào thẳng chế độ edit, nếu
   * không sẽ thấy form trống ở read mode và bấm Lưu không được.
   */
  const [lastSessionKey, setLastSessionKey] = useState(
    /** @type {string|null} */ (null),
  )
  const sessionKey = `${session?.id ?? ''}|${isCreating ? 'new' : 'edit'}`
  if (lastSessionKey !== sessionKey) {
    // Cả lần đầu mount lẫn khi đổi buổi đều reset như nhau.
    setLastSessionKey(sessionKey)
    if (session) {
      setDraft({ ...session })
      setMode(isCreating ? 'edit' : 'read')
      setTitleError('')
      setSaveError('')
      setIsSaving(false)
    }
    setQuizDialogOpen(false)
  }

  if (!open || !session || !draft) return null

  const conflicts = detectConflictsForSession(draft, allSessions || [])

  /**
   * Lưu buổi hẹn. Chỉ chuyển về chế độ đọc khi API trả thành công — trước
   * đây `onSave` bị gọi kiểu fire-and-forget nên modal báo "đã lưu" rồi im lặng
   * khi request 422/403, người dùng tin là đã xong và mất cả buổi đó.
   */
  const handleSave = async () => {
    if (isSaving) return
    if (!draft.title || !draft.title.trim()) {
      setTitleError('Vui lòng nhập tiêu đề buổi học.')
      return
    }

    // Chặn lưu khi trùng lịch — theo yêu cầu nghiệp vụ: "trùng thì không cho
    // tạo và báo lý do luôn", không phải để BE tạo xong rồi mới báo.
    //
    // VÌ SAO CHECK Ở FE (và vẫn phải check ở BE — sẽ làm ở task sau):
    //   - UX tức thì: bấm Tạo là modal báo ngay, không phải chờ request.
    //   - Cùng 1 nguồn dữ liệu `allSessions` đã cache từ `useScheduleSessions`
    //     nên kết quả nhất quán với những gì user nhìn thấy ở banner conflict.
    //   - BE có thể cache chậm hơn (1-2s) → tránh tạo buổi "ma" tồn tại vài
    //     giây trước khi BE rollback.
    if (conflicts.length > 0) {
      const reason = conflicts.map(formatConflictReason).join(' ')
      setSaveError(
        `Không thể ${isCreating ? 'tạo' : 'lưu'} buổi học vì trùng lịch. ${reason}`,
      )
      return
    }

    setIsSaving(true)
    setSaveError('')
    try {
      await onSave?.(draft)
      setMode('read')
    } catch (err) {
      setSaveError(err?.message || 'Không lưu được buổi học. Thử lại.')
    } finally {
      setIsSaving(false)
    }
  }

  /**
   * Xoá buổi hẹn. Chỉ đóng modal khi xoá thành công; thất bại thì để người
   * dùng thấy lý do thay vì mất buổi đang xem mà không hiểu vì sao.
   */
  const handleDelete = async () => {
    if (!confirm(`Xóa buổi "${session.title}"?`)) return
    setIsSaving(true)
    setSaveError('')
    try {
      await onDelete?.(session.id)
      onClose?.()
    } catch (err) {
      setSaveError(err?.message || 'Không xoá được buổi học.')
      setIsSaving(false)
    }
  }

  const update = (patch) => setDraft((d) => ({ ...d, ...patch }))

  // Curriculum gắn với buổi hẹn đang soạn (dùng cho dropdown + xem trước).
  const linkedSession = findCurriculumForSession(draft, curriculaData)
  // Chi tiết buổi học tương ứng sessionNumber, để xem trước tài liệu.
  const linkedSessionDetail = linkedSession
    ? (linkedSession.sessions || []).find((s) => s.number === (draft.sessionNumber || 1))
    : null
  // Ở chế độ đọc, session chưa bị sửa nên tra theo bản gốc.
  const readCurriculum = findCurriculumForSession(session, curriculaData)
  const readPreview = readCurriculum
    ? (readCurriculum.sessions || []).find((s) => s.number === (session.sessionNumber || 1))
    : null

  const dateValue = draft.scheduledAt ? draft.scheduledAt.split('T')[0] : ''
  const timeValue = draft.scheduledAt
    ? new Date(draft.scheduledAt).toTimeString().slice(0, 5)
    : '09:00'

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- lớp phủ nền chỉ bắt click để đóng modal; phần tương tác thật nằm trong `Card` bên dưới.
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <Card
        className="max-h-[90vh] w-full max-w-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose?.()
        }}
      >
        <div className="flex items-center justify-between border-b bg-white p-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-brand-500" />
            <h3 className="text-lg font-bold">
              {mode === 'read'
                ? 'Chi tiết buổi học'
                : isCreating
                  ? 'Tạo buổi học mới'
                  : 'Chỉnh sửa buổi học'}
            </h3>
            <Badge variant={session.status === 'completed' ? 'success' : session.status === 'cancelled' ? 'danger' : 'info'}>
              {session.status}
            </Badge>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Đóng">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <CardContent className="max-h-[70vh] space-y-3 overflow-y-auto p-4">
          {mode === 'read' ? (
            <>
              <div>
                <h2 className="text-xl font-bold">{session.title}</h2>
                {session.description && (
                  <p className="mt-1 text-sm text-[var(--color-muted)]">{session.description}</p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <InfoRow icon={<Clock className="h-4 w-4" />} label="Thời gian">
                  {formatVietnamese(session.scheduledAt)} ·{' '}
                  {formatTime(session.scheduledAt)} ({session.duration} phút)
                </InfoRow>
                {session.clientName && (
                  <InfoRow icon={<Users className="h-4 w-4" />} label="Khách hàng">
                    {session.clientName}
                  </InfoRow>
                )}
                {session.type === 'video' && session.videoUrl && (
                  <InfoRow icon={<Video className="h-4 w-4" />} label="Video">
                    <a
                      href={session.videoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-brand-700 underline"
                    >
                      {session.videoUrl}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </InfoRow>
                )}
                {session.location && (
                  <InfoRow icon={<MapPin className="h-4 w-4" />} label="Địa điểm">
                    {session.location}
                  </InfoRow>
                )}
                <InfoRow icon={<Calendar className="h-4 w-4" />} label="Loại buổi">
                  {SESSION_TYPES.find((t) => t.value === session.type)?.label || session.type}
                </InfoRow>
              </div>

              {/* Buổi học đã gắn + xem trước tài liệu (cả 2 chế độ đọc/lưu). */}
              {readPreview && <SessionPreview session={readPreview} />}

              {/* Ghi chú lâm sàng: bài tập KHÔNG nằm trong giáo trình. Bác sĩ giao
                  riêng cho bệnh nhân này ở buổi này, tuỳ tình trạng họ — xem
                  `src/features/treatment/domain/homeworkPolicy.js`. */}
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                <div className="text-xs font-semibold text-blue-800">Bài tập buổi này</div>
                <p className="mt-0.5 text-[11px] text-blue-700">
                  Chưa gán bài tập sẵn. Soạn và giao riêng cho {session.clientName || 'bệnh nhân'} dựa trên
                  đánh giá tình trạng họ.
                </p>
                <Button
                  variant="brand"
                  size="sm"
                  className="mt-2"
                  onClick={() => setQuizDialogOpen(true)}
                >
                  <FileQuestion className="mr-1.5 h-4 w-4" /> Soạn &amp; giao bài tập
                </Button>
              </div>

              {session.notes && (
                <div>
                  <div className="text-xs font-semibold text-[var(--color-muted)]">Ghi chú</div>
                  <p className="mt-1 rounded bg-brand-50/50 p-2 text-sm">{session.notes}</p>
                </div>
              )}

              {session.recurringRuleId && (
                <div className="flex items-center gap-2 rounded bg-blue-50 p-2 text-xs">
                  <Badge variant="info">Recurring</Badge>
                  Rule ID: <code>{session.recurringRuleId}</code>
                </div>
              )}

              {conflicts.length > 0 && (
                <div className="rounded-md border-2 border-red-300 bg-red-50 p-2 text-xs text-red-900">
                  <strong>⚠ {conflicts.length} xung đột:</strong>
                  <ul className="mt-1 list-disc pl-4">
                    {conflicts.map((c, i) => (
                      <li key={i}>
                        {formatConflictReason(c)} (severity: {detectSeverity(c.overlapMin)})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <label htmlFor="sd-title" className="text-xs font-semibold">Tiêu đề</label>
                <Input
                  id="sd-title"
                  value={draft.title}
                  onChange={(e) => {
                    setTitleError('')
                    update({ title: e.target.value })
                  }}
                  placeholder="VD: Buổi 3 — Nhận diện suy nghĩ tự động"
                  className={titleError ? 'border-red-400' : undefined}
                />
                {titleError && (
                  <p className="text-xs text-red-600">{titleError}</p>
                )}
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="sd-date" className="text-xs font-semibold">Ngày</label>
                  <Input
                    id="sd-date"
                    type="date"
                    value={dateValue}
                    onChange={(e) => {
                      const newDate = new Date(draft.scheduledAt)
                      const [y, m, d2] = e.target.value.split('-')
                      newDate.setFullYear(Number(y), Number(m) - 1, Number(d2))
                      update({ scheduledAt: newDate.toISOString() })
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="sd-time" className="text-xs font-semibold">Giờ</label>
                  <Input
                    id="sd-time"
                    type="time"
                    value={timeValue}
                    onChange={(e) => {
                      const [h, m] = e.target.value.split(':')
                      const newDate = new Date(draft.scheduledAt)
                      newDate.setHours(Number(h), Number(m), 0, 0)
                      update({ scheduledAt: newDate.toISOString() })
                    }}
                  />
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="sd-duration" className="text-xs font-semibold">
                    Thời lượng (phút)
                  </label>
                  <Input
                    id="sd-duration"
                    type="number"
                    value={draft.duration}
                    onChange={(e) => update({ duration: Number(e.target.value) })}
                    min="15"
                    max="240"
                    step="5"
                  />
                </div>
              <div className="space-y-1.5">
                <label htmlFor="sd-type" className="text-xs font-semibold">
                  Loại
                </label>
                <select
                  id="sd-type"
                  value={draft.type}
                    onChange={(e) => update({ type: e.target.value })}
                    className="cbt-input-pill h-10 w-full text-sm"
                  >
                    {SESSION_TYPES.map(({ value, label }) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="sd-client" className="text-xs font-semibold">Khách hàng</label>
                <Input
                  id="sd-client"
                  value={draft.clientName || ''}
                  onChange={(e) => update({ clientName: e.target.value })}
                />
              </div>

              {draft.type === 'video' && (
                <div className="space-y-1.5">
                  <label htmlFor="sd-video-url" className="text-xs font-semibold">
                    Video URL
                  </label>
                  <Input
                    id="sd-video-url"
                    value={draft.videoUrl || ''}
                    onChange={(e) => update({ videoUrl: e.target.value })}
                  />
                </div>
              )}

              {/* Địa điểm không bắt buộc, và hiện với MỌI loại buổi (kể cả chat
                  ẩn danh) vì người dùng có thể muốn ghi "gặp online qua Zalo"
                  hay địa chỉ gửi tài liệu. Trước đây field này chỉ hiện khi
                  type === 'in_person'. */}
              <div className="space-y-1.5">
                <label htmlFor="sd-location" className="text-xs font-semibold">
                  Địa điểm (không bắt buộc)
                </label>
                <Input
                  id="sd-location"
                  value={draft.location || ''}
                  onChange={(e) => update({ location: e.target.value })}
                  placeholder="VD: Phòng 305, hoặc bỏ trống"
                />
              </div>

              {/* Gắn buổi hẹn vào 1 buổi học trong curriculum để kiểm soát
                  nội dung dạy và cho người dùng xem trước tài liệu. */}
              <div className="space-y-1.5">
                <label htmlFor="sd-course" className="text-xs font-semibold">
                  Gắn buổi học (không bắt buộc)
                </label>
                <select
                  id="sd-course"
                  value={draft.courseId || ''}
                  onChange={(e) => {
                    const courseId = e.target.value
                    update({ courseId, sessionNumber: courseId ? draft.sessionNumber || 1 : undefined })
                  }}
                  className="cbt-input-pill h-10 w-full text-sm"
                >
                  <option value="">— Chưa gắn —</option>
                  {(curriculaData?.curricula || []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.shortTitle || c.title}
                    </option>
                  ))}
                </select>
              </div>

              {draft.courseId && linkedSession && (
                <div className="space-y-1.5">
                  <label htmlFor="sd-session-num" className="text-xs font-semibold">
                    Buổi thứ mấy
                  </label>
                  <select
                    id="sd-session-num"
                    value={draft.sessionNumber || 1}
                    onChange={(e) => update({ sessionNumber: Number(e.target.value) })}
                    className="cbt-input-pill h-10 w-full text-sm"
                  >
                    {(linkedSession.sessions || []).map((s) => (
                      <option key={s.number} value={s.number}>
                        Buổi {s.number} — {s.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {linkedSessionDetail && <SessionPreview session={linkedSessionDetail} />}

              {/* Banner cảnh báo trùng lịch TRONG edit/create mode — hiển thị
                  real-time mỗi khi user đổi ngày/giờ/thời lượng. Read mode
                  (phía trên) đã có 1 banner riêng hiển thị kết quả tổng.

                  Khi có conflict, nút "Tạo buổi học" / "Lưu" cũng bị disable
                  (xem `disabled={isSaving || conflicts.length > 0}` ở footer
                  bên dưới) để chặn hành vi gửi request khi biết chắc sẽ fail. */}
              {conflicts.length > 0 && (
                <div
                  className="rounded-md border-2 border-red-300 bg-red-50 p-3 text-xs text-red-900"
                  data-testid="session-conflict-banner"
                  role="alert"
                >
                  <div className="flex items-center gap-1.5 font-semibold">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Không thể {isCreating ? 'tạo' : 'lưu'} — trùng với{' '}
                    {conflicts.length} buổi đã có:
                  </div>
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
                    {conflicts.map((c, i) => (
                      <li key={i}>{formatConflictReason(c)}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="sd-notes" className="text-xs font-semibold">Ghi chú</label>
                <Textarea
                  id="sd-notes"
                  value={draft.notes || ''}
                  onChange={(e) => update({ notes: e.target.value })}
                  rows={2}
                />
              </div>

              <RecurringRuleEditor
                rule={draft.recurringRule}
                onChange={(rule) => update({ recurringRule: rule })}
              />
            </>
          )}
        </CardContent>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-brand-50/30 p-4">
          {mode === 'read' ? (
            <>
              {/* BUG P0: buổi đang soạn chưa lưu thì không có nút Xoá. */}
              {!isCreating && (
                <Button variant="ghost" onClick={handleDelete} className="text-red-500" disabled={isSaving}>
                  <Trash2 className="mr-1 h-4 w-4" /> Xóa
                </Button>
              )}
              <div className="flex gap-2">
                <Button variant="outline" onClick={onClose}>
                  Đóng
                </Button>
                <Button variant="brand" onClick={() => setMode('edit')}>
                  <Edit className="mr-1 h-4 w-4" /> Chỉnh sửa
                </Button>
              </div>
            </>
          ) : (
            <>
              {saveError ? (
                <p className="flex items-center gap-1.5 text-xs text-red-600" role="alert">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {saveError}
                </p>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => (isCreating ? onClose() : setMode('read'))}
                  disabled={isSaving}
                >
                  Hủy
                </Button>
                <Button
                  variant="brand"
                  onClick={handleSave}
                  disabled={isSaving || conflicts.length > 0}
                  title={conflicts.length > 0 ? 'Buổi học đang trùng lịch với buổi khác' : undefined}
                >
                  <Save className="mr-1 h-4 w-4" />{' '}
                  {isSaving ? 'Đang lưu…' : isCreating ? 'Tạo buổi học' : 'Lưu'}
                </Button>
              </div>
            </>
          )}
        </div>
      </Card>

      {/* Giao bài tập riêng cho buổi hẹn này — bài tập phụ thuộc tình trạng
          bệnh nhân nên không bao giờ soạn sẵn trong curriculum.

          Buổi hẹn đã mang sẵn `courseId` + `sessionNumber`, nên dialog tự gắn
          đúng chương trình và đúng buổi — bác sĩ không phải chọn lại. */}
      <QuizAssignmentDialog
        open={quizDialogOpen}
        onClose={() => setQuizDialogOpen(false)}
        courseContext={{
          // Tên chương trình để bác sĩ thấy mình đang giao cho ai, học khoá nào.
          title: readCurriculum
            ? `${readCurriculum.shortTitle || readCurriculum.title} — Buổi ${session.sessionNumber || 1}`
            : session.title,
          courseId: readCurriculum?.id,
          sessions: readCurriculum?.sessions || [],
          clientId: session.clientId,
          clientName: session.clientName,
          // Đường chính xác nhất: gắn sẵn chương trình + buổi của chính buổi hẹn
          // này, ghi đè giá trị suy ra từ lịch.
          enrollment: readCurriculum
            ? { courseId: readCurriculum.id, sessionNumber: session.sessionNumber || null }
            : null,
        }}
        onSubmit={handleQuizSubmit}
      />
    </div>
  )
}

function InfoRow({ icon, label, children }) {
  return (
    <div className="flex items-start gap-2 rounded bg-brand-50/30 p-2 text-xs">
      <span className="text-brand-500">{icon}</span>
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-[var(--color-muted)]">{label}</div>
        <div className="mt-0.5 break-words">{children}</div>
      </div>
    </div>
  )
}

/**
 * Xem trước nội dung buổi học đã gắn: mục tiêu + phân bổ thời gian +
 * tài liệu đính kèm. Cho người dùng biết buổi sắp tới dạy cái gì trước khi
 * vào học.
 *
 * @param {{ session: { number?: number, title?: string, objectives?: string[],
 *   agenda?: {item: string, minutes: number}[], attachments?: object[] } }} props
 */
function SessionPreview({ session }) {
  const objectives = session.objectives || []
  const agenda = session.agenda || []
  const attachments = session.attachments || []

  return (
    <div className="space-y-2 rounded-lg border border-brand-200 bg-brand-50/40 p-3">
      <div className="text-xs font-semibold text-brand-700">
        Xem trước buổi {session.number} — {session.title}
      </div>

      {objectives.length > 0 && (
        <div>
          <div className="text-[11px] font-semibold text-[var(--color-muted)]">Mục tiêu</div>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs">
            {objectives.map((o, i) => (
              <li key={i}>{o}</li>
            ))}
          </ul>
        </div>
      )}

      {agenda.length > 0 && (
        <div>
          <div className="text-[11px] font-semibold text-[var(--color-muted)]">
            Phân bổ thời gian
          </div>
          <ul className="mt-1 space-y-0.5 text-xs">
            {agenda.map((a, i) => (
              <li key={i} className="flex justify-between gap-2">
                <span>{a.item}</span>
                <span className="shrink-0 font-mono text-[var(--color-muted)]">{a.minutes}p</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {attachments.length > 0 && (
        <div>
          <div className="text-[11px] font-semibold text-[var(--color-muted)]">Tài liệu</div>
          <ul className="mt-1 space-y-0.5 text-xs">
            {attachments.map((a) => (
              <li key={a.id} className="flex items-center gap-1">
                <Paperclip className="h-3 w-3" /> {a.name}
              </li>
            ))}
          </ul>
        </div>
      )}

      {objectives.length === 0 && agenda.length === 0 && attachments.length === 0 && (
        <p className="text-xs text-[var(--color-muted)]">
          Buổi học này chưa có mục tiêu, agenda hay tài liệu.
        </p>
      )}
    </div>
  )
}