import { create } from 'zustand'

/**
 * @file Active thread store — đánh dấu counselor đang làm việc với client nào.
 *
 * Khi counselor mở `/therapist/chat/:threadId`, hook `useActiveThread` set
 * threadId vào store. Sidebar dùng `hasActiveThread()` để ẩn/hiện các tab
 * đòi hỏi ngữ cảnh chat (vd "Chương trình giảng dạy" — chỉ mở khi đang chat với client).
 *
 * Không persist: refresh trang sẽ reset. Counselor phải vào lại chat để
 * tiếp tục làm việc với client — đảm bảo không thao tác nhầm context cũ.
 *
 * @typedef {Object} ActiveThread
 * @property {string} threadId
 * @property {string} clientId - ID của client trong thread
 * @property {string} [clientAlias] - alias hiển thị (vd "VS8J")
 */

export const useActiveThreadStore = create()((set) => ({
  /** @type {ActiveThread|null} */
  activeThread: null,

  /**
   * Set active thread khi counselor mở chat thread.
   * @param {ActiveThread|null} thread
   */
  setActiveThread: (thread) => set({ activeThread: thread ?? null }),

  clear: () => set({ activeThread: null }),
}))

/** @returns {ActiveThread|null} */
export function getActiveThread() {
  return useActiveThreadStore.getState().activeThread
}

/** @returns {boolean} */
export function hasActiveThread() {
  return useActiveThreadStore.getState().activeThread != null
}