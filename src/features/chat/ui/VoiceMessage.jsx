import { useEffect, useState } from 'react'

import { decryptVoice } from '../domain/voiceMessage'

import { Button } from '@/components/ui'
import { httpClient } from '@/core/http/httpClient'

export function VoiceMessage({ voice, threadId }) {
  const [url, setUrl] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )
  async function load() {
    setLoading(true)
    setError('')
    try {
      const encrypted = await httpClient.get(
        `/chat/threads/${encodeURIComponent(threadId)}/voice/${voice.id}`,
        { responseType: 'arraybuffer' },
      )
      const plain = await decryptVoice(encrypted, voice.key, voice.iv)
      setUrl(URL.createObjectURL(new Blob([plain], { type: voice.mime })))
    } catch {
      setError('Không tải được bản ghi âm. Hãy thử lại.')
    } finally {
      setLoading(false)
    }
  }
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">
        Tin nhắn thoại · {Math.floor(voice.duration / 60)}:
        {String(voice.duration % 60).padStart(2, '0')}
      </p>
      {/* Voice messages have no generated transcript. */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      {url ? (
        <audio
          controls
          preload="metadata"
          src={url}
          aria-label="Bản ghi âm tin nhắn"
          className="h-10 max-w-full"
        />
      ) : (
        <Button type="button" variant="outline" size="sm" onClick={load} disabled={loading}>
          {loading ? 'Đang tải ghi âm…' : 'Nghe bản ghi âm'}
        </Button>
      )}
      {error && (
        <p role="alert" className="text-sm">
          {error}
        </p>
      )}
    </div>
  )
}
