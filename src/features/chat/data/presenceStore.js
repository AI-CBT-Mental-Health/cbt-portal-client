import { create } from 'zustand'

/**
 * @file presenceStore (FE) — trạng thái online của người bên kia, cập nhật
 * trực tiếp từ socket event `presence:update`.
 *
 * ## VÌ SAO DÙNG STORE RIÊNG
 *
 * Socket chat chỉ được tạo MỘT lần (trong `useChatSocket`, dùng bởi
 * `ChatThread`). `ChatThreadHeader` nằm ở component khác (`...ThreadPanel`)
 * nên không có socket để nghe event → không thể truyền trực tiếp.
 *
 * Store là cầu nối: `useChatSocket` ghi vào store, header đọc từ store.
 * Nhờ vậy chỉ có 1 socket cho mỗi thread (không nhân bản kết nối).
 *
 * Nguồn sự thật ban đầu vẫn là REST `GET /chat/threads/:id/presence`
 * (hook `useThreadPresence`) — store chỉ giữ bản cập nhật mới nhất để phủ
 * lên dữ liệu REST.
 */
export const useChatPresenceStore = create((set) => ({
  /** `userId -> { online: boolean, lastSeenAt: string|null }` */
  byUserId: /** @type {Record<string, {online: boolean, lastSeenAt: string|null}>} */ ({}),

  /**
   * Ghi nhận trạng thái presence của 1 user.
   *
   * @param {string} userId
   * @param {boolean} online
   * @param {string|null} lastSeenAt
   */
  setPresence: (userId, online, lastSeenAt) =>
    set((state) => ({
      byUserId: { ...state.byUserId, [userId]: { online, lastSeenAt } },
    })),

  /** Xoá toàn bộ — chỉ dùng cho test. */
  reset: () => set({ byUserId: {} }),
}))
