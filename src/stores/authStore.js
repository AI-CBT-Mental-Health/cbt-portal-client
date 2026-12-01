import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { lockVault, registerLegacyVaultId } from '@/features/chat/domain/keyVault'

/**
 * @file Auth store — chỉ giữ thông tin user hiển thị, KHÔNG giữ token.
 *
 * Access/refresh token nằm trong httpOnly cookie nên JavaScript không đọc
 * được (đó là điểm mấu chốt: XSS không lấy được token). Store này chỉ cache
 * `user` để UI render ngay khi F5, tránh nháy trạng thái "chưa đăng nhập"
 * trước khi `GET /auth/me` trả lời.
 *
 * Nguồn sự thật của phiên vẫn là cookie trên server: `useCurrentUser()` gọi
 * `/auth/me` để đồng bộ lại, và nếu cookie hết hạn thì store bị xoá.
 *
 * @typedef {Object} AuthUser
 * @property {string} id
 * @property {string} email
 * @property {string} fullName
 * @property {'client'|'therapist'|'supervisor'|'admin'} role
 * @property {string} [avatar]
 */

export const useAuthStore = create()(
  persist(
    (set, get) => ({
      /** @type {AuthUser|null} */
      user: null,

      setUser: (user) => {
        if (user?.legacyUserId) registerLegacyVaultId(user.id, user.legacyUserId)
        set({ user: user ?? null })
      },

      /**
       * Đăng xuất phía client: xoá cache user VÀ khoá vault (xoá private key
       * đã giải mã khỏi RAM). Vault vẫn còn trong IndexedDB (đã mã hoá) nhưng
       * cần passphrase để mở lại.
       */
      clear: () => {
        const current = get().user
        if (current?.id) lockVault(current.id)
        set({ user: null })
      },
    }),
    {
      name: 'cbt-auth',
      // Chỉ persist `user` — không có token nào trong state để persist.
      partialize: (state) => ({ user: state.user }),
    },
  ),
)

/** @returns {AuthUser|null} */
export function getUser() {
  return useAuthStore.getState().user
}

/**
 * Tương thích ngược: ~30 call site cũ gọi `getCurrentUser()`. Giữ tên hàm để
 * không phải sửa từng chỗ, nhưng implementation đã chuyển sang Zustand.
 *
 * @returns {AuthUser|null}
 */
export function getCurrentUser() {
  return getUser()
}

/**
 * @param {AuthUser|null} user
 */
export function setCurrentUser(user) {
  useAuthStore.getState().setUser(user)
}
