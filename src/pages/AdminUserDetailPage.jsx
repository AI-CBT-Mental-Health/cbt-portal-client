import { ArrowLeft, Edit3, Mail, Phone, Save, ShieldAlert } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { useToastStore } from '@/app/providers/toastStore'
import {
  Alert,
  Badge,
  Button,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialTabBar,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import { useAdminUser, useUpdateUser, useUserAuditLog } from '@/features/admin/data/useAdminUser'
import { cn } from '@/lib/utils'

/** Các role hợp lệ — đồng bộ với BE `ROLES`. */
/** @type {ReadonlyArray<{value: string, label: string}>} */
const ROLE_OPTIONS = [
  { value: 'client', label: 'client' },
  { value: 'therapist', label: 'therapist' },
  { value: 'supervisor', label: 'supervisor' },
  { value: 'admin', label: 'admin' },
]

/** Các trạng thái hợp lệ — đồng bộ với BE `USER_STATUSES`. */
/** @type {ReadonlyArray<{value: string, label: string}>} */
const STATUS_OPTIONS = [
  { value: 'active', label: 'active' },
  { value: 'inactive', label: 'inactive' },
  { value: 'locked', label: 'locked' },
]

const TABS = [
  { id: 'profile', label: 'Hồ sơ' },
  { id: 'activity', label: 'Hành vi' },
]

/**
 * @file AdminUserDetailPage — chi tiết người dùng cho admin (Phase 5).
 *
 *  3 layout:
 *   - EditorialHero với avatar + name + email + role + status + PHQ-9 (client).
 *   - 2 tab: "Hồ sơ" (form edit) và "Hành vi" (audit timeline).
 *   - EditorialRowList cho form field & audit entries (org chart via EditorRowList).
 *
 *  4 luồng:
 *   - Click vào row ở /admin/users → navigate tới /admin/users/:id (sửa AdminUsersPage).
 *   - GET detail qua `useAdminUser(id)`.
 *   - PATCH qua `useUpdateUser` — track old → new để hiển thị toast.
 *   - Audit list qua `useUserAuditLog(id)` — log thời gian, action, entity, metadata diff.
 *
 *  5 lưu ý phân quyền:
 *   - Admin xem/sửa tất cả user (trừ chính mình không đổi role).
 *   - Supervisor xem/sửa counselor trong caseload + client của counselor đó.
 *   - Các field không có trong detail (vd admin cố đổi role của chính mình)
 *     sẽ bị BE trả 403 — FE toast và invalidateQueries để reset form.
 */
export function AdminUserDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const push = useToastStore((s) => s.push)

  const { data, isLoading, isError } = useAdminUser(id)
  const {
    data: auditData,
    isLoading: isAuditLoading,
    isError: isAuditError,
  } = useUserAuditLog(id, { limit: 100 })
  const user = data?.user
  const profile = data?.profile
  const auditCount = data?.auditCount ?? 0

  const updateMutation = useUpdateUser()

  const [tab, setTab] = useState('profile')

  // Form state — `user` từ query làm source of truth ban đầu. Khi user sửa
  // và gọi PATCH thành công, query invalidate → user mới tải về → form tự
  // khớp (vì derivation không lưu local). Cách này tránh được cascade
  // render từ setState-in-effect mà vẫn giữ UX prefill liền mạch.
  const [draft, setDraft] = useState(null)
  const form = useMemo(() => {
    if (draft) return draft
    if (!user) return { fullName: '', email: '', phone: '', role: 'client', status: 'active' }
    return {
      fullName: user.fullName ?? '',
      email: user.email ?? '',
      phone: user.phone ?? '',
      role: user.role ?? 'client',
      status: user.status ?? 'active',
    }
  }, [draft, user])

  const setForm = setDraft

  const handleSave = async () => {
    if (!user) return
    try {
      const result = await updateMutation.mutateAsync({
        id: user.id,
        patch: {
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || null,
          role: form.role,
          status: form.status,
        },
      })
      // Reset draft để form derive lại từ server data mới.
      setDraft(null)
      if (result?.changed) {
        push('success', 'Đã lưu thay đổi.')
      } else {
        push('info', 'Không có thay đổi nào để lưu.')
      }
    } catch (err) {
      push('error', err?.response?.data?.message || err?.message || 'Lưu thất bại.')
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-10">
        <EditorialEmpty message="Đang tải thông tin người dùng..." />
      </div>
    )
  }

  if (isError || !user) {
    return (
      <div className="mx-auto max-w-4xl space-y-10">
        <EditorialEmpty
          eyebrow="Lỗi"
          message="Không tìm thấy người dùng hoặc bạn không có quyền truy cập."
          cta={
            <button
              type="button"
              onClick={() => navigate('/admin/users')}
              className="inline-flex items-center gap-2 border-b border-slate-900 pb-0.5 text-[13px] font-medium text-slate-900 hover:text-brand-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Quay lại danh sách
            </button>
          }
        />
      </div>
    )
  }

  // Chuẩn bị các badge fields để render trong hero
  const initials = user.fullName?.charAt(0)?.toUpperCase() || '?'
  const phq9Score = profile?.phq9Score ?? null

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      {/* Back link */}
      <button
        type="button"
        onClick={() => navigate('/admin/users')}
        className="group inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="h-3.5 w-3.5 transition group-hover:-translate-x-0.5" />
        Danh sách người dùng
      </button>

      {/* Hero */}
      <EditorialHero
        eyebrow="Một."
        title={user.fullName}
        em={`#${user.id}`}
        description={`${user.email} · ${user.role} · ${user.status}`}
      />

      {/* Avatar + badges strip — tách riêng vì EditorialHero không có slot children */}
      <div className="flex flex-wrap items-center gap-3">
        <div
          className={cn(
            'flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-[20px] font-medium text-white',
            phq9Score != null && phq9Score >= 15 ? 'bg-rose-500' : 'bg-slate-900',
          )}
        >
          {initials}
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="brand" className="text-[11px]">
            {user.role}
          </Badge>
          <Badge
            variant={
              user.status === 'active' ? 'success' : user.status === 'locked' ? 'high' : 'warning'
            }
            className="text-[11px]"
          >
            {user.status}
          </Badge>
          {phq9Score != null && (
            <Badge variant={phq9Score >= 15 ? 'high' : 'info'} className="text-[11px]">
              PHQ-9: {phq9Score}
            </Badge>
          )}
          <Badge variant="neutral" className="text-[11px]">
            Audit: {auditCount}
          </Badge>
        </div>
      </div>

      {/* Quick stats */}
      <EditorialSection eyebrow="Hai." title="Tổng quan" animationDelay={120}>
        <EditorialRowList stagger={140} increment={50}>
          <EditorialRow>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-3">
              <Stat
                icon={<Mail className="h-3.5 w-3.5 text-slate-400" />}
                label="Email"
                value={user.email || '—'}
              />
              <Stat
                icon={<Phone className="h-3.5 w-3.5 text-slate-400" />}
                label="Số điện thoại"
                value={user.phone || '—'}
              />
              <Stat
                label="Tham gia"
                value={user.joinedAt ? new Date(user.joinedAt).toLocaleDateString('vi-VN') : '—'}
              />
              <Stat
                label="Đăng nhập cuối"
                value={user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString('vi-VN') : '—'}
              />
              <Stat label="Lần đăng nhập sai" value={String(user.failedLoginAttempts ?? 0)} />
              {user.role === 'client' && phq9Score != null && (
                <Stat
                  label="PHQ-9 mới nhất"
                  value={`${phq9Score}${profile?.severity ? ` · ${profile.severity}` : ''}`}
                  tone={phq9Score >= 15 ? 'rose' : phq9Score >= 10 ? 'amber' : 'slate'}
                />
              )}
            </div>
          </EditorialRow>
        </EditorialRowList>
      </EditorialSection>

      {/* Tabs */}
      <EditorialSection eyebrow="Ba." title="Hồ sơ & hành vi" animationDelay={220}>
        <EditorialTabBar
          tabs={TABS}
          active={tab}
          onChange={setTab}
          counter={{ count: auditCount, suffix: 'audit' }}
        />

        <div className={tab === 'profile' ? '' : 'hidden'}>
          <ProfileTab
            form={form}
            setForm={setForm}
            onSave={handleSave}
            saving={updateMutation.isPending}
          />
        </div>
        <div className={tab === 'activity' ? '' : 'hidden'}>
          <ActivityTab
            logs={auditData?.auditLogs || []}
            isLoading={isAuditLoading}
            isError={isAuditError}
          />
        </div>
      </EditorialSection>

      {user.role === 'client' && phq9Score != null && phq9Score >= 15 && (
        <Alert variant="warning">
          <div className="flex items-start gap-2">
            <ShieldAlert className="mt-0.5 h-4 w-4 text-rose-600" />
            <div>
              <p className="mb-1 font-semibold">Hard-block — cần theo dõi</p>
              <p className="text-[13px]">
                PHQ-9 ≥ 15. Kiểm tra ghi nhận cảnh báo gần nhất trong `/admin/alerts` và các phiên
                trị liệu 7 ngày qua.
              </p>
            </div>
          </div>
        </Alert>
      )}
    </div>
  )
}

