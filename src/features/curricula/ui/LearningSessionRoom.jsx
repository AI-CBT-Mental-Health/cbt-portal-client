import { Phone, LockKeyhole } from 'lucide-react'
import { useEffect } from 'react'

import { useLearningRoom } from '../data/useLearning'

import { Button } from '@/components/ui'
import { apiBaseUrl } from '@/core/config/env'
import { useVoiceCall } from '@/features/chat/data/voiceCallContext'
import { ChatThread } from '@/features/chat/ui/ChatThread'
import { useAuthStore } from '@/stores/authStore'

export function LearningSessionRoom({ sessionId }) {
  const { data: room, error, isLoading } = useLearningRoom(sessionId)
  const user = useAuthStore((s) => s.user)
  const call = useVoiceCall()
  useEffect(() => {
    if (
      !room?.canInteract &&
      call.state.threadId === room?.chatThreadId &&
      call.state.status !== 'idle'
    )
      call.hangup()
  }, [room?.canInteract, room?.chatThreadId, call])
  if (isLoading) return <p role="status">Đang mở phòng phiên…</p>
  if (error)
    return (
      <p role="alert" className="text-red-700">
        {error.message}
      </p>
    )
  if (!room) return null
  const peerId =
    user?.id === room.session.clientId ? room.session.counselorId : room.session.clientId
  return (
    <section className="cbt-surface overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b p-5">
        <div>
          <h3 className="font-semibold">Phòng phiên riêng</h3>
          <p className="mt-1 text-sm text-slate-500">
            {room.canInteract
              ? 'Đang trong thời gian lịch hẹn · Chat và gọi thoại đang mở'
              : room.status === 'scheduled'
                ? 'Chưa đến giờ hẹn · Chỉ xem lại'
                : 'Buổi đã kết thúc · Chỉ xem lại'}
          </p>
        </div>
        <Button
          disabled={!room.canInteract || !call.available}
          onClick={() =>
            call.startCall({
              threadId: room.chatThreadId,
              peerId,
              peerName: 'Người tham gia buổi trị liệu',
            })
          }
        >
          <Phone size={16} /> Gọi thoại
        </Button>
      </header>
      {!room.canInteract && (
        <p className="flex items-center gap-2 bg-slate-50 p-4 text-sm text-slate-500">
          <LockKeyhole size={16} /> Muốn trao đổi tiếp, vui lòng đặt lịch cho một buổi mới.
        </p>
      )}
      <div className="h-[min(32.5rem,65dvh)] min-h-80">
        <ChatThread
          threadId={room.chatThreadId}
          currentUserId={user?.id}
          readOnlyOverride={!room.canInteract}
        />
      </div>
      <div className="border-t p-5">
        <h4 className="font-semibold">Bản ghi âm cuộc gọi</h4>
        <p className="mt-2 text-xs text-slate-500">
          Cuộc gọi trong phòng phiên được ghi âm để người tham gia và giám sát viên nghe lại.
        </p>
        {room.recordings.map((r) => (
          <Recording key={r.id} recording={r} sessionId={sessionId} />
        ))}
        {!room.recordings.length && (
          <p className="mt-3 text-sm text-slate-500">Chưa có bản ghi âm.</p>
        )}
      </div>
    </section>
  )
}

function Recording({ recording, sessionId }) {
  return (
    <div className="mt-4">
      <p className="mb-2 text-xs text-slate-500">
        {new Date(recording.createdAt).toLocaleString('vi-VN')} · {recording.durationSeconds} giây
      </p>
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio
        controls
        className="w-full"
        crossOrigin="use-credentials"
        src={`${apiBaseUrl}/sessions/${encodeURIComponent(sessionId)}/recordings/${encodeURIComponent(recording.id)}`}
      />
    </div>
  )
}
