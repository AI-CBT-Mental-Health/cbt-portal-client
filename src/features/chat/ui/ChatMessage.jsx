/**
 * @file ChatMessage — 1 message bubble trong ChatThread.
 *
 * Phase 16 redesign (10/2026) — Editorial + teal-sage (match design system):
 *  - Own messages: gradient brand bubble (`bg-eduwell` + shadow-glow-brand),
 *    white serif text, time/check ink-white. Bubble bo tròn asymmetric
 *    `rounded-2xl rounded-br-md` (giống Messenger) — không viền.
 *  - Other messages: white bubble + hairline border + `border-l-2 border-brand-200`
 *    accent stripe cho personality. Text Inter, time slate-400.
 *  - Read receipt: CheckCheck emerald-300 (đã đọc) / CheckCheck white-70
 *    (đã gửi) — rõ ràng trên gradient teal.
 *  - Encrypted badge: chỉ chữ "E2E" với dot emerald, không pill gradient
 *  - SystemMessage: EditorialCallout tone=brand với icon box gradient brand,
 *    serif title, "MỚI" badge, footer "Bấm để mở →"
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format, isToday, isYesterday } from 'date-fns'
import { BookOpen, Check, CheckCheck, FileQuestion, GraduationCap, Sparkles } from 'lucide-react'
import { memo } from 'react'
import { Link } from 'react-router-dom'

import { parseChatMedia } from '../domain/chatMedia'
import { resolveSystemEventLink } from '../domain/systemEventLink.js'
import { parseVoiceMessage } from '../domain/voiceMessage'

import { VoiceMessage } from './VoiceMessage'

import { Button } from '@/components/ui'
import { apiFetch } from '@/core/http/httpClient'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/authStore'

/** Placeholder cho tin nhắn mã hoá chưa giải mã được vì vault đang khoá. */
export const ENCRYPTED_LOCKED_PLACEHOLDER = 'Tin nhắn mã hoá — mở khoá để xem'

/** Nhãn cho tin nhắn gửi PLAINTEXT tạm thời (bạn kia chưa có key). */
export const PLAINTEXT_TEMP_LABEL = 'Chưa mã hoá'

