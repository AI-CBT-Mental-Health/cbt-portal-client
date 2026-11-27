/**
 * @file useVoiceCallEngine — WebRTC audio-only 1-1 qua kênh signaling socket.io.
 *
 * Server (`chatSocket.ts`) chỉ chuyển tiếp `call:*` tới room `user:<id>` sau
 * khi kiểm tra cả 2 là thành viên thread. Âm thanh đi peer-to-peer (DTLS-SRTP),
 * không qua server.
 *
 * Luồng:
 *   caller: getUserMedia → call:invite ─────────────► callee đổ chuông
 *   callee: accept → getUserMedia → call:accept ────► caller tạo offer
 *   caller: call:signal{offer} ─────────────────────► callee trả answer
 *   cả 2:  call:signal{candidate} ◄────────────────► kết nối → 'active'
 *   bất kỳ: call:end / call:reject → dọn dẹp
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'

import { CALL_IDLE, callReducer, isCallBusy } from '../domain/callState.js'

import { prepareSessionRecording } from './sessionCallRecorder.js'

import { useToastStore } from '@/app/providers/toastStore'

/** Thời gian đổ chuông tối đa trước khi coi là nhỡ. */
export const RING_TIMEOUT_MS = 30_000
/** Màn "đã kết thúc" hiển thị bao lâu trước khi đóng. */
const ENDED_DISPLAY_MS = 2_500

const DEFAULT_ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }]

function iceServers() {
  const raw = import.meta.env.VITE_ICE_SERVERS
  if (!raw) return DEFAULT_ICE_SERVERS
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : DEFAULT_ICE_SERVERS
  } catch {
    console.error('[call] VITE_ICE_SERVERS không phải JSON hợp lệ — dùng mặc định')
    return DEFAULT_ICE_SERVERS
  }
}

export function isVoiceCallSupported() {
  return (
    typeof window !== 'undefined' &&
    typeof window.RTCPeerConnection === 'function' &&
    !!navigator.mediaDevices?.getUserMedia
  )
}

/**
 * @param {{enabled: boolean, remoteAudioRef: {current: HTMLAudioElement|null}}} options
 */
