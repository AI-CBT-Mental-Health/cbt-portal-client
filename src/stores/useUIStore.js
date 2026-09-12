/**
 * @file UI store: state phía client không liên quan đến auth/data.
 * Ví dụ: sidebar collapse, theme.
 */
import { create } from 'zustand'

export const useUIStore = create((set) => ({
  sidebarOpen: true,
  theme: 'light',

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setTheme: (theme) => set({ theme }),
}))
