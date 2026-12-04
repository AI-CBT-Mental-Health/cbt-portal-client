import { Loader2, Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { decryptVoice } from '../domain/voiceMessage'

import { httpClient } from '@/core/http/httpClient'

const BAR_COUNT = 32
const timeLabel = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

async function waveformPeaks(bytes) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) return null
  const context = new AudioContextClass()
  try {
    const buffer = await context.decodeAudioData(new Uint8Array(bytes).buffer)
    const samples = buffer.getChannelData(0)
    const peaks = Array.from({ length: BAR_COUNT }, (_, index) => {
      const start = Math.floor((index * samples.length) / BAR_COUNT)
      const end = Math.floor(((index + 1) * samples.length) / BAR_COUNT)
      let peak = 0
      for (let i = start; i < end; i += 1) peak = Math.max(peak, Math.abs(samples[i]))
      return peak
    })
    const max = Math.max(...peaks, 0.01)
    return peaks.map((peak) => Math.max(0.12, peak / max))
  } finally {
    await context.close()
  }
}

export function VoiceMessage({ voice, threadId }) {
  const audioRef = useRef(null)
  const [url, setUrl] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [position, setPosition] = useState(0)
  const [peaks, setPeaks] = useState(null)
  const duration = Number.isFinite(voice.duration) ? Math.max(0, voice.duration) : 0
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )

  async function togglePlayback() {
    const audio = audioRef.current
    if (!audio || loading) return
    if (!audio.paused) {
      audio.pause()
      return
    }
    setError('')
    setLoading(true)
    try {
      if (!url) {
        const endpoint = voice.sessionId
          ? `/sessions/${encodeURIComponent(voice.sessionId)}/recordings/${encodeURIComponent(voice.id)}`
          : `/chat/threads/${encodeURIComponent(threadId)}/voice/${encodeURIComponent(voice.id)}`
        const bytes = await httpClient.get(endpoint, { responseType: 'arraybuffer' })
        const plain = voice.sessionId ? bytes : await decryptVoice(bytes, voice.key, voice.iv)
        const nextUrl = URL.createObjectURL(new Blob([plain], { type: voice.mime }))
        setUrl(nextUrl)
        audio.src = nextUrl
        waveformPeaks(plain)
          .then(setPeaks)
          .catch(() => setPeaks(null))
      }
      await audio.play()
    } catch {
      setError('Không tải hoặc phát được bản ghi âm. Hãy thử lại.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-[260px] max-w-full space-y-2" aria-label="Tin nhắn thoại">
      <div className="flex items-center gap-3 rounded-full border border-current/20 bg-current/5 px-3 py-2">
        <button
          type="button"
          onClick={togglePlayback}
          disabled={loading}
          aria-label={playing ? 'Tạm dừng bản ghi âm' : 'Phát bản ghi âm'}
          className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-brand-700 shadow-sm transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current disabled:cursor-wait"
        >
          {loading ? (
            <Loader2 size={20} className="animate-spin" aria-hidden="true" />
          ) : playing ? (
            <Pause size={20} fill="currentColor" aria-hidden="true" />
          ) : (
            <Play size={20} fill="currentColor" aria-hidden="true" />
          )}
        </button>
        <div className="min-w-0 flex-1">
          <div className="relative h-8">
            <div className="flex h-full items-center gap-[2px]" aria-hidden="true">
              {Array.from({ length: BAR_COUNT }, (_, index) => (
                <span
                  key={index}
                  className="min-w-0 flex-1 rounded-full bg-current"
                  style={{
                    height: `${(peaks?.[index] ?? 0.2) * 100}%`,
                    opacity: duration > 0 && index / BAR_COUNT < position / duration ? 1 : 0.35,
                  }}
                />
              ))}
            </div>
            <input
              type="range"
              min="0"
              max={duration || 1}
              step="0.1"
              value={position}
              disabled={!url || !duration}
              aria-label="Vị trí phát bản ghi âm"
              onChange={(event) => {
                const next = Number(event.target.value)
                audioRef.current.currentTime = next
                setPosition(next)
              }}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0 focus-visible:opacity-100"
            />
          </div>
          <p className="text-[11px] tabular-nums opacity-80">
            {timeLabel(position)} / {timeLabel(duration)}
          </p>
        </div>
      </div>
      {/* Voice messages have no generated transcript. */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio
        ref={audioRef}
        preload="none"
        aria-label="Bản ghi âm tin nhắn"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={() => setPosition(audioRef.current.currentTime)}
        onEnded={() => {
          setPlaying(false)
          setPosition(0)
        }}
        onError={() => {
          setPlaying(false)
          setError('Không phát được bản ghi âm. Hãy thử lại.')
        }}
      />
      {error && (
        <p role="alert" className="text-sm">
          {error}
        </p>
      )}
    </div>
  )
}