export function useVoiceCallEngine({ enabled, remoteAudioRef }) {
  const [state, setState] = useState(CALL_IDLE)
  // Handler socket chạy ngoài render nên cần state mới nhất ngay lập tức —
  // ref được cập nhật đồng bộ trong `dispatch`, state chỉ để render.
  const stateRef = useRef(CALL_IDLE)
  const dispatch = useCallback((action) => {
    const next = callReducer(stateRef.current, action)
    if (next === stateRef.current) return
    stateRef.current = next
    setState(next)
  }, [])

  const recordingRef = useRef(null)
  const deadlineRef = useRef(null)
  const socketRef = useRef(/** @type {import('socket.io-client').Socket|null} */ (null))
  const pcRef = useRef(/** @type {RTCPeerConnection|null} */ (null))
  const localStreamRef = useRef(/** @type {MediaStream|null} */ (null))
  const pendingCandidatesRef = useRef(/** @type {RTCIceCandidateInit[]} */ ([]))
  const ringTimerRef = useRef(/** @type {ReturnType<typeof setTimeout>|null} */ (null))

  const emit = useCallback((event, payload) => {
    const s = stateRef.current
    socketRef.current?.emit(event, {
      callId: s.callId,
      threadId: s.threadId,
      toUserId: s.peerId,
      ...payload,
    })
  }, [])

  const cleanupMedia = useCallback(() => {
    recordingRef.current?.stop()
    recordingRef.current = null
    if (deadlineRef.current) clearTimeout(deadlineRef.current)
    deadlineRef.current = null
    if (ringTimerRef.current) clearTimeout(ringTimerRef.current)
    ringTimerRef.current = null
    pcRef.current?.close()
    pcRef.current = null
    localStreamRef.current?.getTracks().forEach((t) => t.stop())
    localStreamRef.current = null
    pendingCandidatesRef.current = []
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null
  }, [remoteAudioRef])

  /** Kết thúc cục bộ (không gửi gì cho peer). */
  const finish = useCallback(
    (reason) => {
      cleanupMedia()
      dispatch({ type: 'ENDED', callId: stateRef.current.callId, reason })
    },
    [cleanupMedia, dispatch],
  )

  const createPeerConnection = useCallback(() => {
    const pc = new RTCPeerConnection({ iceServers: iceServers() })
    const callId = stateRef.current.callId
    localStreamRef.current?.getTracks().forEach((t) => pc.addTrack(t, localStreamRef.current))
    pc.onicecandidate = (e) => {
      if (e.candidate) emit('call:signal', { signal: { candidate: e.candidate.toJSON() } })
    }
    pc.ontrack = (e) => {
      if (remoteAudioRef.current) remoteAudioRef.current.srcObject = e.streams[0]
      const current = stateRef.current
      prepareSessionRecording(
        current.threadId,
        localStreamRef.current,
        e.streams[0],
        current.callId,
        (message) => useToastStore.getState().push('danger', message),
      )
        .then((recording) => {
          if (stateRef.current.callId !== current.callId || !isCallBusy(stateRef.current)) {
            recording?.stop()
            return
          }
          recordingRef.current = recording
          if (recording?.closesAt)
            deadlineRef.current = setTimeout(
              () => {
                emit('call:end', { reason: 'session-ended' })
                finish('hangup')
              },
              Math.max(0, Date.parse(recording.closesAt) - Date.now()),
            )
        })
        .catch((error) => {
          useToastStore.getState().push('danger', error.message)
          emit('call:end', { reason: 'failed' })
          finish('failed')
        })
    }
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        dispatch({ type: 'CONNECTED', callId, at: Date.now() })
      } else if (pc.connectionState === 'failed') {
        emit('call:end', { reason: 'failed' })
        finish('failed')
      }
    }
    pcRef.current = pc
    return pc
  }, [dispatch, emit, finish, remoteAudioRef])

  const flushCandidates = useCallback(async (pc) => {
    for (const c of pendingCandidatesRef.current) await pc.addIceCandidate(c)
    pendingCandidatesRef.current = []
  }, [])

  const handleSignal = useCallback(
    async (signal) => {
      const pc = pcRef.current
      if (!pc || !signal) return
      if (signal.candidate) {
        if (pc.remoteDescription) await pc.addIceCandidate(signal.candidate)
        else pendingCandidatesRef.current = [...pendingCandidatesRef.current, signal.candidate]
        return
      }
      if (signal.type === 'offer') {
        await pc.setRemoteDescription(signal)
        await flushCandidates(pc)
        const answer = await pc.createAnswer()
        await pc.setLocalDescription(answer)
        emit('call:signal', { signal: { type: answer.type, sdp: answer.sdp } })
      } else if (signal.type === 'answer') {
        await pc.setRemoteDescription(signal)
        await flushCandidates(pc)
      }
    },
    [emit, flushCandidates],
  )

  const startRingTimer = useCallback((onTimeout) => {
    if (ringTimerRef.current) clearTimeout(ringTimerRef.current)
    ringTimerRef.current = setTimeout(onTimeout, RING_TIMEOUT_MS)
  }, [])

  // ── Socket lifecycle + nhận tín hiệu ──────────────────────────────────────
  useEffect(() => {
    if (!enabled) return undefined
    const socket = io(window.location.origin, {
      path: '/chat',
      withCredentials: true,
      transports: ['polling', 'websocket'],
      reconnection: true,
    })
    socketRef.current = socket

    /** Chỉ nhận event của cuộc gọi hiện tại, từ đúng người bên kia. */
    const isCurrent = (data) => {
      const s = stateRef.current
      return data?.callId === s.callId && data?.fromUserId === s.peerId
    }

    socket.on('call:invite', (data) => {
      if (isCallBusy(stateRef.current)) {
        socket.emit('call:reject', {
          callId: data.callId,
          threadId: data.threadId,
          toUserId: data.fromUserId,
          reason: 'busy',
        })
        return
      }
      dispatch({
        type: 'INCOMING_RECEIVED',
        callId: data.callId,
        threadId: data.threadId,
        peerId: data.fromUserId,
        peerName: data.fromName,
      })
    })

    socket.on('call:accept', async (data) => {
      if (!isCurrent(data) || stateRef.current.status !== 'outgoing') return
      if (ringTimerRef.current) clearTimeout(ringTimerRef.current)
      dispatch({ type: 'ACCEPTED', callId: data.callId })
      try {
        const pc = createPeerConnection()
        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)
        emit('call:signal', { signal: { type: offer.type, sdp: offer.sdp } })
      } catch (err) {
        console.error('[call] tạo offer thất bại:', err)
        emit('call:end', { reason: 'failed' })
        finish('failed')
      }
    })

    socket.on('call:signal', (data) => {
      if (!isCurrent(data)) return
      handleSignal(data.signal).catch((err) => {
        console.error('[call] xử lý signal thất bại:', err)
        emit('call:end', { reason: 'failed' })
        finish('failed')
      })
    })

    socket.on('call:reject', (data) => {
      if (!isCurrent(data)) return
      finish(data.reason === 'busy' ? 'busy' : 'rejected')
    })

    socket.on('call:end', (data) => {
      if (!isCurrent(data)) return
      const wasRinging = stateRef.current.status === 'incoming'
      finish(wasRinging ? 'cancelled' : data.reason === 'failed' ? 'failed' : 'hangup')
    })

    socket.on('disconnect', () => {
      if (isCallBusy(stateRef.current)) finish('failed')
    })

    return () => {
      socket.removeAllListeners()
      socket.disconnect()
      socketRef.current = null
    }
  }, [enabled, createPeerConnection, dispatch, emit, finish, handleSignal])

  // Hết giờ đổ chuông phía người nhận → coi như nhỡ.
  useEffect(() => {
    if (state.status !== 'incoming') return undefined
    startRingTimer(() => finish('timeout'))
    return () => {
      if (ringTimerRef.current) clearTimeout(ringTimerRef.current)
    }
  }, [state.status, state.callId, startRingTimer, finish])

  // Màn "đã kết thúc" tự đóng.
  useEffect(() => {
    if (state.status !== 'ended') return undefined
    const t = setTimeout(() => dispatch({ type: 'RESET' }), ENDED_DISPLAY_MS)
    return () => clearTimeout(t)
  }, [dispatch, state.status])

  // Đóng tab giữa cuộc gọi → báo người bên kia.
  useEffect(() => {
    const onUnload = () => {
      if (isCallBusy(stateRef.current)) emit('call:end', { reason: 'hangup' })
    }
    window.addEventListener('beforeunload', onUnload)
    return () => window.removeEventListener('beforeunload', onUnload)
  }, [emit])

  useEffect(() => cleanupMedia, [cleanupMedia])

  // ── Actions ───────────────────────────────────────────────────────────────
  const startCall = useCallback(
    async ({ threadId, peerId, peerName }) => {
      if (isCallBusy(stateRef.current) || !socketRef.current) return
      const callId = crypto.randomUUID()
      dispatch({ type: 'OUTGOING_STARTED', callId, threadId, peerId, peerName })
      try {
        localStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true })
      } catch {
        finish('mic-denied')
        return
      }
      socketRef.current.emit('call:invite', { callId, threadId, toUserId: peerId }, (ack) => {
        if (ack && !ack.ok) finish('failed')
      })
      startRingTimer(() => {
        emit('call:end', { reason: 'timeout' })
        finish('timeout')
      })
    },
    [dispatch, emit, finish, startRingTimer],
  )

  const accept = useCallback(async () => {
    const s = stateRef.current
    if (s.status !== 'incoming') return
    if (ringTimerRef.current) clearTimeout(ringTimerRef.current)
    try {
      localStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      emit('call:reject', { reason: 'mic-denied' })
      finish('mic-denied')
      return
    }
    createPeerConnection()
    dispatch({ type: 'ACCEPTED', callId: s.callId })
    emit('call:accept', {})
  }, [createPeerConnection, dispatch, emit, finish])

  const reject = useCallback(() => {
    if (stateRef.current.status !== 'incoming') return
    emit('call:reject', { reason: 'rejected' })
    cleanupMedia()
    dispatch({ type: 'RESET' })
  }, [cleanupMedia, dispatch, emit])

  const hangup = useCallback(() => {
    const s = stateRef.current
    if (!isCallBusy(s)) return
    emit('call:end', { reason: s.status === 'outgoing' ? 'cancelled' : 'hangup' })
    finish(s.status === 'outgoing' ? 'cancelled' : 'hangup')
  }, [emit, finish])

  const toggleMute = useCallback(() => {
    const nextMuted = !stateRef.current.muted
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !nextMuted
    })
    dispatch({ type: 'MUTE_TOGGLED' })
  }, [dispatch])

  return { state, startCall, accept, reject, hangup, toggleMute }
}
