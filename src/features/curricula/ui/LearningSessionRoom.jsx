import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Phone, LockKeyhole, MessageSquare } from 'lucide-react'
import { useEffect, useState } from 'react'

import { useLearningRoom } from '../data/useLearning'

import { SessionHistory } from './SessionHistory'

import { Button } from '@/components/ui'
import { apiFetch } from '@/core/http/httpClient'
import { useChatHistory } from '@/features/chat/data/useChatSocket'
import { useVoiceCall } from '@/features/chat/data/voiceCallContext'
import { ChatThread } from '@/features/chat/ui/ChatThread'
import { useUpdateSession } from '@/features/schedule/data/useSchedule'
import { useAuthStore } from '@/stores/authStore'

export function LearningSessionRoom({ sessionId }) {
  const { data: room, error, isLoading } = useLearningRoom(sessionId)
  const history = useChatHistory(room?.chatThreadId)
  const user = useAuthStore((s) => s.user)
  const call = useVoiceCall()
  const updateSession = useUpdateSession()
  const [confirmEnd, setConfirmEnd] = useState(false)
  const cache = useQueryClient()
  const invite = useMutation({
    mutationFn: () =>
      apiFetch(`/schedule/sessions/${encodeURIComponent(sessionId)}/invite`, { method: 'POST' }),
    onSuccess: () => cache.invalidateQueries({ queryKey: ['chat'] }),
  })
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
  const hasCalls = !!(room.calls?.length || room.recordings?.length)
  const emptyChat =
    !history.isLoading && !history.error && !!history.data && !history.data.messages?.length
  const emptyRoom = !room.canInteract && emptyChat && !hasCalls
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
        {room.canInteract && (
          <Button
            disabled={!call.available}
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
        )}
      </header>
      {room.canInteract && user?.id === room.session.counselorId && (
        <div className="space-y-3 border-b border-slate-200 bg-slate-50 p-4">
          <Button variant="outline" disabled={invite.isPending} onClick={() => invite.mutate()}>
            {invite.isPending ? 'Đang gửi lời mời…' : 'Gửi lời mời vào phiên qua chat'}
          </Button>
          {invite.isSuccess && (
            <p role="status" className="text-sm text-emerald-700">
              Đã gửi thẻ vào phòng phiên trong hội thoại với thân chủ.
            </p>
          )}
          {invite.error && (
            <p role="alert" className="text-sm text-rose-700">
              {invite.error.message}
            </p>
          )}
          {confirmEnd ? (
            <>
              <p className="text-sm text-slate-700">
                Kết thúc phiên sẽ dừng chat và cuộc gọi cho cả hai bên. Lịch sử vẫn được lưu để xem
                lại.
              </p>
              <div className="flex gap-2">
                <Button
                  disabled={updateSession.isPending}
                  onClick={() =>
                    updateSession.mutate(
                      { id: sessionId, status: 'completed' },
                      { onSuccess: () => setConfirmEnd(false) },
                    )
                  }
                >
                  {updateSession.isPending ? 'Đang xác nhận…' : 'Xác nhận hoàn thành buổi điều trị'}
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
      {updateSession.isSuccess && (
        <p role="status" className="p-4 text-emerald-700">
          Đã xác nhận hoàn thành buổi điều trị.
        </p>
      )}
      {!room.canInteract && !emptyRoom && room.status !== 'scheduled' && (
        <p className="flex items-center gap-2 bg-slate-50 p-4 text-sm text-slate-500">
          <LockKeyhole size={16} /> Muốn trao đổi tiếp, vui lòng đặt lịch cho một buổi mới.
        </p>
      )}
      {!room.canInteract && emptyChat ? (
        <div className="flex flex-col items-center px-6 py-10 text-center" role="status">
          <span className="mb-4 rounded-2xl bg-slate-100 p-3 text-slate-400">
            <MessageSquare size={24} aria-hidden="true" />
          </span>
          <h4 className="font-semibold text-slate-800">
            {emptyRoom
              ? room.status === 'scheduled'
                ? 'Chưa có trao đổi trước buổi hẹn'
                : 'Buổi này chưa có nội dung trao đổi'
              : 'Không có tin nhắn trong buổi này.'}
          </h4>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
            {emptyRoom
              ? room.status === 'scheduled'
                ? 'Tin nhắn và cuộc gọi sẽ khả dụng khi đến giờ hẹn. Nội dung sẽ xuất hiện tại đây sau khi trao đổi.'
                : 'Chưa ghi nhận tin nhắn, cuộc gọi hoặc bản ghi âm trong phòng phiên này.'
              : 'Bạn có thể xem lịch sử cuộc gọi và bản ghi âm bên dưới.'}
          </p>
        </div>
      ) : !room.canInteract && history.isLoading ? (
        <p role="status" className="p-6 text-sm text-slate-500">
          Đang tải lịch sử trao đổi…
        </p>
      ) : !room.canInteract && history.error ? (
        <div className="space-y-3 p-6">
          <p role="alert" className="text-sm text-red-700">
            Không tải được lịch sử trao đổi. Vui lòng thử lại.
          </p>
          <Button variant="outline" onClick={() => history.refetch()}>
            Thử lại
          </Button>
        </div>
      ) : (
        <div className="h-[min(32.5rem,65dvh)] min-h-80">
          <ChatThread
            learningRoom
            threadId={room.chatThreadId}
            currentUserId={user?.id}
            readOnlyOverride={!room.canInteract}
          />
        </div>
      )}
      {hasCalls && (
        <SessionHistory sessionId={sessionId} calls={room.calls} recordings={room.recordings} />
      )}
    </section>
  )
}
