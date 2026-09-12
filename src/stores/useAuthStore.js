/**
 * @file Auth store (Zustand). Lưu `user` + `token` vào localStorage qua `persist`.
 *
 * Lifecycle:
 * - `isHydrating=true` ban đầu, chuyển `false` sau khi persist rehydrate xong.
 * - `RoleGuard` / `AppShell` dùng `isHydrating` để chờ trước khi redirect.
 * - Token được `httpClient` đọc qua `useAuthStore.getState().token` ở request interceptor.
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/**
 * @typedef {Object} AuthUser
 * @property {string} id
 * @property {string} email
 * @property {string} fullName
 * @property {'user'|'therapist'} role
 */

export const useAuthStore = create(
  persist(
    (set) => ({
      /** @type {AuthUser|null} */
      user: null,
      /** @type {string|null} */
      token: null,
      isHydrating: true,

      setSession: ({ user, token }) => set({ user, token, isHydrating: false }),
      setUser: (user) => set({ user }),
      setHydrated: () => set({ isHydrating: false }),
      logout: () => set({ user: null, token: null }),
    }),
    {
      name: 'cbt-portal-auth',
      // Sau khi rehydrate xong thì tắt cờ isHydrating
      onRehydrateStorage: () => (state) => {
        state?.setHydrated()
      },
    },
  ),
)
