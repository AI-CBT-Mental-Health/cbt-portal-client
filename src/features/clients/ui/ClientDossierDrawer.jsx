/**
 * @file ClientDossierDrawer — panel chi tiết bệnh nhân, trượt từ phải.
 *
 * BUG đã sửa: trước đây mỗi Card trong `/therapist/clients` là `<Card interactive>`
 * không có `onClick`, nên bấm vào không có phản hạn hồi nào; route
 * `/therapist/clients/:id` lại trỏ về chính trang danh sách nên cũng rỗng.
 * Nay bấm 1 khách hàng → mở Drawer này, giữ nguyên danh sách phía sau.
 *
 * Dữ liệu ghép ở `features/clients/domain/clientDossier.js` (pure, có test);
 * component này chỉ render.
 */

import {
  Activity,
  AlertTriangle,
  BookOpen,
  Calendar,
  CalendarPlus,
  FileQuestion,
  FileText,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { useToastStore } from '@/app/providers/toastStore'
import { Badge, Card, CardContent, Drawer } from '@/components/ui'
import { formatDate, formatDateTime, severityColor, severityLabel } from '@/core/format'
import { getCurrentUser } from '@/data/mockAuth'
import { buildClientDossier } from '@/features/clients/domain/clientDossier'
import { useCreateSession } from '@/features/schedule/data/useSchedule'
import { SessionDetailModal } from '@/features/schedule/ui/SessionDetailModal'

/**
 * @param {object} props
 * @param {object|null} props.client
 * @param {boolean} props.open
 * @param {function} props.onClose
 * @param {object[]} [props.sessions]
 * @param {object[]} [props.assignments]
 * @param {object[]} [props.curricula]
 */
export function ClientDossierDrawer({ client, open, onClose, sessions, assignments, curricula }) {
  const d = buildClientDossier({ client, sessions, assignments, curricula })
  const [createOpen, setCreateOpen] = useState(false)
  const { mutateAsync: createSession } = useCreateSession()
  const push = useToastStore((s) => s.push)
  if (!client || !d) return null

  // Pre-fill buổi học mới với client hiện tại: mặc định thứ Hai tuần sau 09:00
  // (tránh tạo buổi trong quá khứ / trùng giờ hiện tại). Counselor chỉ cần
  // sửa title + chọn curriculum nếu muốn.
  //
  // BUG P0 đã sửa: PHẢI gắn `counselorId = currentUser.id` ngay từ draft.
  // Nếu thiếu, `detectConflictsForSession` filter `s.counselorId ===
  // newSession.counselorId` so sánh `existing.counselorId === undefined`
  // (existing luôn có counselorId, draft thì null/undefined) → false → bị
  // loại hết → conflicts luôn `[]` → modal không hiện banner đỏ, nút
  // "Tạo buổi học" không bị disable, bấm vẫn lưu bình thường dù trùng.
  //
  // Đây là lý do vừa sửa modal xong mà vẫn tạo trùng được: modal logic
  // đúng, nhưng input vào modal sai.
  const buildDraft = () => {
    const currentUser = getCurrentUser()
    const start = new Date()
    start.setDate(start.getDate() + ((1 + 7 - start.getDay()) % 7 || 7))
    start.setHours(9, 0, 0, 0)
    return {
      id: null,
      title: `Buổi học với ${client.fullName}`,
      description: '',
      scheduledAt: start.toISOString(),
      duration: 50,
      // Hệ thống hiện chỉ hỗ trợ 1 hình thức duy nhất: Chat ẩn danh
      // (xem `sessionTypes.js`). Field "Loại" bị ẩn khỏi UI nhưng vẫn gửi
      // trong payload để tương thích schema BE.
      type: 'chat',
      status: 'scheduled',
      clientId: client.id,
      clientName: client.fullName,
      counselorId: currentUser?.id ?? null,
      notes: '',
    }
  }

  const handleCreateSave = (patch) =>
    createSession({ ...patch, id: undefined }, {
      onSuccess: () => {
        push('success', `Đã tạo buổi học cho ${client.fullName}.`)
        setCreateOpen(false)
      },
      onError: (err) => push('danger', err?.message || 'Không tạo được buổi học.'),
    })

  const riskTone = {
    danger: 'border-red-300 bg-red-50 text-red-900',
    warning: 'border-amber-300 bg-amber-50 text-amber-900',
    info: 'border-brand-200 bg-brand-50 text-brand-900',
    ok: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  }[d.risk.level]

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width="max-w-2xl"
      title={client.fullName}
      description={`Mã ẩn danh: ${client.anonCode || '—'} · ${client.occupation || 'Chưa cập nhật'}`}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
            data-testid="create-session-button"
          >
            <CalendarPlus className="h-4 w-4" /> Tạo buổi học
          </button>
          <Link
            to="/therapist/assignments"
            onClick={onClose}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--color-border)] bg-white px-4 text-sm font-medium transition hover:bg-[var(--color-surface-2)]"
          >
            <FileQuestion className="h-4 w-4" /> Giao bài tập
          </Link>
          <Link
            to="/therapist/schedule"
            onClick={onClose}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--color-border)] bg-white px-4 text-sm font-medium transition hover:bg-[var(--color-surface-2)]"
          >
            <Calendar className="h-4 w-4" /> Xem lịch
          </Link>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Cảnh báo rủi ro — đặt trên cùng vì đây là thứ tham vấn viên cần
            thấy đầu tiên khi mở hồ sơ. */}
        {d.risk.items.length > 0 ? (
          <div className={`rounded-lg border-2 p-3 ${riskTone}`}>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide">
              <AlertTriangle className="h-4 w-4" />
              Cần lưu ý
            </div>
            <ul className="mt-2 space-y-1 text-sm">
              {d.risk.items.map((i) => (
                <li key={i.id} className="flex gap-2">
                  <span aria-hidden="true">•</span>
                  <span>{i.text}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-lg border-2 border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">
            <ShieldCheck className="h-4 w-4" /> Không có cảnh báo nào với hồ sơ này.
          </div>
        )}

        {/* Hồ sơ cơ bản */}
        <Card>
          <CardContent className="grid gap-3 p-4 sm:grid-cols-2">
            <Info icon={<User className="h-4 w-4" />} label="Tuổi / Giới tính">
              {client.age ?? '—'} · {client.gender || '—'}
            </Info>
            <Info icon={<Mail className="h-4 w-4" />} label="Email">
              <a href={`mailto:${client.email}`} className="text-brand-700 underline">
                {client.email || '—'}
              </a>
            </Info>
            <Info icon={<Phone className="h-4 w-4" />} label="Số buổi đã hoàn thành">
              {client.totalSessions ?? 0} buổi
            </Info>
            <Info icon={<Activity className="h-4 w-4" />} label="PHQ-9 gần nhất">
              <span className="font-bold" style={{ color: severityColor(d.severity) }}>
                {client.phq9Score ?? '—'}/27 · {severityLabel(d.severity)}
              </span>
            </Info>
          </CardContent>
        </Card>

        {/* Thống kê bài tập */}
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Buổi học" value={d.sessions.length} />
          <Stat label="Bài đã nộp" value={`${d.completedCount}/${d.assignments.length}`} />
          <Stat label="Điểm trung bình" value={d.avgScore != null ? `${d.avgScore}%` : '—'} />
        </div>

        {/* Buổi học gần đây */}
        <Section title="Buổi học gần đây" icon={<Calendar className="h-4 w-4" />}>
          {d.sessions.length === 0 ? (
            <Empty>Chưa có buổi học nào trên lịch.</Empty>
          ) : (
            <ul className="space-y-1.5">
              {d.sessions.slice(0, 6).map((s) => (
                <li
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-[var(--color-surface-2)] px-3 py-2 text-sm"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{s.title || '(chưa đặt tên)'}</span>
                    <span className="block text-xs text-[var(--color-muted)]">
                      {formatDateTime(s.scheduledAt)} · {s.duration} phút
                      {s.courseId ? ` · ${s.courseId}` : ''}
                    </span>
                  </span>
                  <Badge
                    variant={
                      s.status === 'completed' ? 'success'
                        : s.status === 'cancelled' ? 'danger'
                          : 'info'
                    }
                    className="text-[10px]"
                  >
                    {s.status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Section>

        {/* Bài tập đã giao */}
        <Section title="Bài tập & quiz" icon={<FileQuestion className="h-4 w-4" />}>
          {d.assignments.length === 0 ? (
            <Empty>Chưa giao bài nào. Bấm “Giao bài tập” ở cuối panel để bắt đầu.</Empty>
          ) : (
            <ul className="space-y-1.5">
              {d.assignments.map((a) => {
                const overdue =
                  a.status !== 'completed' && a.dueDate && new Date(a.dueDate) < new Date()
                return (
                  <li
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-[var(--color-surface-2)] px-3 py-2 text-sm"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">
                        {a.quizTitle || a.title || 'Bài tập'}
                      </span>
                      <span className="block text-xs text-[var(--color-muted)]">
                        Giao {formatDate(a.assignedAt)}
                        {a.dueDate ? ` · hạn ${formatDate(a.dueDate)}` : ''}
                        {a.score != null ? ` · ${a.score}%` : ''}
                      </span>
                    </span>
                    <Badge
                      variant={overdue ? 'danger' : a.status === 'completed' ? 'success' : 'info'}
                      className="text-[10px]"
                    >
                      {overdue ? 'Quá hạn' : a.status === 'completed' ? 'Đã nộp' : 'Chờ nộp'}
                    </Badge>
                  </li>
                )
              })}
            </ul>
          )}
        </Section>

        {/* Chương trình giảng dạy đang theo */}
        {d.courses.length > 0 && (
          <Section title="Chương trình giảng dạy đang theo" icon={<BookOpen className="h-4 w-4" />}>
            <div className="flex flex-wrap gap-1.5">
              {d.courses.map((c) => (
                // Phase E — route per-id `/therapist/courses/:id` đã bỏ (trang chỉ
                // có 2 tab kho chung / kho của tôi). Trỏ về tab kho của tôi.
                <Link
                  key={c.id}
                  to="/therapist/courses?tab=personal"
                  onClick={onClose}
                >
                  <Badge variant="brand" className="hover:opacity-80">
                    {c.shortTitle || c.title}
                  </Badge>
                </Link>
              ))}
            </div>
          </Section>
        )}

        {client.status && client.status !== 'active' && (
          <div className="flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3 text-sm">
            <FileText className="h-4 w-4 text-[var(--color-muted)]" />
            Tài khoản đang ở trạng thái <strong className="mx-1">{client.status}</strong> — không nhận
            bài mới cho tới khi kích hoạt lại.
          </div>
        )}
      </div>
      <CreateSessionDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSave={handleCreateSave}
        draft={buildDraft()}
        allSessions={sessions || []}
      />
    </Drawer>
  )
}

/** Modal tạo buổi học pre-filled cho client trong drawer.
 *
 * Nhận `allSessions` từ drawer (đã được lọc theo counselor đang đăng nhập qua
 * `useScheduleSessions` ở `TherapistClientsPage`) để detector so được với
 * lịch THẬT — trước đây để `[]` nên conflict detector luôn trả `[]` và user
 * tạo buổi trùng mà không hề hay biết.
 */
function CreateSessionDialog({ open, onClose, onSave, draft, allSessions = [] }) {
  if (!open) return null
  return (
    <SessionDetailModal
      open={open}
      onClose={onClose}
      session={draft}
      allSessions={allSessions}
      onSave={onSave}
      onDelete={null}
      isCreating
    />
  )
}

function Info({ icon, label, children }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 text-xs text-[var(--color-muted)]">
        <span className="text-brand-500">{icon}</span>
        {label}
      </div>
      <div className="mt-0.5 text-sm">{children}</div>
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="rounded-lg border border-[var(--color-border)] bg-white p-3 text-center">
      <div className="text-2xl font-bold text-brand-700">{value}</div>
      <div className="text-[11px] uppercase tracking-[0.14em] text-[var(--color-muted)]">
        {label}
      </div>
    </div>
  )
}

function Section({ title, icon, children }) {
  return (
    <section>
      <h4
        className="mb-2 flex items-center gap-1.5 text-sm font-medium text-[var(--color-text)]"
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        <span className="text-brand-500">{icon}</span>
        {title}
      </h4>
      {children}
    </section>
  )
}

function Empty({ children }) {
  return (
    <p className="rounded-md border border-dashed border-[var(--color-border)] px-3 py-4 text-center text-xs text-[var(--color-muted)]">
      {children}
    </p>
  )
}
