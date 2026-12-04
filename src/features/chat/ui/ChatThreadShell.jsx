/**
 * @file ChatThreadShell — vỏ layout dùng chung cho mọi khung chat.
 *
 * Mọi nơi render khung hội thoại (inbox split-view của bác sĩ/khách hàng,
 * phòng phiên riêng của chương trình điều trị, trang thẩm tra của giám
 * sát viên) đều dùng CHUNG cấu trúc này để không phát sinh layout song song.
 *
 *   ┌──────────────────────────────────┐
 *   │ header        (shrink-0, cố định)│
 *   ├──────────────────────────────────┤
 *   │ vùng chat    (min-h-0 flex-1)   │  ← co giãn theo chiều cao còn lại
 *   │   ├ danh sách tin nhắn (cuộn)    │
 *   │   └ composer (gửi tin)            │
 *   └──────────────────────────────────┘
 *
 * `ChatThread` tự quản lý danh sách cuộn + composer bên trong (`h-full
 * min-h-0 flex-col`), nên vùng chat chỉ cần là `min-h-0 flex-1` — tuyệt đối
 * không đặt chiều cao cố định (ví dụ `h-[min(32.5rem,65dvh)]`) vì sẽ phá
 * vỡ nguyên tắc "chiếm hết chiều cao còn lại" và cắt mất composer.
 */
import { ChatThread } from './ChatThread'

/**
 * @param {object} props
 * @param {React.ReactNode} props.header — nội dung header (cố định, không co).
 * @param {string} props.threadId — thread để render.
 * @param {string} [props.currentUserId] — người đang xem.
 * @param {boolean} [props.readOnly] — khoá composer, chỉ đọc.
 * @param {boolean} [props.learningRoom] — phòng học (plaintext, không E2E).
 * @param {React.ReactNode} [props.footer] — khối dưới composer (lịch sử cuộc gọi…).
 * @param {object[]} [props.localSystemMessages] — tin nhắn local dựng sẵn
 *   (bản ghi âm, cuộc gọi) để chèn vào dòng thời gian chat.
 */
export function ChatThreadShell({
  header,
  threadId,
  currentUserId,
  readOnly = false,
  learningRoom = false,
  localSystemMessages = [],
  footer = null,
}) {
  return (
    <div
      className="flex h-full min-h-0 flex-col overflow-hidden"
      data-testid="chat-shell"
    >
      {header}
      <div
        className="min-h-0 flex-1 overflow-hidden"
        data-testid="chat-thread-region"
      >
        <ChatThread
          learningRoom={learningRoom}
          threadId={threadId}
          currentUserId={currentUserId}
          readOnlyOverride={readOnly}
          localSystemMessages={localSystemMessages}
        />
      </div>
      {footer}
    </div>
  )
}
