/**
 * @file Re-exports public/js/ui/format.js (legacy helper) dưới namespace chuẩn.
 * Dùng cho mọi component mới thay vì window.CBTui trực tiếp.
 *
 * Format helpers ban đầu nằm trong HTML (`/js/ui/format.js`). Khi migrate sang
 * React, ta wrap lại để type JSDoc rõ ràng + tree-shaking friendly.
 */
import { notify } from '@/components/ui/notify'

export function formatVND(value) {
  if (value == null) return '—'
  try {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(value)
  } catch {
    return `${value} ₫`
  }
}

export function formatDate(input, opts) {
  if (!input) return '—'
  const d = typeof input === 'string' || typeof input === 'number' ? new Date(input) : input
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat(
    'vi-VN',
    opts || { day: '2-digit', month: '2-digit', year: 'numeric' },
  ).format(d)
}

export function formatDateTime(input) {
  return formatDate(input, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function relativeTime(input) {
  if (!input) return ''
  const d = typeof input === 'string' || typeof input === 'number' ? new Date(input) : input
  const diffMs = Date.now() - d.getTime()
  const sec = Math.round(diffMs / 1000)
  if (sec < 60) return `${sec} giây trước`
  const min = Math.round(sec / 60)
  if (min < 60) return `${min} phút trước`
  const hr = Math.round(min / 60)
  if (hr < 24) return `${hr} giờ trước`
  const day = Math.round(hr / 24)
  if (day < 30) return `${day} ngày trước`
  return formatDate(d)
}

const SEVERITY_COLORS = {
  none: '#10b981',
  mild: '#3b82f6',
  moderate: '#eab308',
  // 2 khoá cùng nghĩa: dữ liệu JSON (`clients.json`) dùng gạch ngang, module
  // scoring dùng gạch dưới. Trước đó chỉ có 1 khoá nên `severityColor('moderately-severe')`
  // rơi về màu xám và các so sánh `severity === 'moderately_severe'` luôn false
  // → âm thầm bỏ qua mức độ nặng của bệnh nhân.
  moderately_severe: '#f97316',
  'moderately-severe': '#f97316',
  severe: '#ef4444',
}
export function severityColor(level) {
  return SEVERITY_COLORS[level] || '#64748b'
}

const SEVERITY_LABELS = {
  none: 'Không',
  minimal: 'Không đáng kể',
  mild: 'Nhẹ',
  moderate: 'Trung bình',
  moderately_severe: 'TB nặng',
  'moderately-severe': 'TB nặng',
  severe: 'Nặng',
  // Bệnh nhân chưa có bản nháp 5P → `normalizeSeverity()` trả `'unknown'`.
  // Thiếu khoá này thì danh sách hiện đúng chuỗi tiếng Anh "unknown" giữa
  // nhãn tiếng Việt.
  unknown: 'Chưa rõ',
}
export function severityLabel(level) {
  return SEVERITY_LABELS[level] || level || '—'
}

const PALETTE = ['#a855f7', '#ec4899', '#3b82f6', '#10b981', '#f97316', '#eab308', '#ef4444']
export function avatarColor(name = '') {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0
  return PALETTE[Math.abs(hash) % PALETTE.length]
}

export function avatarInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

// Re-export toast helpers for convenience (đã chuyển sang notify/SweetAlert2)
export const toast = {
  success: (msg) => notify.success(msg),
  error: (msg) => notify.error(msg),
  info: (msg) => notify.info(msg),
}
