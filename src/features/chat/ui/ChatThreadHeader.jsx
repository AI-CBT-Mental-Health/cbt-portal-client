/**
 * @file ChatThreadHeader — header của ChatThread: alias + role + actions.
 *
 * Phase 16 redesign (10/2026) — Editorial + teal-sage (match design system
 * used by CounselorChatInboxPage / TherapistDashboardPage):
 *  - Layout: EditorialHero pattern — eyebrow + serif title (28px) + meta
 *  - Identity stack: serif alias lớn 28px, eyebrow `Bệnh nhân / Ẩn danh`,
 *    meta dạng inline dot-list (Đang hoạt động · Ẩn danh · E2E)
 *  - Avatar: rounded-full teal `bg-eduwell` (gradient brand signature) với
 *    white initials, online dot emerald — khớp với avatar ở ChatInboxList
 *  - Actions: dùng `Button variant="brand"` (gradient glow) cho "Giao bài"
 *    + outline icon button cho hồ sơ — không còn 4 icon-boxes
 *  - Background: white với hairline border-b slate-200 (giống section header
 *    của CounselorChatInboxPage), không gradient/blur
 *  - Border dưới có dải teal subtle 1px (signature brand) để phân biệt với
 *    section header thuần
 *
 * @param {object} props
 * @param {object} props.thread
 * @param {string} props.currentUserRole
 * @param {function} [props.onAssigned]
 * @param {string} [props.clientFullName]
 */
import { FileText, Inbox, Phone, Video } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

import { formatAlias } from '../domain/aliasFormat.js'

import { AssignDialog } from './AssignDialog.jsx'

import { cn } from '@/lib/utils'
import { useActiveThreadStore } from '@/stores/activeThreadStore'
import { useDossierStore } from '@/stores/dossierStore'

function avatarInitials(alias) {
  if (!alias) return '··'
  return alias.replace(/^#/, '').slice(0, 2).toUpperCase()
}

export function ChatThreadHeader({
  thread,
  currentUserRole,
  onAssigned,
  clientFullName,
}) {
  const showAlias = currentUserRole === 'therapist' || currentUserRole === 'supervisor'
  const isCounselor = currentUserRole === 'therapist'
  /** Thread giám sát — client ↔ supervisor, không có bác sĩ. */
  const isSupervision = thread?.kind === 'supervision'
  const navigate = useNavigate()
  const setOpenClient = useDossierStore((s) => s.setOpenClient)
  const displayName = showAlias
    ? formatAlias(thread.clientAlias)
    : clientFullName || (isSupervision ? 'Giám sát viên' : 'Tham vấn viên')
  const initials = avatarInitials(thread.clientAlias || displayName)
  const clearActiveThread = useActiveThreadStore((s) => s.clear)

  /**
   * Mở hồ sơ bệnh nhân: set clientId vào dossier store, navigate về
   * `/therapist/clients` — page đó đọc store và auto-mở Drawer tương ứng.
   * Lý do không dùng Link to="/therapist/clients/:id" vì route đó chưa từng
   * được implement (router chỉ có `/therapist/clients` list); phase trước
   * dùng Drawer trong TherapistClientsPage là pattern chính.
   */
  const handleOpenDossier = () => {
    if (!thread?.clientId) return
    setOpenClient(thread.clientId)
    navigate('/therapist/clients')
  }

  return (
    <header
      className="relative border-b border-slate-200 bg-white"
      data-testid="chat-thread-header"
    >
      {/* Brand signature stripe — 2px teal gradient hairline dưới border */}
      <div
        className="absolute bottom-0 left-0 right-0 h-[2px] bg-eduwell opacity-80"
        aria-hidden
      />

      <div className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* LEFT: avatar + identity stack */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {/* Back chevron (counselor only) */}
          {showAlias && (
            <button
              type="button"
              onClick={() => clearActiveThread()}
              className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-brand-700 sm:flex"
              aria-label="Quay lại hộp thư"
              title="Quay lại hộp thư"
              data-testid="chat-header-back"
            >
              <Inbox className="h-4 w-4" />
            </button>
          )}

          {/* Avatar — gradient brand, giống ChatInboxList nhưng lớn hơn */}
          <div className="relative shrink-0">
            <div
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-full text-[13px] font-semibold text-white shadow-glow-brand ring-2 ring-white',
                'bg-eduwell',
              )}
            >
              {initials}
            </div>
            <span
              className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500"
              title="Đang hoạt động"
            />
          </div>

          {/* Identity stack — Editorial pattern, single-row compact */}
          <div className="min-w-0 flex-1">
            <h2
              className="truncate text-[18px] font-medium leading-[1.1] tracking-[-0.01em] text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {displayName}
            </h2>

            {/* Meta — inline dot-list, single line */}
            <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>Đang hoạt động</span>
              </span>
              <span className="text-slate-300">·</span>
              <span className="truncate">
                {showAlias ? 'Bệnh nhân ẩn danh' : 'Hỗ trợ trị liệu'}
              </span>
              {isCounselor && (
                <>
                  <span className="text-slate-300">·</span>
                  <span className="font-medium text-emerald-700">E2E</span>
                </>
              )}
              {isSupervision && (
                <>
                  <span className="text-slate-300">·</span>
                  <span
                    className="font-medium uppercase tracking-[0.14em] text-amber-700"
                    data-testid="chat-header-supervision-badge"
                  >
                    Kênh giám sát
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: action group — compact icon buttons + brand CTA */}
        {isCounselor && (
          <div className="flex shrink-0 items-center gap-1">
            <IconAction
              icon={Phone}
              label="Gọi thoại (sắp ra mắt)"
              disabled
            />
            <IconAction
              icon={Video}
              label="Gọi video (sắp ra mắt)"
              disabled
            />
            <IconAction
              icon={FileText}
              label="Mở hồ sơ bệnh nhân"
              onClick={handleOpenDossier}
            />
            <span className="mx-1 hidden h-5 w-px bg-slate-200 sm:block" />
            <AssignDialog
              threadId={thread.id}
              clientId={thread.clientId}
              counselorId={thread.counselorId}
              onAssigned={onAssigned}
            />
          </div>
        )}
      </div>
    </header>
  )
}

function IconAction({ icon: Icon, label, to, onClick, disabled }) {
  const className = cn(
    'flex h-8 w-8 items-center justify-center rounded-full transition-all',
    disabled
      ? 'cursor-not-allowed text-slate-300'
      : 'text-slate-500 hover:bg-slate-100 hover:text-brand-700',
  )
  const content = <Icon className="h-4 w-4" />
  if (disabled) {
    return (
      <button type="button" className={className} title={label} aria-label={label} disabled>
        {content}
      </button>
    )
  }
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={className}
        title={label}
        aria-label={label}
        data-testid="open-dossier-button"
      >
        {content}
      </button>
    )
  }
  if (to) {
    return (
      <Link to={to} className={className} title={label} aria-label={label}>
        {content}
      </Link>
    )
  }
  return (
    <button type="button" className={className} title={label} aria-label={label}>
      {content}
    </button>
  )
}
