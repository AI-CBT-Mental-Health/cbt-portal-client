/**
 * @file Drawer — panel trượt từ phải, nền tối mờ phía sau.
 *
 * Dùng cho kiểu "bấm vào 1 dòng trong danh sách → xem chi tiết mà không mất
 * ngữ cảnh danh sách". Khác `Card` modal: giữ được vị trí scroll của danh
 * sách phía sau, và đóng được bằng Esc / click nền / nút X.
 *
 * Pure presentational: không biết gì về dữ liệu, chỉ nhận `open` + `onClose`.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {function} props.onClose
 * @param {string} [props.title] - tiêu đề header
 * @param {string} [props.description] - dòng phụ dưới tiêu đề
 * @param {import('react').ReactNode} [props.headerExtra] - phần bên phải header
 * @param {import('react').ReactNode} [props.footer] - thanh hành động dính đáy
 * @param {string} [props.width] - class width, mặc định 'max-w-xl'
 */

import { X } from 'lucide-react'
import { useEffect } from 'react'

import { Button } from './button'

import { cn } from '@/lib/utils'

export function Drawer({
  open,
  onClose,
  title,
  description,
  headerExtra,
  footer,
  children,
  width = 'max-w-xl',
  className,
}) {
  // Escape đóng drawer + khoá scroll nền. Chỉ gắn listener khi đang mở để
  // không đóng góp callback thừa cho mọi Drawer trên trang.
  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKeyDown)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/*
        Lớp phủ nền dùng <button> thật thay vì <div onClick>: ESLint a11y chấp
        nhận, và bàn phím (Enter/Space) đóng được drawer — trước đây chỉ chuột
        mới đóng, người dùng bàn phím bị kẹt trong drawer.
      */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng"
        className="absolute inset-0 cursor-default bg-black/40 backdrop-blur-[2px]"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : 'Chi tiết'}
        className={cn(
          'relative flex h-full w-full flex-col bg-white shadow-2xl',
          'animate-drawer-in',
          width,
          className,
        )}
      >
        {(title || description || headerExtra) && (
          <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border)] p-5">
            <div className="min-w-0 flex-1">
              {title && <h2 className="truncate text-lg font-bold text-[var(--color-text)]">{title}</h2>}
              {description && (
                <p className="mt-0.5 text-xs text-[var(--color-muted)]">{description}</p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {headerExtra}
              <Button variant="ghost" size="icon" onClick={onClose} aria-label="Đóng">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5">{children}</div>

        {footer && (
          <div className="border-t border-[var(--color-border)] bg-[var(--color-surface-2)] p-4">
            {footer}
          </div>
        )}
      </aside>
    </div>
  )
}
