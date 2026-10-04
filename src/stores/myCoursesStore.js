import { create } from 'zustand'

import {
  cloneCurriculum,
  getMyCourses,
  removeMyCourse,
  saveMyCourse,
  updateMyCourse,
} from '@/data/mockMyCourses'

/**
 * @file My Courses store — Zustand wrapper quanh mockMyCourses (localStorage).
 *
 * - `myCourses`: list curriculum user đã clone / tự tạo
 * - `clone(source)`: clone từ Library
 * - `add(draft)`: publish curriculum mới từ Builder (bug P0: trước đây mất data)
 * - `update(id, patch)`: sửa my course đã có
 * - `remove(id)`: xóa my course
 * - `refresh()`: đọc lại từ localStorage (sau khi mutation từ nơi khác)
 */

export const useMyCoursesStore = create((set, get) => ({
  myCourses: getMyCourses(),
  /**
   * @param {object} source - curriculum từ Library
   * @returns {{ course: object, fileClone: Promise<{cloned: number, failed: number}> }}
   */
  clone(source) {
    const { course, fileClone } = cloneCurriculum(source)
    set({ myCourses: [course, ...get().myCourses] })
    return { course, fileClone }
  },
  add(draft) {
    const saved = saveMyCourse(draft)
    set({ myCourses: [saved, ...get().myCourses] })
    return saved
  },
  update(id, patch) {
    const updated = updateMyCourse(id, patch)
    if (updated) {
      set({ myCourses: get().myCourses.map((c) => (c.id === id ? updated : c)) })
    }
    return updated
  },
  remove(id) {
    removeMyCourse(id)
    set({ myCourses: get().myCourses.filter((c) => c.id !== id) })
  },
  refresh() {
    set({ myCourses: getMyCourses() })
  },
}))