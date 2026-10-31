import { useEffect } from 'react'

import { useActiveThreadStore } from '@/stores/activeThreadStore'

/**
 * @file useActiveThread — bind thread hiện tại vào store để sidebar/menu khác
 * biết counselor đang làm việc với client nào.
 *
 * Gọi hook này ở đầu CounselorChatThreadPage. Khi threadId đổi (mở thread
 * khác) → store tự cập nhật. Khi unmount → clear (tránh leak context).
 *
 * @param {string|null|undefined} threadId
 * @param {object} [extra] - { clientId, clientAlias } từ thread payload
 */
export function useActiveThread(threadId, extra = {}) {
  const setActiveThread = useActiveThreadStore((s) => s.setActiveThread)
  const clear = useActiveThreadStore((s) => s.clear)

  useEffect(() => {
    if (!threadId) {
      clear()
      return undefined
    }
    const clientId = extra.clientId ?? null
    const clientAlias = extra.clientAlias ?? null
    setActiveThread({ threadId, clientId, clientAlias })
    return () => {
      // Unmount: xoá khỏi store để sidebar ẩn các tab theo ngữ cảnh.
      clear()
    }
    // Chỉ phụ thuộc threadId để tránh re-set liên tục khi extra đổi tham chiếu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threadId])
}
