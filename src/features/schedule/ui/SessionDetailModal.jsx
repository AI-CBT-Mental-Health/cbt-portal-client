/**
 * @file SessionDetailModal — click vào session card → mở modal xem/sửa.
 *
 * Read mode: hiển thị info + buttons (Edit/Delete/Join)
 * Edit mode: form sửa (title, client, datetime, duration, location, notes, recurring)
 *
 * Hệ thống hiện chỉ hỗ trợ 1 loại buổi duy nhất: `chat` (Chat ẩn danh).
 * Field "Loại" bị ẩn khỏi UI nhưng vẫn có trong draft/payload để tương thích
 * schema BE. Trước đây còn hỗ trợ video call / tại phòng — đã gỡ ở Phase 7b.
 */

import { useQuery } from '@tanstack/react-query'
import {
  AlertCircle,
  Calendar,
  Clock,
  Edit,
  BookOpen,
  MapPin,
  Paperclip,
  Save,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { ClientPickerField } from './ClientPickerField'
import { RecurringRuleEditor } from './RecurringRuleEditor'

import { PresetField } from '@/components/curriculum/preset-field'
import {
  SessionModuleSelect,
  SessionModuleList,
} from '@/components/curriculum/session-module-select'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Input,
  Textarea,
} from '@/components/ui'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { clientDisplayName } from '@/core/format/displayIdentity'
import { apiFetch } from '@/core/http/httpClient'
import { CBT_REFERENCE_CATALOG } from '@/features/curricula/data/cbtReferenceCatalog'
import { useCurricula } from '@/features/curricula/data/useCurricula'
import { formatVietnamese, formatTime } from '@/features/schedule/domain/calendarUtils'
import {
  detectConflictsForSession,
  detectSeverity,
} from '@/features/schedule/domain/conflictDetector'
import { formatConflictReason } from '@/features/schedule/domain/conflictMessages'
import { useAuthStore } from '@/stores/authStore'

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
const STATUS_LABELS = {
  scheduled: 'Sắp tới',
  in_progress: 'Đang diễn ra',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy',
}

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
  isCreating = false,
}) {
  const [mode, setMode] = useState('read')
  const [draft, setDraft] = useState(session)
  const [titleError, setTitleError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [clientError, setClientError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [cancellationReason, setCancellationReason] = useState('')
  const { data: curriculaData } = useCurricula()
  const user = useAuthStore((s) => s.user)
  const {
    data: enrollmentData,
    isLoading: enrollmentsLoading,
    isError: enrollmentsError,
  } = useQuery({
    queryKey: ['enrollments', draft?.clientId],
    queryFn: () => apiFetch(`/curricula/enrollments/client/${encodeURIComponent(draft.clientId)}`),
    enabled: open && !!draft?.clientId,
    staleTime: 0,
    refetchInterval: open ? 10000 : false,
  })
  const availableCurricula = (curriculaData?.curricula || []).filter((course) =>
    enrollmentData?.enrollments?.some(
      (e) => e.curriculumId === course.id && e.status === 'active' && e.counselorId === user?.id,
    ),
  )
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
  const [lastSessionKey, setLastSessionKey] = useState(/** @type {string|null} */ (null))
  const sessionKey = `${session?.id ?? ''}|${isCreating ? 'new' : 'edit'}`
  if (lastSessionKey !== sessionKey) {
    // Cả lần đầu mount lẫn khi đổi buổi đều reset như nhau.
    setLastSessionKey(sessionKey)
    if (session) {
      setDraft({ ...session })
      setMode(isCreating ? 'edit' : 'read')
      setTitleError('')
      setSaveError('')
      setClientError('')
      setIsSaving(false)
    }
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
      setTitleError('Vui lòng nhập tiêu đề phiên điều trị.')
      return
    }

    // Bắt buộc chọn bệnh nhân khi TẠO buổi hẹn.
    //
    // VÌ SAO: `clientId` là khóa để bệnh nhân nhìn thấy buổi hẹn của mình
    // (BE ép `clientId = req.user.id` khi client gọi `GET /schedule/sessions`).
    // Buổi tạo mà không có `clientId` sẽ "mồ côi" — không ai thấy, nhưng vẫn
    // chiếm chỗ trên lịch của tham vấn viên và đếm vào số liệu.
    if (isCreating && !draft.clientId) {
      setClientError('Vui lòng chọn khách hàng.')
      return
    }
    setClientError('')
    if (!availableCurricula.some((c) => c.id === draft.courseId) || !draft.sessionNumber) {
      setSaveError(
        'Chọn chương trình khách hàng đã xác nhận tham gia và buổi điều trị trước khi lưu.',
      )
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
        `Không thể ${isCreating ? 'tạo' : 'lưu'} phiên điều trị vì trùng lịch. ${reason}`,
      )
      return
    }

    setIsSaving(true)
    setSaveError('')
    try {
      await onSave?.({
        ...draft,
        moduleIds:
          draft.moduleIds ??
          findCurriculumForSession(draft, curriculaData)?.sessions?.find(
            (item) => item.number === (draft.sessionNumber || 1),
          )?.moduleIds ??
          [],
      })
      setMode('read')
    } catch (err) {
      setSaveError(err?.message || 'Không lưu được phiên điều trị. Thử lại.')
    } finally {
      setIsSaving(false)
    }
  }

  /**
   * Xoá buổi hẹn. Chỉ đóng modal khi xoá thành công; thất bại thì để người
   * dùng thấy lý do thay vì mất buổi đang xem mà không hiểu vì sao.
   */
  const handleDelete = async () => {
    setIsSaving(true)
    setSaveError('')
    try {
      if (!cancellationReason.trim()) {
        setSaveError('Vui lòng nhập lý do hủy lịch.')
        setIsSaving(false)
        return
      }
      await onSave?.({
        id: session.id,
        status: 'cancelled',
        cancellationReason: cancellationReason.trim(),
      })
      setConfirmDeleteOpen(false)
      onClose?.()
    } catch (err) {
      setSaveError(err?.message || 'Không xoá được phiên điều trị.')
      setIsSaving(false)
    }
  }

  const update = (patch) => setDraft((d) => ({ ...d, ...patch }))

  // Curriculum gắn với buổi hẹn đang soạn (dùng cho dropdown + xem trước).
  const linkedSession = findCurriculumForSession(draft, curriculaData)
  // Chi tiết phiên điều trị tương ứng sessionNumber, để xem trước tài liệu.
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

  // shadcn Dialog (Radix): focus trap, Escape, click-outside and scroll lock
  // come from the primitive instead of a hand-rolled overlay.
  return (
    <>
      <Dialog open={open} onOpenChange={(next) => !next && onClose?.()}>
        <DialogContent
          hideClose
          aria-describedby={undefined}
          className="max-w-2xl gap-0 overflow-hidden rounded-3xl border-0 p-0"
        >
          <div className="flex items-center justify-between border-b border-slate-900/[0.06] px-5 py-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-brand-600" aria-hidden="true" />
              <DialogTitle className="text-[17px] font-semibold leading-tight text-slate-900">
                {mode === 'read'
                  ? 'Chi tiết phiên điều trị'
                  : isCreating
                    ? 'Tạo phiên điều trị mới'
                    : 'Chỉnh sửa phiên điều trị'}
              </DialogTitle>
              <Badge
                variant={
                  session.status === 'completed'
                    ? 'success'
                    : session.status === 'cancelled'
                      ? 'danger'
                      : 'info'
                }
              >
                {STATUS_LABELS[session.status] || session.status}
              </Badge>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              className="rounded-full bg-slate-900/[0.05] text-slate-600 hover:bg-slate-900/[0.08]"
              onClick={onClose}
              aria-label="Đóng"
            >
              <X />
            </Button>
          </div>

          <div className="max-h-[70vh] space-y-3 overflow-y-auto p-5">
            {mode === 'read' ? (
              <>
                <div>
                  <h2 className="text-[20px] font-medium text-slate-900">{session.title}</h2>
                  {session.description && (
                    <p className="mt-1 text-sm text-[var(--color-muted)]">{session.description}</p>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <InfoRow icon={<Clock className="h-4 w-4" />} label="Thời gian">
                    {formatVietnamese(session.scheduledAt)} · {formatTime(session.scheduledAt)} (
                    {session.duration} phút)
                  </InfoRow>
                  {session.clientName && (
                    <InfoRow icon={<Users className="h-4 w-4" />} label="Khách hàng">
                      {session.clientName}
                    </InfoRow>
                  )}
                  {session.location && (
                    <InfoRow icon={<MapPin className="h-4 w-4" />} label="Địa điểm">
                      {session.location}
                    </InfoRow>
                  )}
                  {/* Hệ thống hiện chỉ hỗ trợ 1 hình thức duy nhất: Chat ẩn danh
                    (xem `sessionTypes.js`). Field cố định, không cho chọn. */}
                  <InfoRow icon={<Calendar className="h-4 w-4" />} label="Hình thức">
                    Chat ẩn danh
                  </InfoRow>
                </div>

                {/* Phiên điều trị đã gắn + xem trước tài liệu (cả 2 chế độ đọc/lưu). */}
                <SessionModuleList
                  moduleIds={
                    session.moduleIds?.length ? session.moduleIds : readPreview?.moduleIds || []
                  }
                />
                {readPreview && <SessionPreview session={readPreview} />}

                {session.clientId && session.courseId ? (
                  <Link
                    to={`/therapist/clients/${encodeURIComponent(session.clientId)}/courses/${encodeURIComponent(session.courseId)}?sessionNumber=${session.sessionNumber || 1}&appointmentId=${encodeURIComponent(session.id)}`}
                    onClick={onClose}
                    className="flex items-center gap-3 rounded-2xl bg-brand-50 p-4 text-brand-800 hover:bg-brand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                  >
                    <BookOpen className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>
                      <span className="block text-sm font-semibold">
                        Mở không gian trị liệu của phiên →
                      </span>
                      <span className="mt-1 block text-xs">
                        {readCurriculum?.title || 'Chương trình điều trị'} · Buổi{' '}
                        {session.sessionNumber || 1}
                      </span>
                    </span>
                  </Link>
                ) : (
                  <p className="text-sm text-slate-500">
                    Chưa liên kết chương trình điều trị. Chọn “Chỉnh sửa” để liên kết chương trình
                    và phiên học.
                  </p>
                )}

                {session.notes && (
                  <div>
                    <div className="text-xs font-semibold text-[var(--color-muted)]">Ghi chú</div>
                    <p className="mt-1 rounded bg-brand-50/50 p-2 text-sm">{session.notes}</p>
                  </div>
                )}

                {session.recurringRuleId && (
                  <div className="flex items-center gap-2 rounded bg-blue-50 p-2 text-xs">
                    <Badge variant="info">Lặp lại</Badge>
                    Mã quy tắc: <code>{session.recurringRuleId}</code>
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
              <div className="space-y-6">
                {/* ── 1. Hero — title + meta ── */}
                <div className="space-y-2">
                  <label htmlFor="sd-title" className="text-[11px] font-medium text-slate-500">
                    Tiêu đề <span className="text-rose-500">*</span>
                  </label>
                  <PresetField
                    id="sd-title"
                    value={draft.title}
                    options={[
                      ...new Set(
                        CBT_REFERENCE_CATALOG.programs.flatMap((program) =>
                          program.sessions.map((item) => item.title),
                        ),
                      ),
                    ]}
                    onChange={(title) => {
                      setTitleError('')
                      update({ title })
                    }}
                    maxLength={300}
                    placeholder="Chọn tiêu đề buổi CBT"
                  />
                  {titleError && (
                    <p className="flex items-center gap-1 text-xs text-rose-600">
                      <AlertCircle className="h-3 w-3" /> {titleError}
                    </p>
                  )}
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Chat ẩn danh
                    </span>
                    {draft.clientName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Khách hàng: {draft.clientName}</span>
                      </>
                    )}
                    {draft.courseId && linkedSession && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Đã gắn: {linkedSession.shortTitle || linkedSession.title}</span>
                      </>
                    )}
                  </p>
                </div>

                {/* ── 2. Schedule — date | time | duration (chip) + conflict inline ── */}
                <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface-2)] p-4">
                  <div className="mb-3 text-[11px] font-medium text-slate-500">Thời gian</div>
                  <div className="grid gap-3 sm:grid-cols-[1.4fr_1fr_auto] sm:items-end">
                    <div className="space-y-1.5">
                      <label htmlFor="sd-date" className="text-[11px] font-medium text-slate-500">
                        Ngày
                      </label>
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
                        className="h-10 text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="sd-time" className="text-[11px] font-medium text-slate-500">
                        Giờ
                      </label>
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
                        className="h-10 text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium text-slate-500">
                        Thời lượng dự kiến (phút)
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {[30, 45, 50, 60, 90].map((preset) => {
                          const isActive = draft.duration === preset
                          return (
                            <Button
                              key={preset}
                              variant={isActive ? 'brand' : 'tinted'}
                              size="sm"
                              className="min-w-12"
                              onClick={() => update({ duration: preset })}
                              aria-pressed={isActive}
                            >
                              {preset}
                            </Button>
                          )
                        })}
                        <Input
                          type="number"
                          value={draft.duration}
                          onChange={(e) => update({ duration: Number(e.target.value) })}
                          min="15"
                          max="240"
                          step="5"
                          className="h-10 w-16 text-center text-sm"
                          title="Tự đặt (phút)"
                          aria-label="Thời lượng tuỳ chỉnh"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Conflict inline — compact 1 dòng + expand details. Trước đây là
                    banner đỏ full-width chiếm nhiều chỗ; nay gom vào dưới datetime
                    vì conflict phụ thuộc trực tiếp vào 3 trường này. */}
                  {conflicts.length > 0 && (
                    <div
                      className="mt-3 flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs text-rose-900"
                      data-testid="session-conflict-banner"
                      role="alert"
                    >
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">
                          Trùng với {conflicts.length} buổi đã có
                          {conflicts[0]?.existing?.title
                            ? ` — “${conflicts[0].existing.title}”`
                            : ''}
                          {conflicts.length > 1 ? ` (+${conflicts.length - 1})` : ''}
                        </p>
                        <ul className="mt-0.5 space-y-0.5 text-[11px] text-rose-800">
                          {conflicts.slice(0, 2).map((c, i) => (
                            <li key={i}>• {formatConflictReason(c)}</li>
                          ))}
                          {conflicts.length > 2 && (
                            <li className="italic text-rose-700">
                              + {conflicts.length - 2} xung đột khác…
                            </li>
                          )}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>

                {/* ── 3. Content — client + location (2-col) + curriculum (full) ── */}
                <div className="grid gap-3 sm:grid-cols-2">
                  {/* Chọn bệnh nhân bằng picker (KHÔNG phải text input tự do).
                      Ô text cũ chỉ ghi `clientName` — thiếu `clientId` là
                      bệnh nhân không thấy buổi hẹn (xem `ClientPickerField`). */}
                  <ClientPickerField
                    value={draft.clientId ?? null}
                    onChange={(client) =>
                      update({
                        clientId: client?.id ?? null,
                        clientName: client ? clientDisplayName(client) : '',
                        courseId: '',
                        sessionNumber: undefined,
                      })
                    }
                    fallbackLabel={draft.clientName || ''}
                    error={clientError}
                  />

                  <div className="space-y-1.5">
                    <label htmlFor="sd-location" className="text-[11px] font-medium text-slate-500">
                      Địa điểm{' '}
                      <span className="font-normal normal-case text-slate-400">(tuỳ chọn)</span>
                    </label>
                    <Input
                      id="sd-location"
                      value={draft.location || ''}
                      onChange={(e) => update({ location: e.target.value })}
                      placeholder="Bỏ trống nếu chat online"
                      className="h-9 text-sm"
                    />
                  </div>
                </div>

                {/* Gắn buổi hẹn vào 1 phiên điều trị trong curriculum để kiểm soát
                  nội dung dạy và cho người dùng xem trước tài liệu. */}
                <div className="space-y-1.5">
                  <label htmlFor="sd-course" className="text-[11px] font-medium text-slate-500">
                    Chương trình điều trị <span className="text-rose-500">*</span>
                  </label>
                  <Select
                    id="sd-course"
                    value={draft.courseId || ''}
                    disabled={
                      !draft.clientId || enrollmentsLoading || availableCurricula.length === 0
                    }
                    onValueChange={(courseId) => {
                      update({
                        courseId,
                        moduleIds: undefined,
                        sessionNumber: (availableCurricula.find((c) => c.id === courseId)
                          ?.sessions || [])[0]?.number,
                      })
                    }}
                  >
                    <SelectTrigger
                      id="sd-course"
                      className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                    >
                      <SelectValue
                        placeholder={
                          !draft.clientId
                            ? 'Chọn khách hàng trước'
                            : enrollmentsLoading
                              ? 'Đang tải chương trình…'
                              : 'Chọn chương trình đang điều trị'
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {availableCurricula.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.shortTitle || c.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {draft.clientId &&
                  (enrollmentsLoading ? (
                    <p className="text-sm text-slate-500">Đang tải chương trình của khách hàng…</p>
                  ) : enrollmentsError ? (
                    <p role="alert" className="text-sm text-red-600">
                      Không tải được chương trình của khách hàng.
                    </p>
                  ) : availableCurricula.length === 0 ? (
                    <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
                      <p>
                        Khách hàng chưa có chương trình đang tham gia. Gửi lời mời từ kho chương
                        trình vào chat và chờ họ xác nhận tham gia.
                      </p>
                      <Link
                        to="/therapist/courses?tab=personal"
                        onClick={onClose}
                        className="mt-2 inline-block font-semibold underline"
                      >
                        Mở kho chương trình →
                      </Link>
                    </div>
                  ) : null)}

                {draft.courseId && linkedSession && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="sd-session-num"
                      className="text-[11px] font-medium text-slate-500"
                    >
                      Buổi thứ mấy
                    </label>
                    <Select
                      id="sd-session-num"
                      value={String(draft.sessionNumber || 1)}
                      onValueChange={(v) =>
                        update({ sessionNumber: Number(v), moduleIds: undefined })
                      }
                    >
                      <SelectTrigger
                        id="sd-session-num"
                        className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(linkedSession.sessions || []).map((s) => (
                          <SelectItem key={s.number} value={String(s.number)}>
                            Buổi {s.number} — {s.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <SessionModuleSelect
                  value={draft.moduleIds ?? linkedSessionDetail?.moduleIds ?? []}
                  onChange={(moduleIds) => update({ moduleIds })}
                />
                {linkedSessionDetail && <SessionPreview session={linkedSessionDetail} />}

                {/* Notes + Recurring — gom vào 'Thêm' section, gọn nhất có thể. */}
                <Accordion
                  type="single"
                  collapsible
                  className="rounded-2xl bg-slate-900/[0.03] px-4"
                >
                  <AccordionItem value="more" className="border-b-0">
                    <AccordionTrigger className="items-center text-slate-700 hover:no-underline">
                      <span className="flex items-center gap-2">
                        <Edit className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        Thêm ghi chú &amp; lặp lại
                      </span>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="space-y-3 pb-2">
                        <div className="space-y-1.5">
                          <label
                            htmlFor="sd-notes"
                            className="text-[11px] font-medium text-slate-500"
                          >
                            Ghi chú lâm sàng
                          </label>
                          <Textarea
                            id="sd-notes"
                            value={draft.notes || ''}
                            onChange={(e) => update({ notes: e.target.value })}
                            rows={3}
                            placeholder="Mục tiêu phiên điều trị, dặn dò đặc biệt, hoặc context cần nhớ…"
                            className="text-sm"
                          />
                        </div>
                        <RecurringRuleEditor
                          rule={draft.recurringRule}
                          onChange={(rule) => update({ recurringRule: rule })}
                        />
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/[0.06] bg-slate-50/80 px-5 py-4">
            {mode === 'read' ? (
              <>
                {/* BUG P0: buổi đang soạn chưa lưu thì không có nút Xoá. */}
                {!isCreating && (
                  <Button
                    variant="destructive-tinted"
                    onClick={() => setConfirmDeleteOpen(true)}
                    disabled={isSaving}
                  >
                    <Trash2 aria-hidden="true" /> Hủy lịch hẹn
                  </Button>
                )}
                <div className="flex gap-2">
                  <Button variant="tinted" onClick={onClose}>
                    Đóng
                  </Button>
                  <Button variant="brand" className="rounded-full" onClick={() => setMode('edit')}>
                    <Edit aria-hidden="true" /> Chỉnh sửa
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
                    variant="tinted"
                    onClick={() => (isCreating ? onClose() : setMode('read'))}
                    disabled={isSaving}
                  >
                    Hủy
                  </Button>
                  <Button
                    variant="brand"
                    className="rounded-full"
                    onClick={handleSave}
                    disabled={
                      isSaving ||
                      conflicts.length > 0 ||
                      enrollmentsLoading ||
                      !availableCurricula.some((c) => c.id === draft.courseId) ||
                      !draft.sessionNumber
                    }
                    title={
                      conflicts.length > 0
                        ? 'Phiên điều trị đang trùng lịch với buổi khác'
                        : undefined
                    }
                  >
                    <Save aria-hidden="true" />{' '}
                    {isSaving ? 'Đang lưu…' : isCreating ? 'Tạo phiên điều trị' : 'Lưu'}
                  </Button>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={confirmDeleteOpen}
        onOpenChange={(open) => {
          if (!isSaving) setConfirmDeleteOpen(open)
        }}
      >
        <DialogContent>
          <DialogTitle>Hủy lịch hẹn</DialogTitle>
          <p className="text-sm text-slate-500">
            Lịch hẹn được giữ trong lịch sử. Khách hàng sẽ nhận thông báo hủy.
          </p>
          <label htmlFor="schedule-cancel-reason">Lý do hủy lịch</label>
          <textarea
            id="schedule-cancel-reason"
            maxLength={2000}
            value={cancellationReason}
            onChange={(event) => setCancellationReason(event.target.value)}
            className="min-h-24 rounded-xl border p-3"
          />
          {saveError && (
            <p role="alert" className="text-sm text-red-700">
              {saveError}
            </p>
          )}
          <Button
            disabled={!cancellationReason.trim() || isSaving || session.status === 'completed'}
            onClick={handleDelete}
          >
            {isSaving ? 'Đang hủy…' : 'Xác nhận hủy và thông báo'}
          </Button>
        </DialogContent>
      </Dialog>
    </>
  )
}

function InfoRow({ icon, label, children }) {
  return (
    <div className="flex items-start gap-2 border-b border-dashed border-[var(--color-border)] py-1.5 text-sm">
      <span className="mt-0.5 shrink-0 text-brand-500">{icon}</span>
      <div className="flex-1 min-w-0">
        <div className="text-[11px] font-medium text-[var(--color-muted)]">{label}</div>
        <div className="mt-0.5 break-words text-[var(--color-text)]">{children}</div>
      </div>
    </div>
  )
}

/**
 * Xem trước nội dung phiên điều trị đã gắn: mục tiêu + phân bổ thời gian +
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
          Phiên điều trị này chưa có mục tiêu, agenda hay tài liệu.
        </p>
      )}
    </div>
  )
}
