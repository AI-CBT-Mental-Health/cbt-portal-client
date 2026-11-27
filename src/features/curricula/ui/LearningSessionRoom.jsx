import { Phone, LockKeyhole } from 'lucide-react'
import { useEffect, useState } from 'react'

import { useLearningRoom } from '../data/useLearning'

import { SessionHistory } from './SessionHistory'

import { Button } from '@/components/ui'
import { useVoiceCall } from '@/features/chat/data/voiceCallContext'
import { ChatThread } from '@/features/chat/ui/ChatThread'
import { useUpdateSession } from '@/features/schedule/data/useSchedule'
import { useAuthStore } from '@/stores/authStore'

export function LearningSessionRoom({ sessionId }) {
  const { data: room, error, isLoading } = useLearningRoom(sessionId)
  const user = useAuthStore((s) => s.user)
  const call = useVoiceCall()
  const updateSession = useUpdateSession()
  const [confirmEnd, setConfirmEnd] = useState(false)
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
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 p-5">
        <div>
          <h3 className="font-semibold">Phòng phiên riêng</h3>
          <p className="mt-1 text-sm text-slate-500">
            {room.canInteract
              ? 'Phiên đang mở · Chỉ kết thúc khi tham vấn viên xác nhận'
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
      {room.canInteract && user?.id === room.session.counselorId && (
        <div className="space-y-3 border-b border-slate-200 bg-slate-50 p-4">
          {confirmEnd ? (
            <>
              <p className="text-sm text-slate-700">
                Kết thúc phiên sẽ dừng chat và cuộc gọi cho cả hai bên. Lịch sử vẫn được lưu để xem
                lại.
              </p>
              <div className="flex gap-2">
                <Button
                  disabled={updateSession.isPending}
                  onClick={() => updateSession.mutate({ id: sessionId, status: 'completed' })}
                >
                  Xác nhận kết thúc
                </Button>
                <Button
                  variant="outline"
                  disabled={updateSession.isPending}
                  onClick={() => setConfirmEnd(false)}
                >
                  Tiếp tục phiên
                </Button>
              </div>
            </>
          ) : (
            <Button variant="outline" onClick={() => setConfirmEnd(true)}>
              Kết thúc phiên
            </Button>
          )}
          {updateSession.error && (
            <p role="alert" className="text-sm text-red-700">
              {updateSession.error.message}
            </p>
          )}
        </div>
      )}
      {!room.canInteract && (
        <p className="flex items-center gap-2 bg-slate-50 p-4 text-sm text-slate-500">
          <LockKeyhole size={16} /> Muốn trao đổi tiếp, vui lòng đặt lịch cho một buổi mới.
        </p>
      )}
      <div className="h-[min(32.5rem,65dvh)] min-h-80">
        <ChatThread
          learningRoom
          threadId={room.chatThreadId}
          currentUserId={user?.id}
          readOnlyOverride={!room.canInteract}
        />
      </div>
      <SessionHistory sessionId={sessionId} calls={room.calls} recordings={room.recordings} />
    </section>
  )
}