export const ChatMessage = memo(function ChatMessage({
  message,
  isOwn,
  decryptedBody,
  /**
   * Tên người gửi phía bên kia (biệt danh / alias / chức danh).
   *
   * KHÔNG được truyền `undefined` — trước đây default `'BN'` khiến tin nhắn
   * hiện sai tên ("BN · TVV") khi nhãn tên bị ẩn. Giờ `ChatThread` luôn truyền
   * tên thật; quyết định ẩn/hiện nhãn do `showSenderLabel`.
   */
  otherAlias = 'Bệnh nhân',
  /**
   * Có hiện nhãn tên người gửi không (chỉ tin đầu của nhóm liên tiếp).
   * Nhãn "· TVV" / "· Giám sát" PHỤ THUỘC prop này — trước đây render
   * độc lập với `showAlias` nên các dòng tin nhắn hiện tên lệch nhau.
   */
  showSenderLabel = true,
  viewerRole,
  peerReadAt,
  vaultLocked = false,
  /**
   * Tin gửi PLAINTEXT tạm thời (bạn kia chưa có key) → hiện nhãn
   * "Chưa mã hoá" để người dùng không tưởng đã được mã hoá.
   */
  plaintextTemp = false,
}) {
  if (message.kind === 'system') {
    return <SystemMessage message={message} viewerRole={viewerRole} />
  }
  const isEncrypted = !!(message.ciphertext && message.nonce)
  // Tin mã hoá mà không giải mã được vì vault đang khoá → hiện placeholder
  // gợi ý mở khoá, KHÔNG hiện chuỗi trông như lỗi.
  const isPlaceholder = isEncrypted && decryptedBody == null
  const bodyText = isEncrypted
    ? (decryptedBody ?? (vaultLocked ? ENCRYPTED_LOCKED_PLACEHOLDER : '[Không giải mã được]'))
    : message.body
  const voice = !isPlaceholder ? parseVoiceMessage(bodyText) : null
  const media = !isPlaceholder ? parseChatMedia(bodyText) : null
  const time = formatSmart(message.createdAt)
  // Tin của mình được coi là đã đọc khi: server đã set `readAt`, HOẶC peer
  // đã báo đọc (`peerReadAt`) và tin được gửi trước mốc đó.
  const read = isReadByPeer(message, peerReadAt)

  if (isOwn) {
    return (
      <div
        className="group flex animate-fade-in-up flex-col items-end gap-1 px-1"
        data-testid="chat-message"
        data-message-own="true"
      >
        <article
          className={cn(
            'relative min-w-0 max-w-[78%] [overflow-wrap:anywhere]',
            voice
              ? 'bg-transparent p-0 text-slate-900'
              : 'rounded-2xl rounded-br-md bg-eduwell px-4 py-2.5 text-white shadow-glow-brand',
          )}
        >
          {isEncrypted && (
            <div
              className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-white/80"
              title="Tin nhắn mã hoá đầu cuối"
            >
              <span className="h-1 w-1 rounded-full bg-white/80" />
              <span>E2E</span>
            </div>
          )}

          {plaintextTemp && (
            <div
              className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-amber-800"
              title="Tin nhắn này chưa được mã hoá vì phía bên kia chưa thiết lập khóa"
              data-testid="chat-plaintext-temp-badge"
            >
              <span className="h-1 w-1 rounded-full bg-amber-600" />
              <span>{PLAINTEXT_TEMP_LABEL}</span>
            </div>
          )}

          <div className="whitespace-pre-wrap text-[14.5px] leading-relaxed">
            {voice ? (
              <VoiceMessage voice={voice} threadId={message.threadId} />
            ) : media ? (
              <img
                src={media.url}
                alt={`${media.kind === 'gif' ? 'GIF' : 'Sticker'} ${media.label}`}
                width="160"
                height="160"
                loading="lazy"
                referrerPolicy="no-referrer"
                className="max-w-full object-contain"
              />
            ) : (
              <span className={cn(isPlaceholder && 'italic opacity-90')}>{bodyText}</span>
            )}
          </div>

          <div
            className={cn(
              'mt-1 flex items-center justify-end gap-1.5 text-[11px]',
              voice ? 'text-slate-500' : 'text-white/85',
            )}
          >
            <span className="tabular-nums">{time}</span>
            <span
              aria-label={read ? 'Đã đọc' : 'Đã gửi'}
              title={read ? 'Đã đọc' : 'Đã gửi'}
              className={cn(
                'inline-flex transition-colors',
                read ? 'text-emerald-200' : 'text-white/70',
              )}
            >
              {read ? <CheckCheck className="h-3 w-3" /> : <Check className="h-3 w-3" />}
            </span>
          </div>
        </article>
      </div>
    )
  }

  // OTHER (left side)
  const otherInitials = (otherAlias || 'Bệnh nhân').slice(0, 2).toUpperCase()
  return (
    <div
      className="group flex animate-fade-in-up items-start gap-2.5 px-1"
      data-testid="chat-message"
      data-message-own="false"
    >
      <div className="flex w-8 shrink-0 justify-center pt-1">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-eduwell text-[11px] font-semibold text-white shadow-glow-brand ring-2 ring-white">
          {otherInitials}
        </div>
      </div>

      <div className="min-w-0 flex-1">
        {/* Nhãn người gửi — chỉ hiện ở tin ĐẦU của nhóm tin liên tiếp cùng
            người gửi (`showSenderLabel`) và khi vai trò cần phân biệt.
            Server gửi `client` | `counselor` | `supervisor` (khớp
            `CK_cm_sender_role`). Bản cũ so với `'therapist'` — giá trị không
            tồn tại nên nhãn không bao giờ hiện. */}
        {showSenderLabel && message.senderRole === 'counselor' && (
          <div className="mb-0.5 text-[11px] font-medium text-slate-500">
            {otherAlias} <span className="text-[11px] text-slate-400">· TVV</span>
          </div>
        )}
        {showSenderLabel && message.senderRole === 'supervisor' && (
          <div className="mb-0.5 text-[11px] font-medium text-slate-500">
            {otherAlias} <span className="text-[11px] text-brand-700">· Giám sát</span>
          </div>
        )}

        <article
          className={cn(
            'relative min-w-0 max-w-[78%] [overflow-wrap:anywhere]',
            voice
              ? 'bg-transparent p-0'
              : 'rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-2.5 shadow-sm',
          )}
        >
          {/* Brand accent stripe on the left */}
          <span
            className={cn(
              'absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-eduwell',
              voice && 'hidden',
            )}
            aria-hidden
          />

          {isEncrypted && (
            <div
              className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-emerald-700"
              title="Tin nhắn mã hoá đầu cuối"
            >
              <span className="h-1 w-1 rounded-full bg-emerald-500" />
              <span>E2E</span>
            </div>
          )}

          {plaintextTemp && (
            <div
              className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-amber-700"
              title="Tin nhắn này chưa được mã hoá vì phía bên kia chưa thiết lập khóa"
              data-testid="chat-plaintext-temp-badge"
            >
              <span className="h-1 w-1 rounded-full bg-amber-500" />
              <span>{PLAINTEXT_TEMP_LABEL}</span>
            </div>
          )}

          <div className="whitespace-pre-wrap pl-2 text-[14.5px] leading-relaxed text-slate-900">
            {voice ? (
              <VoiceMessage voice={voice} threadId={message.threadId} />
            ) : media ? (
              <img
                src={media.url}
                alt={`${media.kind === 'gif' ? 'GIF' : 'Sticker'} ${media.label}`}
                width="160"
                height="160"
                loading="lazy"
                referrerPolicy="no-referrer"
                className="max-w-full object-contain"
              />
            ) : (
              <span className={cn(isPlaceholder && 'italic opacity-75')}>{bodyText}</span>
            )}
          </div>

          <div className="mt-1 flex items-center gap-1.5 pl-2 text-[11px] text-slate-400 tabular-nums">
            <span>{time}</span>
          </div>
        </article>
      </div>
    </div>
  )
})

