/**
 * @file SessionDetailModal — click vào session card → mở modal xem/sửa.
 *
 * Read mode: hiển thị info + buttons (Edit/Delete/Join)
 * Edit mode: form sửa (title, client, type, datetime, duration, location, notes, videoUrl, recurring)
 */

import { useEffect, useState } from 'react'
import {
  Calendar,
  Clock,
  Edit,
  ExternalLink,
  MapPin,
  Save,
  Trash2,
  Users,
  Video,
  X,
} from 'lucide-react'

import { Badge, Button, Card, CardContent, Input, Textarea } from '@/components/ui'
import { formatVietnamese, formatTime } from '@/features/schedule/domain/calendarUtils'
import {
  detectConflictsForSession,
  detectSeverity,
} from '@/features/schedule/domain/conflictDetector'

import { RecurringRuleEditor } from './RecurringRuleEditor'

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

  useEffect(() => {
    if (session) {
      setDraft({ ...session })
      // BUG P0: mở modal "Tạo buổi mới" phải vào thẳng chế độ edit,
      // nếu không sẽ thấy form trống ở read mode và bấm Lưu không được.
      setMode(isCreating ? 'edit' : 'read')
      setTitleError('')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id, isCreating])

  if (!open || !session || !draft) return null

  const conflicts = detectConflictsForSession(draft, allSessions || [])

  const handleSave = () => {
    if (!draft.title || !draft.title.trim()) {
      setTitleError('Vui lòng nhập tiêu đề buổi học.')
      return
    }
    onSave?.(draft)
    setMode('read')
  }

  const handleDelete = () => {
    if (confirm(`Xóa buổi "${session.title}"?`)) {
      onDelete?.(session.id)
      onClose?.()
    }
  }

  const update = (patch) => setDraft((d) => ({ ...d, ...patch }))

  const dateValue = draft.scheduledAt ? draft.scheduledAt.split('T')[0] : ''
  const timeValue = draft.scheduledAt
    ? new Date(draft.scheduledAt).toTimeString().slice(0, 5)
    : '09:00'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <Card
        className="max-h-[90vh] w-full max-w-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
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
                        Trùm với "{c.session.title}" ({Math.round(c.overlapMin)} phút, severity:{' '}
                        {detectSeverity(c.overlapMin)})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Tiêu đề</label>
                <Input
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
                  <label className="text-xs font-semibold">Ngày</label>
                  <Input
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
                  <label className="text-xs font-semibold">Giờ</label>
                  <Input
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
                  <label className="text-xs font-semibold">Thời lượng (phút)</label>
                  <Input
                    type="number"
                    value={draft.duration}
                    onChange={(e) => update({ duration: Number(e.target.value) })}
                    min="15"
                    max="240"
                    step="5"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Loại</label>
                  <select
                    value={draft.type}
                    onChange={(e) => update({ type: e.target.value })}
                    className="cbt-input-pill h-10 w-full text-sm"
                  >
                    <option value="video">Video call</option>
                    <option value="in_person">Tại phòng</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Khách hàng</label>
                <Input
                  value={draft.clientName || ''}
                  onChange={(e) => update({ clientName: e.target.value })}
                />
              </div>

              {draft.type === 'video' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Video URL</label>
                  <Input
                    value={draft.videoUrl || ''}
                    onChange={(e) => update({ videoUrl: e.target.value })}
                  />
                </div>
              )}

              {draft.type === 'in_person' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Địa điểm</label>
                  <Input
                    value={draft.location || ''}
                    onChange={(e) => update({ location: e.target.value })}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Ghi chú</label>
                <Textarea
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
                <Button variant="ghost" onClick={handleDelete} className="text-red-500">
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
              <Button variant="outline" onClick={() => (isCreating ? onClose() : setMode('read'))}>
                Hủy
              </Button>
              <Button variant="brand" onClick={handleSave}>
                <Save className="mr-1 h-4 w-4" /> {isCreating ? 'Tạo buổi học' : 'Lưu'}
              </Button>
            </>
          )}
        </div>
      </Card>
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