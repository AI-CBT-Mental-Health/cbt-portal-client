/**
 * @file VoiceCallProvider — gắn engine gọi thoại ở cấp shell (sau đăng nhập)
 * để chuông gọi đến hiện ở mọi trang, không chỉ khi đang mở đúng thread.
 */
import { useRef } from 'react'

import { isVoiceCallSupported, useVoiceCallEngine } from '../data/useVoiceCallEngine.js'
import { VoiceCallContext } from '../data/voiceCallContext.js'

import { VoiceCallOverlay } from './VoiceCallOverlay.jsx'

export function VoiceCallProvider({ enabled = true, children }) {
  const remoteAudioRef = useRef(/** @type {HTMLAudioElement|null} */ (null))
  const supported = isVoiceCallSupported()
  const engine = useVoiceCallEngine({ enabled: enabled && supported, remoteAudioRef })

  const value = { available: enabled && supported, ...engine }

  return (
    <VoiceCallContext.Provider value={value}>
      {children}
      {/* Âm thanh phía bên kia — không có hình nên không cần hiển thị. */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio ref={remoteAudioRef} autoPlay data-testid="voice-call-remote-audio" />
      <VoiceCallOverlay
        state={engine.state}
        onAccept={engine.accept}
        onReject={engine.reject}
        onHangup={engine.hangup}
        onToggleMute={engine.toggleMute}
      />
    </VoiceCallContext.Provider>
  )
}
