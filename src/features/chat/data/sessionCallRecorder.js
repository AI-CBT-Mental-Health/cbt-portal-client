import { httpClient } from '@/core/http/httpClient'

export async function prepareSessionRecording(
  threadId,
  localStream,
  remoteStream,
  callId,
  onError,
  onSaved,
) {
  const context = await httpClient.get(`sessions/thread/${encodeURIComponent(threadId)}/context`)
  if (!context.sessionId) return null
  if (!window.MediaRecorder || !window.AudioContext)
    throw new Error('Trình duyệt chưa hỗ trợ ghi âm cuộc gọi.')
  const audio = new AudioContext()
  const destination = audio.createMediaStreamDestination()
  for (const stream of [localStream, remoteStream]) {
    audio.createMediaStreamSource(stream).connect(destination)
  }
  const mime = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4'].find((m) =>
    MediaRecorder.isTypeSupported(m),
  )
  if (!mime) {
    await audio.close()
    throw new Error('Không có định dạng ghi âm được hỗ trợ.')
  }
  const recorder = new MediaRecorder(destination.stream, {
    mimeType: mime,
    audioBitsPerSecond: 32000,
  })
  const chunks = []
  const startedAt = Date.now()
  recorder.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data)
  }
  recorder.onstop = async () => {
    try {
      const form = new FormData()
      form.append('file', new Blob(chunks, { type: mime }), 'session-call.webm')
      form.append('callId', callId)
      form.append('durationSeconds', String(Math.round((Date.now() - startedAt) / 1000)))
      await httpClient.post(`sessions/${encodeURIComponent(context.sessionId)}/recordings`, form, {
        headers: { 'Content-Type': undefined },
        timeout: 120000,
      })
      onSaved?.({ sessionId: context.sessionId, threadId })
    } catch (error) {
      onError(error.message || 'Không lưu được bản ghi âm.')
    } finally {
      await audio.close()
    }
  }
  recorder.start(1000)
  return {
    stop: () => {
      if (recorder.state !== 'inactive') recorder.stop()
    },
    closesAt: context.closesAt,
  }
}
