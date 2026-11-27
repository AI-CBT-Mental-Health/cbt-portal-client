import { afterEach, describe, expect, it, vi } from 'vitest'

import { prepareSessionRecording } from './sessionCallRecorder'

import { httpClient } from '@/core/http/httpClient'

vi.mock('@/core/http/httpClient', () => ({
  httpClient: { get: vi.fn(), post: vi.fn() },
}))

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('session call recording', () => {
  it('leaves general inbox calls unrecorded using the unwrapped HTTP response', async () => {
    httpClient.get.mockResolvedValue({ sessionId: null })
    await expect(
      prepareSessionRecording('general', null, null, 'call', vi.fn()),
    ).resolves.toBeNull()
  })

  it('reports missing browser recording support', async () => {
    httpClient.get.mockResolvedValue({ sessionId: 'appointment' })
    vi.stubGlobal('MediaRecorder', undefined)
    await expect(prepareSessionRecording('thread', null, null, 'call', vi.fn())).rejects.toThrow(
      'Trình duyệt chưa hỗ trợ',
    )
  })

  it('mixes both participants and uploads audio when the call ends', async () => {
    httpClient.get.mockResolvedValue({ sessionId: 'appointment', closesAt: '2026-11-27T10:00:00Z' })
    httpClient.post.mockResolvedValue({ id: 'recording' })
    const connect = vi.fn()
    const close = vi.fn().mockResolvedValue(undefined)
    const source = vi.fn(() => ({ connect }))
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
    let recorder
    vi.stubGlobal(
      'MediaRecorder',
      class {
        static isTypeSupported() {
          return true
        }
        state = 'inactive'
        constructor() {
          recorder = this
        }
        start() {
          this.state = 'recording'
        }
        stop() {
          this.state = 'inactive'
          this.ondataavailable({ data: new Blob(['audio']) })
          void this.onstop()
        }
      },
    )
    const onError = vi.fn()
    const result = await prepareSessionRecording('thread', 'local', 'remote', 'call-id', onError)
    expect(source.mock.calls).toEqual([['local'], ['remote']])
    expect(connect).toHaveBeenCalledTimes(2)
    expect(result.closesAt).toBe('2026-11-27T10:00:00Z')
    result.stop()
    await vi.waitFor(() => expect(close).toHaveBeenCalled())
    expect(recorder.state).toBe('inactive')
    expect(httpClient.post).toHaveBeenCalledWith(
      'sessions/appointment/recordings',
      expect.any(FormData),
      expect.any(Object),
    )
    expect(httpClient.post.mock.calls[0][1].get('callId')).toBe('call-id')
    expect(onError).not.toHaveBeenCalled()
  })
})
