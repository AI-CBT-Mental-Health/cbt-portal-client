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
 * @param {string} [props.currentUserId] — để xác định người nhận cuộc gọi
 * @param {function} [props.onAssigned]
 * @param {string} [props.clientFullName]
 */
import { Eye, FileText, Inbox, Phone } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

import { useVoiceCall } from '../data/voiceCallContext.js'
import { isCallBusy } from '../domain/callState.js'
import { formatPresenceLabel } from '../domain/presence.js'
import {
  callPeerOf,
  clientDisplayName,
  isObserverThread,
  peerDisplayName,
} from '../domain/threadParticipants.js'

import { AssignDialog } from './AssignDialog.jsx'

import { Button } from '@/components/ui'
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
  currentUserId,
  onAssigned,
  clientFullName,
  peerPresence,
}) {
  const isStaff = currentUserRole !== 'client'
  const isObserver = isObserverThread(thread)
  // Observer không phải bác sĩ của thread → không giao bài / mở hồ sơ từ đây.
  const isCounselor = currentUserRole === 'therapist' && !isObserver
  /** Thread giám sát — client ↔ supervisor, không có bác sĩ. */
  const isSupervision = thread?.kind === 'supervision'
  const navigate = useNavigate()
  const setOpenClient = useDossierStore((s) => s.setOpenClient)
  const displayName = isStaff
    ? clientDisplayName(thread)
    : clientFullName || peerDisplayName(thread, currentUserId)
  const initials = avatarInitials(isStaff ? thread.clientName || thread.clientAlias : displayName)
  const clearActiveThread = useActiveThreadStore((s) => s.clear)

  const voice = useVoiceCall()
  const callPeerId = callPeerOf(thread, currentUserId)
  const canCall = voice.available && callPeerId != null
  const callBusy = isCallBusy(voice.state)
  const handleCall = () => {
    voice.startCall({ threadId: thread.id, peerId: callPeerId, peerName: displayName })
  }

  // Presence thật của người bên kia (null = chưa có dữ liệu).
  const presenceLabel = formatPresenceLabel(peerPresence)
  const presenceOnline = !!peerPresence?.online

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
      className="relative border-b border-slate-900/[0.06] bg-white/85 backdrop-blur-xl backdrop-saturate-150"
      data-testid="chat-thread-header"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* LEFT: avatar + identity stack */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {/* Back chevron (staff only) */}
          {isStaff && (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => clearActiveThread()}
              className="hidden h-8 w-8 rounded-full text-slate-500 hover:bg-slate-900/[0.05] hover:text-brand-700 sm:inline-flex"
              aria-label="Quay lại hộp thư"
              title="Quay lại hộp thư"
              data-testid="chat-header-back"
            >
              <Inbox aria-hidden="true" />
            </Button>
          )}

          {/* Avatar — gradient brand, giống ChatInboxList nhưng lớn hơn */}
          <div className="relative shrink-0">
            <div
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-full text-[13px] font-semibold text-white',
                'bg-brand-600',
              )}
            >
              {initials}
            </div>
            {presenceOnline && (
              <span
                className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500"
                title="Đang hoạt động"
                data-testid="chat-header-online-dot"
              />
            )}
          </div>

          {/* Identity stack — Editorial pattern, single-row compact */}
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[17px] font-semibold leading-[1.15] tracking-[-0.01em] text-slate-900">
              {displayName}
            </h2>

            {/* Meta — inline dot-list, single line */}
            <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1" data-testid="chat-header-presence">
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    presenceOnline ? 'bg-emerald-500' : 'bg-slate-300',
                  )}
                  aria-hidden="true"
                />
                <span>{presenceLabel}</span>
              </span>
              <span className="text-slate-300">·</span>
              <span className="truncate">{isStaff ? 'Bệnh nhân' : 'Hỗ trợ trị liệu'}</span>
              {isObserver && (
                <>
                  <span className="text-slate-300">·</span>
                  <span
                    className="inline-flex items-center gap-1 font-medium text-slate-700"
                    data-testid="chat-header-observer-badge"
                  >
                    <Eye className="h-3 w-3" aria-hidden="true" />
                    Quan sát hội thoại với {thread.counselorName || 'tham vấn viên'}
                  </span>
                </>
              )}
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
                    className="font-medium text-amber-700"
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
        <div className="flex shrink-0 items-center gap-1">
          {canCall && (
            <IconAction
              icon={Phone}
              label="Gọi thoại"
              title={callBusy ? 'Đang trong một cuộc gọi khác' : 'Gọi thoại'}
              onClick={handleCall}
              disabled={callBusy}
              testId="chat-voice-call-button"
            />
          )}
          {isCounselor && (
            <>
              <IconAction
                icon={FileText}
                label="Mở hồ sơ bệnh nhân"
                onClick={handleOpenDossier}
                testId="open-dossier-button"
              />
              <span className="mx-1 hidden h-5 w-px bg-slate-200 sm:block" />
              <AssignDialog
                threadId={thread.id}
                clientId={thread.clientId}
                counselorId={thread.counselorId}
                onAssigned={onAssigned}
              />
            </>
          )}
        </div>
      </div>
    </header>
  )
}

function IconAction({ icon: Icon, label, title, to, onClick, disabled, testId }) {
  const className =
    'h-8 w-8 rounded-full text-slate-500 hover:bg-slate-900/[0.05] hover:text-brand-700'
  const content = <Icon aria-hidden="true" />
  if (to && !disabled) {
    return (
      <Button asChild variant="ghost" size="icon-sm" className={className} title={label}>
        <Link to={to} aria-label={label}>
          {content}
        </Link>
      </Button>
    )
  }
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className={className}
      title={title ?? label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      data-testid={testId}
    >
      {content}
    </Button>
  )
}
