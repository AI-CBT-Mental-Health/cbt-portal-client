/**
 * @file useActiveThreadId — selector hook lấy threadId hiện tại từ store.
 *
 * Tách riêng để file chứa <CounselorChatThreadPanel /> chỉ export 1
 * component, đảm bảo fast-refresh (react-refresh/only-export-components).
 */
import { useActiveThreadStore } from '@/stores/activeThreadStore'

/** @returns {string|null} */
export function useActiveThreadId() {
  return useActiveThreadStore((s) => s.activeThread?.threadId ?? null)
}
