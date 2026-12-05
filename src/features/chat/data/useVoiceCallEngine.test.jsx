/**
 * @file useVoiceCallEngine.test.jsx — hành vi vô hiệu hoá cache sau khi lưu bản ghi.
 *
 * Khi cuộc gọi trong phòng phiên kết thúc và bản ghi được upload thành công,
 * engine phải làm mới cả danh sách chat (tin nhắn "Bản ghi cuộc gọi") lẫn dữ
 * liệu phòng phiên (`learning-room`) để phía đối tác thấy bản ghi mới.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { createElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useVoiceCallEngine } from './useVoiceCallEngine.js'

import { notify } from '@/components/ui/notify'

const prepareSessionRecording = vi.fn()
vi.mock('./sessionCallRecorder.js', () => ({
  prepareSessionRecording: (...args) => prepareSessionRecording(...args),
}))

vi.mock('@/components/ui/notify', () => ({
  notify: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    promise: vi.fn(),
    dismiss: vi.fn(),
  },
}))

const invalidateQueries = vi.fn()
vi.mock('@tanstack/react-query', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, useQueryClient: () => ({ invalidateQueries }) }
})

/** Socket giả — giữ handler để test kích hoạt được event `call:accept`. */
const socketHandlers = new Map()
const socketEmit = vi.fn()
vi.mock('socket.io-client', () => ({
  io: () => ({
    on: (event, handler) => socketHandlers.set(event, handler),
    emit: (...args) => socketEmit(...args),
    removeAllListeners: () => socketHandlers.clear(),
    disconnect: vi.fn(),
  }),
}))

/**
 * `RTCPeerConnection` giả: `ontrack` được kích hoạt thủ công để mô phỏng
 * media của peer bắt đầu chảy vào peer connection.
 */
const peerConnections = []

/** Cài peer connection giả cho lần chạy test hiện tại. */
function stubPeerConnection() {
  vi.stubGlobal(
    'RTCPeerConnection',
    class {
      constructor() {
        this.ontrack = null
        this.onicecandidate = null
        this.onconnectionstatechange = null
        this.addTrack = vi.fn()
        this.close = vi.fn()
        this.setLocalDescription = vi.fn().mockResolvedValue(undefined)
        this.setRemoteDescription = vi.fn().mockResolvedValue(undefined)
        this.createOffer = vi.fn().mockResolvedValue({ type: 'offer', sdp: 'x' })
        this.createAnswer = vi.fn().mockResolvedValue({ type: 'answer', sdp: 'x' })
        this.addIceCandidate = vi.fn().mockResolvedValue(undefined)
        this.connectionState = 'new'
        peerConnections.push(this)
      }
    },
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  // `clearAllMocks` không xoá implementation/queue đã đăng ký → phải reset
  // tường minh để test sau không bị kế thừa `mockResolvedValueOnce` của test trước.
  prepareSessionRecording.mockReset()
  socketHandlers.clear()
  peerConnections.length = 0
  invalidateQueries.mockResolvedValue(undefined)
  prepareSessionRecording.mockResolvedValue({ stop: vi.fn(), closesAt: null })
  stubPeerConnection()
  vi.stubGlobal('crypto', { randomUUID: () => 'call-uuid' })
  const track = { stop: vi.fn(), enabled: true, kind: 'audio' }
  vi.stubGlobal('navigator', {
    mediaDevices: {
      getUserMedia: vi.fn().mockResolvedValue({
        id: 'local-stream',
        getTracks: () => [track],
      }),
    },
  })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

/** Render hook trong QueryClientProvider và trả về engine để điều khiển. */
function renderEngine() {
  const client = new QueryClient()
  let engine
  function Probe() {
    engine = useVoiceCallEngine({ enabled: true, remoteAudioRef: { current: null } })
    return null
  }
  render(createElement(QueryClientProvider, { client }, createElement(Probe)))
  return { engine, client }
}

/**
 * Đưa cuộc gọi tới trạng thái "đang kết nối" để `pc.ontrack` được gọn.
 * Caller: startCall → socket `call:accept` → tạo peer connection.
 */
async function connectCall(engine) {
  await act(async () => {
    await engine.startCall({ threadId: 'thread-1', peerId: 'peer-1', peerName: 'Bác sĩ' })
  })

  await act(async () => {
    await socketHandlers.get('call:accept')?.({
      callId: 'call-uuid',
      fromUserId: 'peer-1',
    })
  })

  await waitFor(() => expect(peerConnections).toHaveLength(1))
  return peerConnections[0]
}

describe('useVoiceCallEngine — làm mới cache sau khi lưu bản ghi', () => {
  it('vô hiệu hoá cache chat và learning-room khi bản ghi được lưu thành công', async () => {
    const { engine } = renderEngine()
    const pc = await connectCall(engine)

    await act(async () => {
      pc.ontrack({ streams: [{ id: 'remote-stream' }] })
    })

    await waitFor(() => expect(prepareSessionRecording).toHaveBeenCalled())

    const onSaved = prepareSessionRecording.mock.calls[0][5]
    expect(typeof onSaved).toBe('function')

    await act(async () => {
      onSaved({ sessionId: 'session-1', threadId: 'thread-1' })
    })

    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['chat'] })
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['learning-room', 'session-1'] })
  })

  it('không vô hiệu hoá cache khi bản ghi lưu thất bại', async () => {
    const { engine } = renderEngine()
    const pc = await connectCall(engine)

    await act(async () => {
      pc.ontrack({ streams: [{ id: 'remote-stream' }] })
    })

    await waitFor(() => expect(prepareSessionRecording).toHaveBeenCalled())

    // Bộ ghi âm báo lỗi qua `onError` (vị trí 5) → không có lần vô hiệu hoá cache.
    const onError = prepareSessionRecording.mock.calls[0][4]
    await act(async () => {
      onError('Mạng không ổn định')
    })

    expect(invalidateQueries).not.toHaveBeenCalled()
  })
})

