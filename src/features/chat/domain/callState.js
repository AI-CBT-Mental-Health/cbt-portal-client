/**
 * @file callState — state machine thuần cho cuộc gọi thoại 1-1.
 *
 * Vòng đời: idle → outgoing | incoming → connecting → active → ended → idle.
 * Mọi event mang `callId`; event của cuộc gọi khác bị bỏ qua để tín hiệu
 * trễ từ cuộc gọi trước không làm hỏng cuộc gọi hiện tại.
 */

/** @typedef {'idle'|'outgoing'|'incoming'|'connecting'|'active'|'ended'} CallStatus */

export const CALL_IDLE = Object.freeze({
  status: /** @type {CallStatus} */ ('idle'),
  callId: null,
  threadId: null,
  peerId: null,
  peerName: null,
  muted: false,
  startedAt: null,
  reason: null,
})

/** Đang có cuộc gọi chiếm máy (không nhận thêm cuộc khác). */
export function isCallBusy(state) {
  return state.status !== 'idle' && state.status !== 'ended'
}

const sameCall = (state, action) => state.callId != null && state.callId === action.callId

export function callReducer(state, action) {
  switch (action.type) {
    case 'OUTGOING_STARTED':
    case 'INCOMING_RECEIVED':
      if (isCallBusy(state)) return state
      return {
        ...CALL_IDLE,
        status: action.type === 'OUTGOING_STARTED' ? 'outgoing' : 'incoming',
        callId: action.callId,
        threadId: action.threadId,
        peerId: action.peerId,
        peerName: action.peerName ?? null,
      }
    case 'ACCEPTED':
      if (!sameCall(state, action)) return state
      if (state.status !== 'outgoing' && state.status !== 'incoming') return state
      return { ...state, status: 'connecting' }
    case 'CONNECTED':
      if (!sameCall(state, action) || state.status === 'active') return state
      return { ...state, status: 'active', startedAt: action.at }
    case 'ENDED':
      if (!sameCall(state, action) || state.status === 'ended') return state
      return { ...state, status: 'ended', reason: action.reason ?? null }
    case 'MUTE_TOGGLED':
      if (!isCallBusy(state)) return state
      return { ...state, muted: !state.muted }
    case 'RESET':
      return CALL_IDLE
    default:
      return state
  }
}

/** ms → "mm:ss" hoặc "h:mm:ss". */
export function formatCallDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}

/** Thông điệp hiển thị khi cuộc gọi kết thúc. */
export const CALL_END_MESSAGES = {
  rejected: 'Cuộc gọi bị từ chối',
  busy: 'Người nhận đang bận',
  timeout: 'Không có người trả lời',
  hangup: 'Cuộc gọi đã kết thúc',
  cancelled: 'Cuộc gọi đã bị huỷ',
  failed: 'Không kết nối được cuộc gọi',
  'mic-denied': 'Không truy cập được micro',
  offline: 'Người nhận không trực tuyến',
}
