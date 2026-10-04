import { create } from 'zustand'

import {
  clearScheduleOverlay,
  createScheduleSession,
  getSchedule,
  removeScheduleSession,
  updateScheduleSession,
} from '@/data/mockSchedule'

/**
 * @file Schedule store — Zustand wrapper quanh mockSchedule (overlay localStorage).
 *
 * - `seed`: dữ liệu gốc từ `useSchedule()` (schedule.json)
 * - `sessions`: seed đã hợp nhất với overlay, luôn là mảng mới
 * - `setSeed(seed)`: nạp seed, hợp nhất lại (gọi khi query trả về)
 * - `create(draft)`, `update(id, patch)`, `remove(id)`: mutation + ghi overlay
 * - `reset()`: xoá overlay, quay về seed gốc
 */

export const useScheduleStore = create((set, get) => ({
  seed: null,
  sessions: [],

  /** Nạp seed gốc rồi hợp nhất overlay hiện có. */
  setSeed(seed) {
    if (!seed) return
    set({ seed, sessions: getSchedule(seed).sessions })
  },

  create(draft) {
    const session = createScheduleSession(draft)
    set({ sessions: getSchedule(get().seed).sessions })
    return session
  },

  update(id, patch) {
    const base = get().sessions.find((s) => s.id === id)
    const updated = updateScheduleSession(id, patch, base)
    set({ sessions: getSchedule(get().seed).sessions })
    return updated
  },

  remove(id) {
    removeScheduleSession(id, get().seed?.sessions || [])
    set({ sessions: getSchedule(get().seed).sessions })
  },

  reset() {
    clearScheduleOverlay()
    set({ sessions: getSchedule(get().seed).sessions })
  },
}))
