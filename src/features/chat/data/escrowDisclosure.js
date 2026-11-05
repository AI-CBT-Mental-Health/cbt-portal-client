/**
 * @file escrowDisclosure — hook + hằng số cho công bố giám sát (escrow).
 *
 * Tách khỏi `EscrowDisclosureGate.jsx` vì 2 lý do:
 * - `react-refresh/only-export-components`: file component chỉ export component.
 * - `react-hooks/set-state-in-effect`: trạng thái được set trong effect → dùng
 *   setState trong callback bất đồng bộ (không setState đồng bộ trong thân
 *   effect) để không gây cascading render.
 *
 * Không dùng `useQuery`/`useMutation` của react-query: hook này được render
 * trong `ChatThread`, nơi không bảo đảm có `QueryClientProvider` (các màn
 * hình chat render trong test không bọc provider).
 *
 * @see features/chat/ui/EscrowDisclosureGate.jsx
 */
import { useEffect, useState } from 'react'

import { apiFetch } from '@/core/http/httpClient'

/** Nội dung công bố — dùng chính xác theo quyết định sản phẩm. */
export const ESCROW_DISCLOSURE_TEXT =
  'Tin nhắn của bạn được mã hoá đầu-cuối. Để bảo đảm an toàn và chất lượng điều trị, giám sát viên được phân công có thể xem nội dung cuộc trò chuyện; mọi lần truy cập đều được ghi nhận ký.'

/**
 * @typedef {Object} EscrowDisclosureState
 * @property {boolean} accepted
 * @property {string|null} acceptedAt
 */

/**
 * Đọc + ghi nhận trạng thái công bố của chính người dùng.
 *
 * @param {boolean} enabled — bật/tắt việc fetch (ví dụ khi chưa đăng nhập).
 * @returns {{state: EscrowDisclosureState|null, isLoading: boolean, error: string|null, accepting: boolean, accept: () => Promise<boolean>}}
 */
export function useEscrowDisclosure(enabled) {
  const [state, setState] = useState(/** @type {EscrowDisclosureState|null} */ (null))
  const [error, setError] = useState(/** @type {string|null} */ (null))
  const [accepting, setAccepting] = useState(false)

  useEffect(() => {
    if (!enabled) return undefined
    let cancelled = false
    apiFetch('/account/escrow-disclosure', { method: 'GET' })
      .then((data) => {
        if (cancelled) return
        setState({
          accepted: Boolean(data?.accepted),
          acceptedAt: data?.acceptedAt ?? null,
        })
      })
      .catch(() => {
        if (cancelled) return
        // Lỗi đọc trạng thái → coi như CHƯA chấp nhận để fail-closed.
        setState({ accepted: false, acceptedAt: null })
        setError('Không tải được trạng thái thông báo giám sát')
      })
    return () => {
      cancelled = true
    }
  }, [enabled])

  /**
   * Ghi nhận user chấp nhận công bố.
   *
   * @returns {Promise<boolean>} `true` nếu lưu thành công.
   */
  async function accept() {
    setAccepting(true)
    setError(null)
    try {
      const data = await apiFetch('/account/escrow-disclosure', { method: 'POST' })
      setState({ accepted: true, acceptedAt: data?.acceptedAt ?? null })
      return true
    } catch (e) {
      setError(e?.message || 'Không lưu được xác nhận. Vui lòng thử lại.')
      return false
    } finally {
      setAccepting(false)
    }
  }

  return {
    state,
    isLoading: enabled && state === null,
    error,
    accepting,
    accept,
  }
}
