import { BookOpen } from 'lucide-react'

import { formatAlias } from '../domain/aliasFormat.js'

import { AssignDialog } from './AssignDialog.jsx'

/**
 * @file ChatThreadHeader — header của ChatThread: alias + role + actions.
 *
 * Counselor thấy nút "Giao bài" → mở AssignDialog (Shadcn) với 3 tab:
 *  - Khoá học (chọn từ kho của counselor)
 *  - Quiz (giao quiz từ ngân hàng)
 *  - Tạo nhanh (soạn curriculum mới + giao luôn)
 *
 * Mọi thao tác giao đều diễn ra trong session chat — không còn trang
 * `/therapist/courses` riêng lẻ.
 *
 * @param {object} props
 * @param {object} props.thread
 * @param {string} props.currentUserRole
 * @param {function} [props.onAssigned] - bubble system message trong chat
 *   khi counselor giao bài
 */
export function ChatThreadHeader({ thread, currentUserRole, onAssigned }) {
  // Client thấy counselor = tên thật, counselor thấy client = alias.
  const showAlias = currentUserRole === 'therapist' || currentUserRole === 'supervisor'
  const isCounselor = currentUserRole === 'therapist'

  return (
    <div className="flex items-center justify-between border-b border-[var(--color-border)] bg-gradient-to-r from-brand-50/50 to-white px-4 py-3">
      <div>
        <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--color-text)]">
          <BookOpen className="h-4 w-4 text-brand-600" />
          {showAlias ? formatAlias(thread.clientAlias) : 'Tham vấn viên'}
        </h2>
        <p className="mt-0.5 text-xs text-[var(--color-muted)]">
          {showAlias ? 'Bệnh nhân ẩn danh · mã hoá E2E' : 'Hỗ trợ trị liệu'}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {isCounselor && (
          <AssignDialog
            threadId={thread.id}
            clientId={thread.clientId}
            counselorId={thread.counselorId}
            onAssigned={onAssigned}
          />
        )}
      </div>
    </div>
  )
}
