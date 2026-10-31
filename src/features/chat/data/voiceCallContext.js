/**
 * @file voiceCallContext — context + hook cho cuộc gọi thoại.
 *
 * Tách khỏi `VoiceCallProvider.jsx` để file component chỉ export component
 * (react-refresh). Ngoài provider (vd trong test), hook trả bản "không khả
 * dụng" để nút gọi tự ẩn/disable thay vì crash.
 */
import { createContext, useContext } from 'react'

import { CALL_IDLE } from '../domain/callState.js'

const noop = () => {}

export const UNAVAILABLE_VOICE_CALL = Object.freeze({
  available: false,
  state: CALL_IDLE,
  startCall: noop,
  accept: noop,
  reject: noop,
  hangup: noop,
  toggleMute: noop,
})

export const VoiceCallContext = createContext(UNAVAILABLE_VOICE_CALL)

/**
 * @returns {{
 *   available: boolean,
 *   state: typeof CALL_IDLE,
 *   startCall: (args: {threadId: string, peerId: string, peerName: string}) => void,
 *   accept: () => void,
 *   reject: () => void,
 *   hangup: () => void,
 *   toggleMute: () => void,
 * }}
 */
export function useVoiceCall() {
  return useContext(VoiceCallContext)
}