describe('useVoiceCallEngine — vòng đời bộ ghi âm', () => {
  it('chỉ chuẩn bị ghi âm một lần khi ontrack bắn nhiều lần', async () => {
    const { engine } = renderEngine()
    const pc = await connectCall(engine)

    await act(async () => {
      pc.ontrack({ streams: [{ id: 'remote-stream' }] })
      pc.ontrack({ streams: [{ id: 'remote-stream' }] })
      pc.ontrack({ streams: [{ id: 'remote-stream' }] })
    })

    await waitFor(() => expect(prepareSessionRecording).toHaveBeenCalledTimes(1))
  })

  it('dừng bộ ghi âm của cuộc gọi trước khi bắt đầu ghi âm cuộc gọi sau', async () => {
    const first = { stop: vi.fn(), closesAt: null }
    const second = { stop: vi.fn(), closesAt: null }
    prepareSessionRecording.mockReset()
    prepareSessionRecording.mockResolvedValueOnce(first).mockResolvedValueOnce(second)

    const { engine } = renderEngine()
    const pc = await connectCall(engine)

    await act(async () => {
      pc.ontrack({ streams: [{ id: 'remote-stream' }] })
    })
    await waitFor(() => expect(prepareSessionRecording).toHaveBeenCalledTimes(1))

    // Kết thúc cuộc gọi → bộ ghi âm đang chạy phải được dừng.
    await act(async () => {
      engine.hangup()
    })
    expect(first.stop).toHaveBeenCalled()

    // Cuộc gọi mới → được ghi âm lại, không dùng lại bộ ghi âm cũ.
    await act(async () => {
      await engine.startCall({ threadId: 'thread-2', peerId: 'peer-1', peerName: 'Bác sĩ' })
    })
    await act(async () => {
      await socketHandlers.get('call:accept')?.({
        callId: 'call-uuid',
        fromUserId: 'peer-1',
      })
    })
    await waitFor(() => expect(peerConnections).toHaveLength(2))

    await act(async () => {
      peerConnections[1].ontrack({ streams: [{ id: 'remote-stream' }] })
    })
    await waitFor(() => expect(prepareSessionRecording).toHaveBeenCalledTimes(2))
  })

  it('dừng bộ ghi âm resolve sau khi kết thúc cuộc gọi và không giữ lại tham chiếu', async () => {
    let resolvePrepare
    prepareSessionRecording.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePrepare = resolve
        }),
    )

    const { engine } = renderEngine()
    const pc = await connectCall(engine)

    await act(async () => {
      pc.ontrack({ streams: [{ id: 'remote-stream' }] })
    })
    await waitFor(() => expect(prepareSessionRecording).toHaveBeenCalledTimes(1))

    // Người dùng kết thúc cuộc gọi trước khi bộ ghi âm kịp sẵn sàng.
    await act(async () => {
      engine.hangup()
    })

    const stale = { stop: vi.fn(), closesAt: null }
    await act(async () => {
      resolvePrepare(stale)
    })

    expect(stale.stop).toHaveBeenCalled()
  })

  it('không báo lỗi và không gửi tín hiệu khi bộ ghi âm hỏng sau khi kết thúc cuộc gọi', async () => {
    let rejectPrepare
    prepareSessionRecording.mockImplementation(
      () =>
        new Promise((_resolve, reject) => {
          rejectPrepare = reject
        }),
    )

    const { engine } = renderEngine()
    const pc = await connectCall(engine)

    await act(async () => {
      pc.ontrack({ streams: [{ id: 'remote-stream' }] })
    })
    await waitFor(() => expect(prepareSessionRecording).toHaveBeenCalledTimes(1))

    await act(async () => {
      engine.hangup()
    })

    const emitBefore = socketEmit.mock.calls.length
    await act(async () => {
      rejectPrepare(new Error('Mạng không ổn định'))
    })

    expect(notify.error).not.toHaveBeenCalled()
    expect(socketEmit.mock.calls.length).toBe(emitBefore)
  })
})
