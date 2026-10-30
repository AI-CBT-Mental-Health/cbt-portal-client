/**
 * Connection request status presentation + ordering. Pure so the page and the
 * row share one source of truth.
 */

export const PENDING_LIMIT = 3

/** Badge variants come from `components/ui/badge.jsx`. */
export const STATUS_META = {
  pending: { label: 'Đang chờ', variant: 'warning' },
  approved: { label: 'Đã được duyệt', variant: 'success' },
  awaiting_client: { label: 'Chờ bạn xác nhận', variant: 'info' },
  accepted: { label: 'Đã chấp nhận', variant: 'success' },
  declined: { label: 'Bị từ chối', variant: 'danger' },
  cancelled: { label: 'Đã huỷ', variant: 'outline' },
  terminated: { label: 'Đã ngắt kết nối', variant: 'outline' },
}

const STATUS_ORDER = {
  awaiting_client: 0,
  pending: 1,
  approved: 2,
  accepted: 3,
  declined: 4,
  cancelled: 5,
  terminated: 6,
}

const CLOSED = ['declined', 'cancelled', 'terminated']

/**
 * Needs-the-client first, then waiting, then active, then closed. Newest first
 * inside each group. Returns a new array.
 * @param {Array<{status?: string, createdAt?: string}>} requests
 */
export function sortRequests(requests) {
  return [...requests].sort((a, b) => {
    const oa = STATUS_ORDER[a?.status] ?? 99
    const ob = STATUS_ORDER[b?.status] ?? 99
    if (oa !== ob) return oa - ob
    return new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0)
  })
}

/** @param {Array<{status?: string}>} requests */
export function summarizeRequests(requests) {
  const count = (pred) => requests.filter((r) => pred(r?.status)).length
  return {
    awaiting: count((s) => s === 'awaiting_client'),
    active: count((s) => s === 'accepted' || s === 'approved'),
    closed: count((s) => CLOSED.includes(s)),
  }
}
