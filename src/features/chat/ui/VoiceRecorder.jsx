import { Mic, Square, Send, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui'

const LIMIT_SECONDS = 300

/**
 * @typedef {Object} VoiceRecorderProps
 * @property {boolean} [disabled] — khoá nút ghi âm (chưa kết nối / chưa có strategy).
 * @property {(blob: Blob, duration: number) => Promise<boolean>|boolean} onSend — gửi bản ghi âm.
 * @property {boolean} [compact] — bố cục thu gọn dùng trong composer.
 */

/**
 * Bản ghi âm — không dùng `absolute` để trạng thái ghi âm / xem trước KHÔNG bị
 * container cuộn cắt.
 *
 * Vùng composer (`chat-input-area`) có `overflow-y-auto max-h-[65%]`. Trước đây
 * panel ở chế độ `compact` dùng `absolute bottom-full` → nằm trong container
 * cuộn, tràn ra ngoài và bị danh sách tin nhắn cắt mất → người dùng không thấy
 * nút "Dừng" / "Gửi ghi âm".
 *
 * GIỚI HẠN:
 *  - `compact` — panel nằm trong LUỒNG bố cục, dưới hàng nút. Khi dùng trong
 *    composer, `ChatThread` đặt recorder ra ngoài viên pill để panel chiếm
 *    được chiều rộng đầy đủ.
 *  - không `compact` — panel nằm trong luồng, dùng cho bố cục dạng cột.
 */
export function VoiceRecorder({ disabled = false, onSend, compact = false }) {
  const [phase, setPhase] = useState('idle')
  const [recording, setRecording] = useState(null)
  const [elapsed, setElapsed] = useState(0)
  const [error, setError] = useState('')
  const capture = useRef(null)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      const active = capture.current
      if (active) {
        clearInterval(active.timer)
        active.recorder.onstop = null
        if (active.recorder.state !== 'inactive') active.recorder.stop()
        active.stream.getTracks().forEach((track) => track.stop())
      }
    }
  }, [])
  useEffect(
    () => () => {
      if (recording) URL.revokeObjectURL(recording.url)
    },
    [recording],
  )

  async function start() {
    setError('')
    setPhase('requesting')
    let stream
    try {
      if (!navigator.mediaDevices?.getUserMedia || !globalThis.MediaRecorder)
        throw new Error('Trình duyệt chưa hỗ trợ ghi âm. Hãy dùng HTTPS hoặc localhost.')
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!mounted.current) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      const mimeType = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4'].find(
        (mime) => MediaRecorder.isTypeSupported(mime),
      )
      if (!mimeType) throw new Error('Trình duyệt không có định dạng ghi âm phù hợp.')
      const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32000 })
      const chunks = []
      const startedAt = Date.now()
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data)
      }
      recorder.onstop = () => {
        clearInterval(capture.current?.timer)
        stream.getTracks().forEach((track) => track.stop())
        capture.current = null
        if (!mounted.current) return
        const blob = new Blob(chunks, { type: recorder.mimeType || mimeType })
        if (!blob.size || blob.size > 4 * 1024 * 1024 - 16) {
          setError('Bản ghi âm rỗng hoặc vượt quá 4 MB. Hãy ghi lại.')
          setPhase('idle')
          return
        }
        setRecording({
          blob,
          url: URL.createObjectURL(blob),
          duration: Math.min(LIMIT_SECONDS, Math.round((Date.now() - startedAt) / 1000)),
        })
        setPhase('preview')
      }
      recorder.onerror = () => {
        setError('Ghi âm bị gián đoạn. Hãy kiểm tra micro.')
        if (recorder.state !== 'inactive') recorder.stop()
      }
      capture.current = {
        recorder,
        stream,
        timer: setInterval(() => {
          const seconds = Math.floor((Date.now() - startedAt) / 1000)
          setElapsed(Math.min(seconds, LIMIT_SECONDS))
          if (seconds >= LIMIT_SECONDS && recorder.state !== 'inactive') recorder.stop()
        }, 500),
      }
      recorder.start(1000)
      setElapsed(0)
      setPhase('recording')
    } catch (cause) {
      stream?.getTracks().forEach((track) => track.stop())
      if (mounted.current) {
        setError(
          cause.name === 'NotAllowedError' || cause.message === 'denied'
            ? 'Chưa được cấp quyền micro. Hãy cho phép micro trong trình duyệt.'
            : cause.message || 'Không mở được micro.',
        )
        setPhase('idle')
      }
    }
  }
  async function send() {
    setPhase('sending')
    setError('')
    try {
      if (!(await onSend(recording.blob, recording.duration)))
        throw new Error('Chưa gửi được bản ghi âm. Hãy thử lại khi kết nối sẵn sàng.')
      if (mounted.current) {
        setRecording(null)
        setPhase('idle')
      }
    } catch (cause) {
      if (mounted.current) {
        setError(cause.message || 'Không gửi được bản ghi âm.')
        setPhase('preview')
      }
    }
  }
  return (
    // Compact dùng các ô của composer: micro cùng hàng, panel ở hàng kế tiếp.
    <div className={compact ? 'contents' : 'mt-2 space-y-2'}>
      {phase === 'idle' || phase === 'requesting' ? (
        <Button
          type="button"
          variant="ghost"
          size={compact ? 'icon' : 'sm'}
          className={
            compact ? 'col-start-3 row-start-1 h-9 w-9 rounded-full text-slate-500' : undefined
          }
          title="Ghi âm tin nhắn · Tối đa 5 phút"
          disabled={disabled || phase === 'requesting'}
          onClick={start}
          aria-label="Ghi âm tin nhắn"
        >
          <Mic size={16} />
          {!compact && (
            <>
              {phase === 'requesting' ? 'Đang mở micro…' : 'Ghi âm'}
              <span className="text-xs text-slate-500">Tối đa 5 phút</span>
            </>
          )}
        </Button>
      ) : phase === 'recording' ? (
        /* Panel nằm trong LUỒNG bố cục (không `absolute bottom-full`): vùng
           composer có `overflow-y-auto` nên panel absolute bị container cuộn cắt,
           khiến nút "Dừng" biến mất khỏi tầm nhìn. */
        <div
          className={
            compact
              ? 'col-span-full row-start-2 flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm'
              : 'flex items-center gap-3'
          }
          role="status"
          data-testid="voice-recorder-status"
        >
          <span className="text-sm text-rose-700">
            Đang ghi âm · {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => capture.current?.recorder.stop()}
            aria-label="Dừng ghi âm"
          >
            <Square size={14} />
            Dừng
          </Button>
        </div>
      ) : (
        <div
          className={`${compact ? 'col-span-full row-start-2 ' : ''}flex min-w-0 w-full flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-2`}
          data-testid="voice-recorder-panel"
        >
          {/* Voice messages have no generated transcript. */}
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <audio
            controls
            src={recording?.url}
            aria-label="Nghe lại bản ghi âm"
            className="h-10 min-w-0 max-w-full flex-1"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={phase === 'sending'}
            aria-label="Hủy bản ghi âm"
            onClick={() => {
              setRecording(null)
              setPhase('idle')
              setError('')
            }}
          >
            <Trash2 size={16} />
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={disabled || phase === 'sending'}
            onClick={send}
            aria-label="Gửi bản ghi âm"
          >
            <Send size={16} />
            {phase === 'sending' ? 'Đang gửi…' : 'Gửi ghi âm'}
          </Button>
        </div>
      )}
      {error && (
        <p
          role="alert"
          className={
            compact
              ? 'col-span-full w-full rounded-xl border border-rose-200 bg-white p-3 text-sm text-rose-700 shadow-sm'
              : 'text-sm text-rose-700'
          }
        >
          {error}
        </p>
      )}
    </div>
  )
}
