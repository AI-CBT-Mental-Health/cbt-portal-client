/**
 * ChatThreadHeader — header cua ChatThread: alias + role + actions.
 *
 * Counselor thấy nút "Giao khoá học" → mở CourseAssignPanel để chọn từ khoá
 * của mình hoặc tạo nhanh mới, giao ngay cho client trong thread.
 */
import { formatAlias } from '../domain/aliasFormat.js'

import { CourseAssignPanel } from './CourseAssignPanel.jsx'

export function ChatThreadHeader({ thread, currentUserRole }) {
  // Client thay counselor = alias, counselor thay client = "Client" (hoặc alias minh tạo)
  // Hien tai (Phase 7): counselor xem alias, client xem counselor name (popup khac)
  const showAlias = currentUserRole === 'therapist' || currentUserRole === 'supervisor'
  const isCounselor = currentUserRole === 'therapist'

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
      {/* Action buttons */}
      <div className="flex items-center gap-2">
        {isCounselor && (
          <CourseAssignPanel
            threadId={thread.id}
            clientId={thread.clientId}
            counselorId={thread.counselorId}
          />
        )}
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
