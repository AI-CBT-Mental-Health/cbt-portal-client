import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Phone, LockKeyhole, MessageSquare } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { useLearningRoom } from '../data/useLearning'

import { Button } from '@/components/ui'
import { apiFetch } from '@/core/http/httpClient'
import { useChatHistory } from '@/features/chat/data/useChatSocket'
import { useVoiceCall } from '@/features/chat/data/voiceCallContext'
import { ChatThreadShell } from '@/features/chat/ui/ChatThreadShell'
import { useUpdateSession } from '@/features/schedule/data/useSchedule'
import { useAuthStore } from '@/stores/authStore'

/** Id ổn định của tin nhắn bản ghi âm — trùng id mà backend dùng khi chèn
 *  bản ghi vào lịch sử tin nhắn, để hai nguồn dedupe được vào cùng 1 tin. */
const RECORDING_MESSAGE_PREFIX = 'call-recording-'
/** Id của tin nhắn mô tả một cuộc gọi KHÔNG có bản ghi âm. */
const CALL_MESSAGE_PREFIX = 'call-'

/**
 * Chọn bản ghi "đại diện" cho mỗi cuộc gọi.
 *
 * Server có thể trả về nhiều bản ghi cho cùng một `callId` (vài lần upload,
 * hoặc bản ghi bị cắt nhỏ). Chỉ giữ MỘT bản ghi mỗi cuộc gọi để dòng thời
 * gian không bị lặp:
 *   1. bản ghi DÀI NHẤT giữ lại (bản đầy đủ nhất),
 *   2. hoà chuỗi bằng id nhỏ nhất (thứ tự ổn định, không phụ thuộc thứ tự
 *      server trả về).
 *
 * Bản ghi KHÔNG có `callId` không gộp với nhau — mỗi bản là một tin riêng.
 *
 * @param {object[]} recordings - bản ghi từ API phòng phiên.
 * @returns {object[]} các bản ghi đã chọn, không đổi thứ tự đầu vào.
 */
function pickCanonicalRecordings(recordings) {
  const byCall = new Map()
  const withoutCall = []
  for (const recording of recordings) {
    if (!recording?.id) continue
    if (!recording.callId) {
      withoutCall.push(recording)
      continue
    }
    const current = byCall.get(recording.callId)
    if (!current || isBetterRecording(recording, current)) byCall.set(recording.callId, recording)
  }
  const chosen = new Set([...byCall.values(), ...withoutCall].map((r) => r.id))
  return recordings.filter((r) => r?.id && chosen.has(r.id))
}

/** Bản ghi `candidate` tốt hơn `current`? Dài hơn → thắng; bằng → id nhỏ hơn. */
function isBetterRecording(candidate, current) {
  const candidateDuration = Number(candidate.durationSeconds) || 0
  const currentDuration = Number(current.durationSeconds) || 0
  if (candidateDuration !== currentDuration) return candidateDuration > currentDuration
  return String(candidate.id) < String(current.id)
}

/**
 * Dựng dòng thời gian chat từ cuộc gọi + bản ghi âm của phòng phiên.
 *
 * Mỗi bản ghi → 1 tin nhắn âm thanh (`recording`) mà `ChatThread`/`ChatMessage`
 * phát được. Mỗi cuộc gọi KHÔNG có bản ghi → 1 tin nhắn thường mô tả cuộc
 * gọi (không phải thẻ giao việc, không phải `kind: 'system'`).
 *
 * @param {object} params
 * @param {object[]} params.calls - cuộc gọi của phòng.
 * @param {object[]} params.recordings - bản ghi âm của phòng.
 * @param {string} params.sessionId - phiên sở hữu các bản ghi.
 * @returns {object[]} tin nhắn sẵn sàng chèn vào `localSystemMessages`.
 */
function buildCallTimeline({ calls = [], recordings = [], sessionId }) {
  const messages = []
  const recordedCallIds = new Set()

  for (const recording of pickCanonicalRecordings(recordings)) {
    if (recording.callId) recordedCallIds.add(recording.callId)
    messages.push({
      id: `${RECORDING_MESSAGE_PREFIX}${recording.id}`,
      senderId: 'system',
      senderRole: 'system',
      kind: 'call-recording',
      body: 'Bản ghi cuộc gọi',
      createdAt: recording.createdAt,
      threadId: undefined,
      recording: {
        id: recording.id,
        sessionId,
        durationSeconds: Number(recording.durationSeconds) || 0,
        mime: recording.mime,
      },
    })
  }

  for (const call of calls) {
    if (!call?.id || recordedCallIds.has(call.id)) continue
    messages.push({
      id: `${CALL_MESSAGE_PREFIX}${call.id}`,
      senderId: 'system',
      senderRole: 'system',
      kind: 'call',
      body: callSummary(call),
      createdAt: call.startedAt,
    })
  }

  return messages.sort(
    (a, b) => new Date(a.createdAt ?? 0).getTime() - new Date(b.createdAt ?? 0).getTime(),
  )
}

