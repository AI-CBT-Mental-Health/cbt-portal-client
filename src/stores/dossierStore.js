import { create } from 'zustand'

/**
 * @file useDossierStore — lưu clientId cần mở hồ sơ (Drawer) từ context khác.
 *
 * Flow: counselor đang ở `/therapist/chat` (split-view) bấm icon "Mở hồ sơ
 * bệnh nhân" trên header → set `openClientId` + navigate về `/therapist/clients`.
 * `TherapistClientsPage` lúc mount đọc `openClientId` → set state nội bộ
 * `selectedId` → `ClientDossierDrawer` mở. Sau khi mở xong, page gọi `clear()`
 * để tránh lần sau vào `/therapist/clients` lại tự mở nhầm.
 *
 * Không persist: reload trang sẽ reset — đúng nguyên tắc UX của
 * `useActiveThreadStore` (luôn rõ ràng counselor đang ở context nào).
 *
 * @typedef {Object} DossierState
 * @property {string|null} openClientId - ID client cần mở hồ sơ (1 lần)
 */

export const useDossierStore = create()((set) => ({
  /** @type {string|null} */
  openClientId: null,

  /**
   * Yêu cầu mở hồ sơ của 1 client. Idempotent nếu trùng clientId.
   * @param {string|null} clientId
   */
  setOpenClient: (clientId) => set({ openClientId: clientId || null }),

  /** Xoá yêu cầu — gọi sau khi drawer đã mở. */
  clear: () => set({ openClientId: null }),
}))

/** @returns {string|null} */
export function getOpenClientId() {
  return useDossierStore.getState().openClientId
}