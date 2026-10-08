/**
 * ChatMessage — 1 message bubble trong ChatThread.
 *
 * Phase 8: nếu message có ciphertext (E2E) và parent đã decrypt thành công
 * → hiển thị `decryptedBody` (do ChatThread truyền vào). Nếu không decrypt
 * được → hiển thị "[Không giải mã được]". Plaintext message vẫn dùng `body`.
 */
import { memo } from 'react'
import { format } from 'date-fns'
import { Lock } from 'lucide-react'

export const ChatMessage = memo(function ChatMessage({ message, isOwn, decryptedBody }) {
  const time = format(new Date(message.createdAt), 'HH:mm')
  const isEncrypted = !!(message.ciphertext && message.nonce)
  const bodyText = isEncrypted
    ? (decryptedBody ?? '[Không giải mã được]')
    : message.body
  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-2`}>
      <div
        className={`max-w-[70%] rounded-lg px-3 py-2 ${
          isOwn ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-900'
        }`}
      >
        {isEncrypted && (
          <div
            className={`mb-1 flex items-center gap-1 text-xs ${
              isOwn ? 'text-blue-100' : 'text-gray-500'
            }`}
            title="Tin nhắn mã hoá đầu cuối"
          >
            <Lock size={12} />
            <span>Đã mã hoá</span>
          </div>
        )}
        <div className="whitespace-pre-wrap break-words text-sm">{bodyText}</div>
        <div
          className={`mt-1 text-xs ${isOwn ? 'text-blue-100' : 'text-gray-500'} flex items-center gap-1`}
        >
          <span>{time}</span>
          {isOwn && message.readAt && (
            <span aria-label="Đã đọc" title="Đã đọc">
              ✓✓
            </span>
          )}
        </div>
      </div>
    </div>
  )
})
