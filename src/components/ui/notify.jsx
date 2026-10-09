import { toast } from 'sonner'

/**
 * @file Toast wrapper — re-export `sonner` với API tiếng Việt + pattern phổ biến.
 *
 * - `notify.success(msg)` — thông báo thành công
 * - `notify.error(msg)` — lỗi
 * - `notify.info(msg)` — thông tin
 * - `notify.warning(msg)` — cảnh báo
 * - `notify.promise(promise, {loading, success, error})` — promise state
 *
 * @example
 *   import { notify } from '@/components/ui/notify'
 *   notify.success('Đã lưu')
 *
 *   const data = await notify.promise(api.submit(), {
 *     loading: 'Đang gửi...',
 *     success: 'Đã gửi thành công',
 *     error: 'Gửi thất bại',
 *   })
 */

const baseStyle = {
  // Tùy biến nhỏ để đồng bộ design system; vẫn dùng sonner làm engine.
  className: 'cbt-toast',
}

export const notify = {
  success(message, opts = {}) {
    return toast.success(message, { ...baseStyle, ...opts })
  },
  error(message, opts = {}) {
    return toast.error(message, { ...baseStyle, ...opts })
  },
  info(message, opts = {}) {
    return toast(message, { ...baseStyle, ...opts })
  },
  warning(message, opts = {}) {
    return toast.warning(message, { ...baseStyle, ...opts })
  },
  promise(promise, messages) {
    return toast.promise(promise, { ...baseStyle, ...messages })
  },
  dismiss(id) {
    return toast.dismiss(id)
  },
}
