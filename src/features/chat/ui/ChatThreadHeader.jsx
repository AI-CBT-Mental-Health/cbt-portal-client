/**
 * @file ChatThreadHeader — header của ChatThread: alias + role + actions.
 *
 * Phase 11 redesign (10/2026):
 *  - Glass header với gradient brand subtle
 *  - Avatar gradient lớn (40px) + online dot + role badge
 *  - Right-side action group: "Giao bài" + "Mở hồ sơ" + "Voice call" (visual)
 *  - Breadcrumb "Hộp thư / VS8J" để user biết họ đang ở đâu
 *  - Decorative blur blob để tạo depth
 *
 * @param {object} props
 * @param {object} props.thread
 * @param {string} props.currentUserRole
 * @param {function} [props.onAssigned]
 * @param {string} [props.clientFullName] - chỉ client thấy, hiển thị tên TVV thật
 */
import {
  BookOpen,
  ChevronRight,
  FileText,
  Inbox,
  Phone,
  ShieldCheck,
  Video,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { formatAlias } from '../domain/aliasFormat.js'

import { AssignDialog } from './AssignDialog.jsx'

import { cn } from '@/lib/utils'
function avatarGradient(alias) {
  const palettes = [
    'from-brand-500 to-secondary-500',
    'from-secondary-500 to-accent-500',
    'from-accent-500 to-brand-500',
    'from-brand-600 to-accent-400',
    'from-secondary-600 to-brand-400',
    'from-accent-600 to-secondary-400',
  ]
  if (!alias) return palettes[0]
  const sum = [...alias].reduce((s, ch) => s + ch.charCodeAt(0), 0)
  return palettes[sum % palettes.length]
}

export function ChatThreadHeader({
  thread,
  currentUserRole,
  onAssigned,
  clientFullName,
}) {
  const showAlias = currentUserRole === 'therapist' || currentUserRole === 'supervisor'
  const isCounselor = currentUserRole === 'therapist'
  const displayName = showAlias
    ? formatAlias(thread.clientAlias)
    : clientFullName || 'Tham vấn viên'
  const gradient = avatarGradient(thread.clientAlias || displayName)
  const initials = (showAlias
    ? thread.clientAlias
    : clientFullName || 'TVV'
  )
    .slice(0, 2)
    .toUpperCase()

  return (
    <div
      className="relative overflow-hidden border-b border-[var(--color-border)] bg-gradient-to-r from-white via-brand-50/40 to-secondary-50/40 px-4 py-3 sm:px-6"
      data-testid="chat-thread-header"
    >
      {/* Decorative blur */}
      <div className="pointer-events-none absolute -right-16 -top-12 h-40 w-40 rounded-full bg-brand-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -left-12 -bottom-8 h-32 w-32 rounded-full bg-secondary-200/40 blur-2xl" />

      <div className="relative flex items-center justify-between gap-3">
        {/* Left: breadcrumb + identity */}
        <div className="flex min-w-0 items-center gap-3">
          {showAlias && (
            <Link
              to="/therapist/chat"
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-white text-[var(--color-muted)] transition-all hover:border-brand-300 hover:text-brand-600 sm:flex"
              aria-label="Quay lại hộp thư"
              title="Quay lại hộp thư"
            >
              <Inbox className="h-4 w-4" />
            </Link>
          )}

          {/* Avatar */}
          <div className="relative shrink-0">
            <div
              className={cn(
                'flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br text-sm font-bold text-white shadow-md ring-2 ring-white',
                gradient,
              )}
            >
              {initials}
            </div>
            <span className="absolute -bottom-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-400 shadow" />
          </div>

          <div className="min-w-0 flex-1">
            {/* Breadcrumb */}
            <div className="hidden items-center gap-1 text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--color-muted)] sm:flex">
              <Link
                to="/therapist/chat"
                className="transition-colors hover:text-brand-600"
              >
                Hộp thư
              </Link>
              <ChevronRight className="h-3 w-3" />
              <span className="text-brand-600">{displayName}</span>
            </div>

            <h2 className="flex items-center gap-2 truncate text-base font-bold leading-tight text-[var(--color-text)]">
              <span className="truncate">{displayName}</span>
              {isCounselor && (
                <span className="hidden items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 sm:inline-flex">
                  <ShieldCheck className="h-3 w-3" />
                  E2E
                </span>
              )}
            </h2>

            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[var(--color-muted)]">
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_0_2px_rgba(16,185,129,0.18)]" />
                <span>Đang hoạt động</span>
              </span>
              <span className="opacity-50">·</span>
              <span className="flex items-center gap-1 truncate">
                <BookOpen className="h-3 w-3" />
                {showAlias ? 'Bệnh nhân ẩn danh' : 'Hỗ trợ trị liệu'}
              </span>
            </div>
          </div>
        </div>

        {/* Right: action group */}
        <div className="flex shrink-0 items-center gap-1.5">
          {isCounselor && (
            <>
              <HeaderIconButton
                icon={Phone}
                label="Gọi thoại"
                disabled
                tone="subtle"
              />
              <HeaderIconButton
                icon={Video}
                label="Gọi video"
                disabled
                tone="subtle"
              />
              <HeaderIconButton
                icon={FileText}
                label="Hồ sơ bệnh nhân"
                to={`/therapist/clients/${thread.clientId}`}
                tone="subtle"
              />
              <div className="mx-1 hidden h-7 w-px bg-[var(--color-border)] sm:block" />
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
    </div>
  )
}

function HeaderIconButton({ icon: Icon, label, disabled, to, tone = 'subtle' }) {
  const className = cn(
    'flex h-9 w-9 items-center justify-center rounded-xl border transition-all',
    tone === 'subtle' &&
      'border-[var(--color-border)] bg-white text-[var(--color-muted)] hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600 hover:shadow-sm',
    disabled && 'cursor-not-allowed opacity-50',
  )
  if (to) {
    return (
      <Link
        to={to}
        className={className}
        title={label}
        aria-label={label}
      >
        <Icon className="h-4 w-4" />
      </Link>
    )
  }
  return (
    <button
      type="button"
      className={className}
      title={label}
      aria-label={label}
      disabled={disabled}
    >
      <Icon className="h-4 w-4" />
    </button>
  )
}
