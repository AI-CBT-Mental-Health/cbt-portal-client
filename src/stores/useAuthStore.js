/**
 * @file Auth store (Zustand). Lưu `user` + `token` vào localStorage qua `persist`.
 *
 * Lifecycle:
 * - Persist rehydrate chạy BẤT ĐỒNG BỘ khi mount.
 * - Dùng `useIsHydrating()` (derived từ `useAuthStore.persist.hasHydrated()`)
 *   thay vì `isHydrating` state — tránh persist field tạm + race condition.
 * - `RoleGuard` / `AppShell` dùng `useIsHydrating()` để chờ trước khi redirect.
 * - Token được `httpClient` đọc qua `useAuthStore.getState().token` ở request interceptor.
 */
import { useSyncExternalStore } from 'react'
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

      setSession: ({ user, token }) => set({ user, token }),
      setUser: (user) => set({ user }),
      logout: () => set({ user: null, token: null }),
    }),
    {
      name: 'cbt-portal-auth',
      // CHỈ persist user + token; isHydrating là derived, không persist.
      partialize: (state) => ({ user: state.user, token: state.token }),
    },
  ),
)

/**
 * Derived flag: `true` trước khi persist rehydrate xong, `false` sau đó.
 *
 * Implementation dùng `useSyncExternalStore` để subscribe với hydration state
 * (Zustand 5 expose `useAuthStore.persist.hasHydrated()` + `persist.onFinishHydration()`).
 * Khi hydration kết thúc, store sẽ notify subscriber → component re-render.
 *
 * @returns {boolean} true nếu đang rehydrate, false nếu xong.
 */
export function useIsHydrating() {
  return useSyncExternalStore(
    (cb) => useAuthStore.persist.onFinishHydration(cb),
    () => !useAuthStore.persist.hasHydrated(),
    () => true, // SSR snapshot — mặc định true (đang chờ)
  )
}
