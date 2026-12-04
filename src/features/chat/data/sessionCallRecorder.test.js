import { afterEach, describe, expect, it, vi } from 'vitest'

import { prepareSessionRecording } from './sessionCallRecorder'

import { httpClient } from '@/core/http/httpClient'

vi.mock('@/core/http/httpClient', () => ({
  httpClient: { get: vi.fn(), post: vi.fn() },
}))

const SUPPORTED_MIME = 'audio/webm;codecs=opus'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

/**
 * Installs a fake AudioContext and returns handles to inspect the audio graph.
 * `connect` is a shared spy so tests can assert both streams were mixed.
 */
function stubAudioContext() {
  const connect = vi.fn()
  const source = vi.fn(() => ({ connect }))
  const close = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal(
    'AudioContext',
    class {
      createMediaStreamDestination() {
        return { stream: 'mixed' }
      }
      createMediaStreamSource(stream) {
        return source(stream)
      }
      close = close
    },
  )
  return { connect, source, close }
}

/**
 * Installs a fake MediaRecorder. `stop()` synchronously flushes one data chunk
 * and then triggers `onstop`, mirroring how browsers finalize a recording.
 */
function stubMediaRecorder({ isTypeSupported = () => true, chunk = new Blob(['audio']) } = {}) {
  let recorder
  vi.stubGlobal(
    'MediaRecorder',
    class {
      static isTypeSupported = isTypeSupported
      state = 'inactive'
      constructor() {
        recorder = this
      }
      start() {
        this.state = 'recording'
      }
      stop() {
        this.state = 'inactive'
        this.ondataavailable?.({ data: chunk })
        void this.onstop?.()
      }
    },
  )
  return () => recorder
}

/**
 * Prepares the module under test with a recording context and returns the
 * recorder handle plus the resolved controller, so callers can stop and await.
 */
async function startRecording({ onError = vi.fn(), onSaved = vi.fn(), ...overrides } = {}) {
  httpClient.get.mockResolvedValue({
    sessionId: 'appointment',
    closesAt: '2026-11-27T10:00:00Z',
    ...overrides.context,
  })
  const audio = stubAudioContext()
  const getRecorder = stubMediaRecorder(overrides.recorder)
  const controller = await prepareSessionRecording(
    overrides.threadId ?? 'thread',
    overrides.localStream ?? 'local',
    overrides.remoteStream ?? 'remote',
    overrides.callId ?? 'call-id',
    onError,
    onSaved,
  )
  return { audio, getRecorder, controller, onError, onSaved }
}