/** Mô tả ngắn một cuộc gọi không có bản ghi âm. */
function callSummary(call) {
  const started = call.startedAt ? new Date(call.startedAt).toLocaleString('vi-VN') : 'không rõ'
  if (!call.endedAt) return `Có một cuộc gọi bắt đầu lúc ${started} (chưa có bản ghi âm).`
  const seconds = Math.max(
    0,
    Math.round((Date.parse(call.endedAt) - Date.parse(call.startedAt)) / 1000),
  )
  return `Có một cuộc gọi lúc ${started} · kéo dài ${seconds} giây (không có bản ghi âm).`
}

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
  const callTimeline = useMemo(
    () => buildCallTimeline({ calls: room?.calls, recordings: room?.recordings, sessionId }),
    [room?.calls, room?.recordings, sessionId],
  )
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
  const peerId =
    user?.id === room.session.clientId ? room.session.counselorId : room.session.clientId
  const header = (
    <SessionRoomHeader
      canInteract={room.canInteract}
      status={room.status}
      callAvailable={call.available}
      onStartCall={() =>
        call.startCall({
          threadId: room.chatThreadId,
          peerId,
          peerName: 'Người tham gia buổi trị liệu',
        })
      }
    />
  )
  // Phòng thật sự trống (không tin nhắn, không cuộc gọi, không bản ghi) → hiện
  // trạng thái rỗng, KHÔNG mở khung chat rỗng (tránh 2 trạng thái rỗng chồng
  // lên nhau). Có bản ghi/cuộc gọi thì vẫn giữ khung chat để nghe lại.
  if (!room.canInteract && emptyChat && !hasCalls) {
    return (
      <section
        className="session-room-host cbt-surface flex min-h-0 flex-1 flex-col overflow-hidden"
        data-testid="session-room-host"
      >
        {header}
        <RoomEmptyState status={room.status} />
      </section>
    )
  }
  return (
    <section
      className="session-room-host cbt-surface flex min-h-0 flex-1 flex-col overflow-hidden"
      data-testid="session-room-host"
    >
      {/* Vỏ chat dùng chung: header + vùng chat co giãn + composer. */}
      <ChatThreadShell
        threadId={room.chatThreadId}
        currentUserId={user?.id}
        readOnly={!room.canInteract}
        learningRoom
        localSystemMessages={callTimeline}
        header={header}
        footer={
          <>
            {room.canInteract && user?.id === room.session.counselorId && (
              <SessionControls
                invite={invite}
                confirmEnd={confirmEnd}
                setConfirmEnd={setConfirmEnd}
                updateSession={updateSession}
                sessionId={sessionId}
              />
            )}
            {updateSession.isSuccess && (
              <p role="status" className="p-4 text-emerald-700">
                Đã xác nhận hoàn thành buổi điều trị.
              </p>
            )}
            {!room.canInteract && room.status !== 'scheduled' && (
              <p className="flex items-center gap-2 bg-slate-50 p-4 text-sm text-slate-500">
                <LockKeyhole size={16} /> Muốn trao đổi tiếp, vui lòng đặt lịch cho một buổi mới.
              </p>
            )}
            {!room.canInteract && history.isLoading ? (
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
            ) : null}
          </>
        }
      />
    </section>
  )
}

/** Trạng thái rỗng của phòng phiên — phòng chưa có gì để xem lại. */
function RoomEmptyState({ status }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center" role="status">
      <span className="mb-4 rounded-2xl bg-slate-100 p-3 text-slate-400">
        <MessageSquare size={24} aria-hidden="true" />
      </span>
      <h4 className="font-semibold text-slate-800">
        {status === 'scheduled'
          ? 'Chưa có trao đổi trước buổi hẹn'
          : 'Buổi này chưa có nội dung trao đổi'}
      </h4>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
        {status === 'scheduled'
          ? 'Tin nhắn và cuộc gọi sẽ khả dụng khi đến giờ hẹn. Nội dung sẽ xuất hiện tại đây sau khi trao đổi.'
          : 'Chưa ghi nhận tin nhắn, cuộc gọi hoặc bản ghi âm trong phòng phiên này.'}
      </p>
    </div>
  )
}

/**
 * Header của phòng phiên — cùng vai trò với `ChatThreadHeader` của chat thường:
 * khối cố định (không co lại) ở đầu vỏ chat, chứa tiêu đề + hành động.
 */
function SessionRoomHeader({ canInteract, status, callAvailable, onStartCall }) {
  return (
    <header className="shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 p-5">
        <div>
          <h3 className="font-semibold">Phòng phiên riêng</h3>
          <p className="mt-1 text-sm text-slate-500">
            {canInteract
              ? 'Phiên đang mở · Chỉ kết thúc khi tham vấn viên xác nhận'
              : status === 'scheduled'
                ? 'Chưa đến giờ hẹn · Chỉ xem lại'
                : 'Buổi đã kết thúc · Chỉ xem lại'}
          </p>
        </div>
        {canInteract && (
          <Button disabled={!callAvailable} onClick={onStartCall}>
            <Phone size={16} /> Gọi thoại
          </Button>
        )}
      </div>
    </header>
  )
}

/**
 * Điều khiển riêng của phòng phiên — chỉ tham vấn viên mới thấy: mời thân
 * chủ vào phiên qua chat, và kết thúc phiên (có bước xác nhận).
 */
function SessionControls({ invite, confirmEnd, setConfirmEnd, updateSession, sessionId }) {
  return (
    <div className="shrink-0 space-y-3 border-b border-slate-200 bg-slate-50 p-4">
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
            Kết thúc phiên sẽ dừng chat và cuộc gọi cho cả hai bên. Lịch sử vẫn được lưu để xem lại.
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
  )
}
