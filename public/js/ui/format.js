/**
 * @file UI helpers — render counselor card, format tiền VND, format date.
 */
(function (global) {
  'use strict'

  function formatVND(amount) {
    if (!amount) return '0 đ'
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(amount)
  }

  function formatDate(iso) {
    if (!iso) return ''
    const d = new Date(iso)
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
  }

  function formatDateTime(iso) {
    if (!iso) return ''
    const d = new Date(iso)
    return d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  }

  function relativeTime(iso) {
    if (!iso) return ''
    const d = new Date(iso)
    const diffMs = Date.now() - d.getTime()
    const diffDay = Math.floor(diffMs / 86400000)
    if (diffDay === 0) return 'Hôm nay'
    if (diffDay === 1) return 'Hôm qua'
    if (diffDay < 7) return `${diffDay} ngày trước`
    if (diffDay < 30) return `${Math.floor(diffDay / 7)} tuần trước`
    return formatDate(iso)
  }

  function severityColor(level) {
    return {
      none: '#10b981',
      mild: '#84cc16',
      moderate: '#f59e0b',
      'moderately-severe': '#f97316',
      severe: '#ef4444',
    }[level] || '#6b7280'
  }

  function severityLabel(level) {
    return {
      none: 'Tối thiểu',
      mild: 'Nhẹ',
      moderate: 'Trung bình',
      'moderately-severe': 'Trung bình nặng',
      severe: 'Nặng',
    }[level] || '—'
  }

  function escapeHtml(text) {
    if (text == null) return ''
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
  }

  function avatar(name) {
    if (!name) return '?'
    return name.split(' ').slice(-2).map((p) => p[0]).join('').toUpperCase()
  }

  global.CBTui = { formatVND, formatDate, formatDateTime, relativeTime, severityColor, severityLabel, escapeHtml, avatar }
})(window)