describe('session call recording', () => {
  it('leaves general inbox calls unrecorded using the unwrapped HTTP response', async () => {
    httpClient.get.mockResolvedValue({ sessionId: null })
    await expect(
      prepareSessionRecording('general', null, null, 'call', vi.fn()),
    ).resolves.toBeNull()
    expect(httpClient.post).not.toHaveBeenCalled()
  })

  it('reports missing browser recording support', async () => {
    httpClient.get.mockResolvedValue({ sessionId: 'appointment' })
    vi.stubGlobal('MediaRecorder', undefined)
    await expect(prepareSessionRecording('thread', null, null, 'call', vi.fn())).rejects.toThrow(
      'Trình duyệt chưa hỗ trợ',
    )
  })

  it('mixes both participants and uploads audio when the call ends', async () => {
    httpClient.post.mockResolvedValue({ id: 'recording' })
    const { audio, getRecorder, controller, onError, onSaved } = await startRecording()

    expect(audio.source.mock.calls).toEqual([['local'], ['remote']])
    expect(audio.connect).toHaveBeenCalledTimes(2)
    expect(controller.closesAt).toBe('2026-11-27T10:00:00Z')

    controller.stop()
    await vi.waitFor(() => expect(audio.close).toHaveBeenCalled())

    expect(getRecorder().state).toBe('inactive')
    expect(httpClient.post).toHaveBeenCalledWith(
      'sessions/appointment/recordings',
      expect.any(FormData),
      expect.any(Object),
    )
    expect(httpClient.post.mock.calls[0][1].get('callId')).toBe('call-id')
    expect(onError).not.toHaveBeenCalled()
    expect(onSaved).toHaveBeenCalledWith({ sessionId: 'appointment', threadId: 'thread' })
  })

  it('closes the audio context and rejects when no recording mime type is supported', async () => {
    httpClient.post.mockResolvedValue({ id: 'recording' })
    const audio = stubAudioContext()
    stubMediaRecorder({ isTypeSupported: () => false })

    await expect(
      prepareSessionRecording('thread', 'local', 'remote', 'call-id', vi.fn(), vi.fn()),
    ).rejects.toThrow('Không có định dạng ghi âm được hỗ trợ.')

    expect(audio.close).toHaveBeenCalledTimes(1)
    expect(httpClient.post).not.toHaveBeenCalled()
  })

  it('does not call onSaved and closes the audio context when the upload fails', async () => {
    httpClient.post.mockRejectedValue(new Error('Mạng không ổn định'))
    const { audio, controller, onError, onSaved } = await startRecording()

    controller.stop()
    await vi.waitFor(() => expect(audio.close).toHaveBeenCalled())

    expect(onSaved).not.toHaveBeenCalled()
    expect(onError).toHaveBeenCalledWith('Mạng không ổn định')
    expect(audio.close).toHaveBeenCalledTimes(1)
  })

  it('falls back to a default message when the upload failure carries no message', async () => {
    httpClient.post.mockRejectedValue(new Error(''))
    const { audio, controller, onError, onSaved } = await startRecording()

    controller.stop()
    await vi.waitFor(() => expect(audio.close).toHaveBeenCalled())

    expect(onSaved).not.toHaveBeenCalled()
    expect(onError).toHaveBeenCalledWith('Không lưu được bản ghi âm.')
  })

  it('still uploads and reports success when no onSaved callback is provided', async () => {
    httpClient.post.mockResolvedValue({ id: 'recording' })
    const { audio, controller, onError } = await startRecording({ onSaved: undefined })

    controller.stop()
    await vi.waitFor(() => expect(audio.close).toHaveBeenCalled())

    expect(httpClient.post).toHaveBeenCalledTimes(1)
    expect(onError).not.toHaveBeenCalled()
  })

  it('uploads the recording with the negotiated mime type and duration metadata', async () => {
    httpClient.post.mockResolvedValue({ id: 'recording' })
    const { controller } = await startRecording({ callId: 'call-42' })

    controller.stop()
    await vi.waitFor(() => expect(httpClient.post).toHaveBeenCalled())

    const [url, form, options] = httpClient.post.mock.calls[0]
    expect(url).toBe('sessions/appointment/recordings')
    expect(form.get('callId')).toBe('call-42')
    expect(Number(form.get('durationSeconds'))).toBeGreaterThanOrEqual(0)
    expect(options.headers).toEqual({ 'Content-Type': undefined })
    expect(options.timeout).toBe(120000)
  })

  it('ignores empty audio chunks so a silent recording still uploads', async () => {
    httpClient.post.mockResolvedValue({ id: 'recording' })
    const { controller, onSaved } = await startRecording({
      recorder: { chunk: new Blob([]) },
    })

    controller.stop()
    await vi.waitFor(() => expect(httpClient.post).toHaveBeenCalled())

    const form = httpClient.post.mock.calls[0][1]
    const file = form.get('file')
    expect(file).toBeInstanceOf(Blob)
    expect(file.type).toBe(SUPPORTED_MIME)
    expect(onSaved).toHaveBeenCalledWith({ sessionId: 'appointment', threadId: 'thread' })
  })

  it('ignores a second stop request once the recorder is inactive', async () => {
    httpClient.post.mockResolvedValue({ id: 'recording' })
    const { audio, getRecorder, controller } = await startRecording()

    controller.stop()
    controller.stop()
    await vi.waitFor(() => expect(httpClient.post).toHaveBeenCalled())

    expect(getRecorder().state).toBe('inactive')
    expect(httpClient.post).toHaveBeenCalledTimes(1)
    expect(audio.close).toHaveBeenCalledTimes(1)
  })

  it('reports the session identifier returned by the context endpoint', async () => {
    httpClient.post.mockResolvedValue({ id: 'recording' })
    const { controller, onSaved } = await startRecording({
      context: { sessionId: 'session-9' },
    })

    controller.stop()
    await vi.waitFor(() => expect(onSaved).toHaveBeenCalled())

    expect(httpClient.post.mock.calls[0][0]).toBe('sessions/session-9/recordings')
    expect(onSaved).toHaveBeenCalledWith({ sessionId: 'session-9', threadId: 'thread' })
  })

  it('escapes the thread identifier when requesting the recording context', async () => {
    httpClient.get.mockResolvedValue({ sessionId: null })
    await prepareSessionRecording('thread/with space', null, null, 'call', vi.fn())
    expect(httpClient.get).toHaveBeenCalledWith('sessions/thread/thread%2Fwith%20space/context')
  })
})
