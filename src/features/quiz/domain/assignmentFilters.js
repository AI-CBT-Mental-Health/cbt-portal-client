/**
 * @file assignmentFilters — lọc & thống kê danh sách bài tập đã giao.
 *
 * Tách ra domain vì 2 chỗ cần cùng một cách tính: trang "Bài tập" (xem tất cả)
 * và Drawer hồ sơ bệnh nhân (chỉ 1 người). Viết trong component sẽ lặp lại
 * logic rồi lệch nhau theo thời gian.
 *
 * Pure module: không import React, không đọc localStorage.
 */

import { isSameCounselor } from '@/core/idBridge'

/** Trạng thái hiển thị sau khi quy về "còn hiệu lực" hay không. */
export function isOverdue(assignment, now = new Date()) {
  if (!assignment?.dueDate) return false
  if (assignment.status === 'completed') return false
  return new Date(assignment.dueDate) < now
}

/**
 * Trạng thái chuẩn hoá để hiển thị.
 *
 * Seed dùng `status: 'pending' | 'in_progress' | 'completed'` còn phần code mới
 * dùng `'assigned'`. Chuẩn hoá 1 chỗ để UI không phải nhớ 2 bộ tên.
 *
 * @param {object} assignment
 * @param {Date} [now]
 * @returns {'completed'|'overdue'|'in_progress'|'assigned'}
 */
export function effectiveStatus(assignment, now = new Date()) {
  if (assignment?.status === 'completed') return 'completed'
  if (isOverdue(assignment, now)) return 'overdue'
  if (assignment?.status === 'in_progress') return 'in_progress'
  return 'assigned'
}

/** @returns {{label: string, variant: string}} */
export function statusMeta(assignment, now = new Date()) {
  switch (effectiveStatus(assignment, now)) {
    case 'completed':
      return { label: 'Đã nộp', variant: 'success' }
    case 'overdue':
      return { label: 'Quá hạn', variant: 'danger' }
    case 'in_progress':
      return { label: 'Đang làm', variant: 'warning' }
    default:
      return { label: 'Chờ nộp', variant: 'info' }
  }
}

/**
 * Lọc danh sách assignment theo nhiều tiêu chí.
 *
 * @param {object[]} assignments
 * @param {object} [filters] - { status, clientId, courseId, therapistId, search, now }
 * @returns {object[]}
 */
export function filterAssignments(assignments, filters = {}) {
  const { status, clientId, courseId, therapistId, search, now = new Date() } = filters
  const q = search?.trim().toLowerCase()

  return (assignments || []).filter((a) => {
    if (therapistId && !isSameCounselor(a.therapistId, therapistId)) return false
    if (clientId && a.clientId !== clientId) return false
    if (courseId && a.courseId !== courseId) return false
    if (status && status !== 'all' && effectiveStatus(a, now) !== status) return false
    if (q) {
      const hay = `${a.title || ''} ${a.quizTitle || ''} ${a.clientName || ''}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
}

/**
 * Đếm số bài theo từng trạng thái — dùng cho badge trên bộ lọc.
 *
 * @param {object[]} assignments
 * @param {Date} [now]
 * @returns {Record<string, number>} khoá 'all' + 4 trạng thái
 */
export function countByStatus(assignments, now = new Date()) {
  const counts = { all: (assignments || []).length, completed: 0, overdue: 0, in_progress: 0, assigned: 0 }
  for (const a of assignments || []) {
    counts[effectiveStatus(a, now)] += 1
  }
  return counts
}

/**
 * Tổng hợp cho thẻ thống kê đầu trang.
 *
 * @param {object[]} assignments
 * @param {Date} [now]
 * @returns {{ total: number, completed: number, pending: number, overdue: number, avgScore: number|null }}
 */
export function summarize(assignments, now = new Date()) {
  const list = assignments || []
  const completed = list.filter((a) => effectiveStatus(a, now) === 'completed')
  const scores = completed
    .map((a) => Number(a.score))
    .filter((n) => Number.isFinite(n) && n > 0)

  return {
    total: list.length,
    completed: completed.length,
    pending: list.length - completed.length,
    overdue: countByStatus(list, now).overdue,
    avgScore: scores.length
      ? Math.round(scores.reduce((s, n) => s + n, 0) / scores.length)
      : null,
  }
}
