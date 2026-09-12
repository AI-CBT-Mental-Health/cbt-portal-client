import { create } from 'zustand'

/**
 * Toast store - global client state cho notification đơn giản.
 * Ở giai đoạn setup chỉ cần primitive; sau này có thể thay bằng shadcn toast.
 *
 * @typedef {{id: number, type: 'success'|'error'|'info', message: string}} Toast
 */

let nextId = 0

export const useToastStore = create((set, get) => ({
  toasts: /** @type {Toast[]} */ ([]),

  push: (type, message) => {
    const id = ++nextId
    set({ toasts: [...get().toasts, { id, type, message }] })
    // Auto-dismiss sau 4s
    setTimeout(() => {
      set({ toasts: get().toasts.filter((t) => t.id !== id) })
    }, 4000)
  },

  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}))

export const toast = {
  success: (msg) => useToastStore.getState().push('success', msg),
  error: (msg) => useToastStore.getState().push('error', msg),
  info: (msg) => useToastStore.getState().push('info', msg),
}