/* ─────────── Sub-components ─────────── */

function Stat({ icon, label, value, tone = 'slate' }) {
  const valueColor =
    tone === 'rose' ? 'text-rose-600' : tone === 'amber' ? 'text-amber-700' : 'text-slate-900'
  return (
    <div className="flex flex-col gap-1 border-b border-slate-100 py-2 last:border-b-0 sm:border-b-0 sm:py-0">
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
        {icon}
        {label}
      </div>
      <div className={cn('text-[14px] font-medium', valueColor)}>{value}</div>
    </div>
  )
}

/* ─── ProfileTab ─── */

function ProfileTab({ form, setForm, onSave, saving }) {
  return (
    <div className="space-y-6 pt-6">
      <EditorialRowList stagger={240} increment={50}>
        <EditorialRow>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Họ và tên">
              <Input
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="h-9 text-[13px]"
                placeholder="Nguyễn Văn A"
              />
            </Field>
            <Field label="Email">
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="h-9 text-[13px]"
                placeholder="user@cbt.vn"
              />
            </Field>
            <Field label="Số điện thoại">
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="h-9 text-[13px]"
                placeholder="0901234567"
              />
            </Field>
            <Field label="Role">
              <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                <SelectTrigger className="h-9 text-[13px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLE_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Trạng thái">
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger className="h-9 text-[13px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
        </EditorialRow>

        <EditorialRow>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[12px] text-slate-500">
              <Edit3 className="h-3.5 w-3.5" />
              Thay đổi sẽ được ghi vào{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px]">audit_logs</code> với
              actorId = admin.
            </div>
            <Button
              type="button"
              onClick={onSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </Button>
          </div>
        </EditorialRow>
      </EditorialRowList>
    </div>
  )
}

function Field({ label, children }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">
        {label}
      </Label>
      {children}
    </div>
  )
}

