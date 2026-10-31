/**
 * @file VoiceCallOverlay — UI cuộc gọi thoại (không video): đổ chuông, đang
 * gọi, đang nói chuyện, đã kết thúc. Thuần presentational — state + handler
 * đến từ `useVoiceCallEngine`.
 */
import { Mic, MicOff, Phone, PhoneOff } from 'lucide-react'
import { useEffect, useState } from 'react'

import { CALL_END_MESSAGES, formatCallDuration } from '../domain/callState.js'

import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'

const STATUS_LABEL = {
  incoming: 'Cuộc gọi thoại đến…',
  outgoing: 'Đang gọi…',
  connecting: 'Đang kết nối…',
}

export function VoiceCallOverlay({ state, onAccept, onReject, onHangup, onToggleMute }) {
  if (state.status === 'idle') return null
  const name = state.peerName || 'Cuộc gọi'
  const isIncoming = state.status === 'incoming'
  const isEnded = state.status === 'ended'

  return (
    <div
      role={isIncoming ? 'alertdialog' : 'dialog'}
      aria-modal="false"
      aria-label={`Cuộc gọi thoại với ${name}`}
      className="fixed bottom-6 right-6 z-[60] w-[min(20rem,calc(100vw-2rem))] rounded-3xl bg-slate-900/95 p-5 text-white shadow-2xl backdrop-blur-xl"
      data-testid="voice-call-overlay"
      data-call-status={state.status}
    >
      <div className="flex items-center gap-3">
        <div
          className={cn(
            'flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-600 text-[15px] font-semibold',
            (isIncoming || state.status === 'outgoing') && 'motion-safe:animate-pulse',
          )}
          aria-hidden="true"
        >
          {name.slice(0, 2).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-semibold">{name}</p>
          <p className="text-[13px] text-white/70" aria-live="polite">
            {isEnded ? (
              CALL_END_MESSAGES[state.reason] || CALL_END_MESSAGES.hangup
            ) : state.status === 'active' ? (
              <CallTimer startedAt={state.startedAt} />
            ) : (
              STATUS_LABEL[state.status]
            )}
          </p>
        </div>
      </div>

      {!isEnded && (
        <div className="mt-5 flex items-center justify-center gap-4">
          {isIncoming ? (
            <>
              <RoundButton label="Từ chối" tone="danger" icon={PhoneOff} onClick={onReject} />
              <RoundButton label="Nghe máy" tone="accept" icon={Phone} onClick={onAccept} />
            </>
          ) : (
            <>
              {state.status !== 'outgoing' && (
                <RoundButton
                  label={state.muted ? 'Bật micro' : 'Tắt micro'}
                  tone={state.muted ? 'active' : 'neutral'}
                  icon={state.muted ? MicOff : Mic}
                  onClick={onToggleMute}
                  pressed={state.muted}
                />
              )}
              <RoundButton
                label="Kết thúc cuộc gọi"
                tone="danger"
                icon={PhoneOff}
                onClick={onHangup}
              />
            </>
          )}
        </div>
      )}
    </div>
  )
}

function CallTimer({ startedAt }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  return (
    <span className="tabular-nums" data-testid="voice-call-timer">
      {formatCallDuration(Math.max(0, now - (startedAt ?? now)))}
    </span>
  )
}

const TONE_CLASS = {
  danger: 'bg-rose-600 hover:bg-rose-500',
  accept: 'bg-emerald-600 hover:bg-emerald-500',
  neutral: 'bg-white/15 hover:bg-white/25',
  active: 'bg-white text-slate-900 hover:bg-white/90',
}

function RoundButton({ label, tone, icon: Icon, onClick, pressed }) {
  return (
    <Button
      type="button"
      size="icon"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className={cn('h-12 w-12 rounded-full text-white', TONE_CLASS[tone])}
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </Button>
  )
}
