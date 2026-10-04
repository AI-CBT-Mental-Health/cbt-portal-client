import { create } from 'zustand'

import { cloneCurriculum, getMyCourses, removeMyCourse } from '@/data/mockMyCourses'

/**
 * @file My Courses store — Zustand wrapper quanh mockMyCourses (localStorage).
 *
 * - `myCourses`: list curriculum user đã clone
 * - `clone(source)`: clone từ Library
 * - `remove(id)`: xóa my course
 * - `refresh()`: đọc lại từ localStorage (sau khi mutation từ nơi khác)
 */

export const useMyCoursesStore = create((set, get) => ({
  myCourses: getMyCourses(),
  clone(source) {
    const cloned = cloneCurriculum(source)
    set({ myCourses: [cloned, ...get().myCourses] })
    return cloned
  },
  remove(id) {
    removeMyCourse(id)
    set({ myCourses: get().myCourses.filter((c) => c.id !== id) })
  },
  refresh() {
    set({ myCourses: getMyCourses() })
  },
}))