function formatSmart(iso) {
  const d = new Date(iso)
  if (isToday(d)) return format(d, 'HH:mm')
  if (isYesterday(d)) return `Hôm qua ${format(d, 'HH:mm')}`
  return format(d, 'dd/MM HH:mm')
}

/**
 * Tin nhắn đã được người bên kia đọc chưa?
 *
 * - `message.readAt` → server đã ghi nhận (nguồn chuẩn).
 * - `peerReadAt` → peer vừa báo đọc qua socket; tin gửi trước mốc đó coi
 *   như đã đọc → dấu tick 2 bật ngay mà không cần chờ refetch.
 */
function isReadByPeer(message, peerReadAt) {
  if (message.readAt) return true
  if (!peerReadAt) return false
  const peerTs = Date.parse(peerReadAt)
  const createdTs = Date.parse(message.createdAt)
  if (!Number.isFinite(peerTs) || !Number.isFinite(createdTs)) return false
  return createdTs <= peerTs
}

function SystemMessage({ message, viewerRole }) {
  const isQuiz = message.subKind === 'quiz'
  const Icon = isQuiz ? FileQuestion : BookOpen
  const isSession = /[?&]tab=room(?:&|$)/.test(message.linkTarget || '')
  const label = isSession
    ? 'Lời mời vào phòng phiên'
    : isQuiz
      ? 'Quiz đã giao'
      : 'Lời mời tham gia chương trình'
  const time = format(new Date(message.createdAt), 'HH:mm')
  const linkTarget = resolveSystemEventLink({
    kind: message.subKind,
    linkTarget: message.linkTarget,
    viewerRole,
  })
  const linkLabel = message.body || (isQuiz ? 'Mở quiz' : 'Mở chương trình điều trị')
  const isClientViewer = viewerRole === 'client'

  return (
    <div
      className="my-5 flex animate-fade-in-up flex-col items-center justify-center"
      data-testid="chat-system-message"
    >
      <Link
        to={linkTarget}
        className="group flex w-full max-w-md items-center gap-3 overflow-hidden rounded-2xl border border-brand-200 bg-white px-4 py-3 shadow-sm transition-all hover:border-brand-400 hover:shadow-glow-brand"
        title={message.body || 'Bấm để mở'}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-eduwell text-white shadow-glow-brand">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-brand-700">
            <GraduationCap className="h-3 w-3" />
            <span>{label}</span>
            <span className="ml-0.5 inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-px text-emerald-700">
              <Sparkles className="h-2.5 w-2.5" />
              MỚI
            </span>
          </div>
          <div className="mt-0.5 truncate text-[15px] font-medium leading-snug text-slate-900">
            {linkLabel}
          </div>
          {!isClientViewer && (
            <div className="mt-0.5 text-[11px] font-medium text-brand-700">
              {isSession ? 'Vào phòng phiên →' : 'Bấm để mở chương trình →'}
            </div>
          )}
        </div>
        <span className="shrink-0 text-[11px] font-medium tabular-nums text-slate-400">{time}</span>
        <span
          className="shrink-0 text-[11px] font-semibold text-brand-700 transition-transform group-hover:translate-x-0.5"
          aria-hidden
        >
          →
        </span>
      </Link>
      {!isQuiz && isClientViewer && <EnrollmentAcceptance linkTarget={message.linkTarget} />}
    </div>
  )
}

function EnrollmentAcceptance({ linkTarget }) {
  const invitation = new URL(linkTarget || '/', 'http://localhost').searchParams.get('invitation')
  const clientId = useAuthStore((s) => s.user?.id)
  const cache = useQueryClient()
  const { data } = useQuery({
    queryKey: ['enrollments', clientId],
    queryFn: () => apiFetch(`/curricula/enrollments/client/${encodeURIComponent(clientId)}`),
    enabled: !!invitation && !!clientId,
  })
  const enrollment = data?.enrollments?.find((e) => e.id === invitation)
  const accept = useMutation({
    mutationFn: () =>
      apiFetch(`/curricula/enrollments/${encodeURIComponent(invitation)}/accept`, {
        method: 'POST',
      }),
    onSuccess: () => {
      cache.invalidateQueries({ queryKey: ['enrollments'] })
      cache.invalidateQueries({ queryKey: ['learning'] })
    },
  })
  if (!invitation) return null
  return (
    <div className="mt-2 text-center">
      {enrollment?.status === 'pending' ? (
        <Button variant="brand" disabled={accept.isPending} onClick={() => accept.mutate()}>
          {accept.isPending ? 'Đang xác nhận…' : 'Xác nhận tham gia'}
        </Button>
      ) : enrollment?.status === 'active' ? (
        <p className="text-sm text-emerald-700">Bạn đã xác nhận tham gia</p>
      ) : null}
      {accept.isError && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {accept.error.message}
        </p>
      )}
    </div>
  )
}
