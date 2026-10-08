/**
 * ChatThreadHeader — header cua ChatThread: alias + role + actions.
 */
import { formatAlias } from '../domain/aliasFormat.js'

export function ChatThreadHeader({ thread, currentUserRole }) {
  // Client thay counselor = alias, counselor thay client = "Client" (hoặc alias minh tạo)
  // Hien tai (Phase 7): counselor xem alias, client xem counselor name (popup khac)
  const showAlias = currentUserRole === 'therapist' || currentUserRole === 'supervisor'

  return (
    <div className="flex items-center justify-between border-b bg-gray-50 px-4 py-3">
      <div>
        <h2 className="text-base font-semibold text-gray-900">
          {showAlias ? formatAlias(thread.clientAlias) : 'Counselor'}
        </h2>
        <p className="text-xs text-gray-500">
          {showAlias ? 'Bệnh nhân ẩn danh' : 'Hỗ trợ trị liệu'}
        </p>
      </div>
      {/* Action buttons (placeholder cho Phase 7.x — call, video, etc.) */}
      <div className="flex gap-2">
        <button
          className="rounded border border-gray-300 px-3 py-1 text-xs text-gray-600 hover:bg-gray-100"
          title="Archive thread (chức năng sẽ có ở Phase 7.5+)"
          disabled
        >
          Lưu trữ
        </button>
      </div>
    </div>
  )
}