/* ─── ActivityTab ─── */

function ActivityTab({ logs, isLoading, isError }) {
  if (isLoading) {
    return (
      <div className="pt-6">
        <EditorialEmpty message="Đang tải lịch sử hoạt động..." />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="pt-6">
        <EditorialEmpty eyebrow="Lỗi" message="Không tải được lịch sử hoạt động." />
      </div>
    )
  }

  if (logs.length === 0) {
    return (
      <div className="pt-6">
        <EditorialEmpty
          eyebrow="Trống."
          message="Người dùng này chưa có hoạt động nào được ghi nhận."
        />
      </div>
    )
  }

  return (
    <div className="pt-6">
      <EditorialRowList stagger={260} increment={40} scroll="Danh sách hồ sơ & hành vi">
        {logs.map((log) => (
          <EditorialRow key={log.id} size="sm">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-[14px] font-medium text-slate-900">{log.action}</span>
                  <span className="text-[11px] uppercase tracking-[0.14em] text-slate-400">
                    {log.entity}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">{log.entityId}</span>
                </div>
                {log.metadata && Object.keys(log.metadata).length > 0 && (
                  <pre className="mt-1 max-w-full overflow-x-auto whitespace-pre-wrap rounded bg-slate-50 px-2 py-1.5 text-[11px] text-slate-600">
                    {JSON.stringify(log.metadata, null, 2)}
                  </pre>
                )}
              </div>
              <time className="shrink-0 text-[11px] tabular-nums text-slate-400">
                {new Date(log.createdAt).toLocaleString('vi-VN')}
              </time>
            </div>
          </EditorialRow>
        ))}
      </EditorialRowList>
    </div>
  )
}
