import { useToastStore } from './toastStore'

import { cn } from '@/lib/utils'

/**
 * Container render toast. Đặt ở root của App.
 *
 * Mỗi toast là `<button>` (không phải `<div>`) để:
 * - Đáp ứng rule jsx-a11y/click-events-have-key-events (button có keyboard handling mặc định).
 * - Đúng semantic: dismiss là một action → dùng button, không phải div.
 * - Auto có role="button" + tabindex + Enter/Space listener từ browser.
 */
export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts)
  const dismiss = useToastStore((s) => s.dismiss)

  if (!toasts.length) return null

  return (
    <div className="pointer-events-none fixed top-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2">
      {toasts.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-label={`Dismiss ${t.type}: ${t.message}`}
          className={cn(
            'pointer-events-auto rounded-md border p-4 text-left text-sm shadow-md',
            t.type === 'success' && 'border-green-500 bg-green-50 text-green-900',
            t.type === 'error' && 'border-red-500 bg-red-50 text-red-900',
            t.type === 'info' && 'bg-[var(--color-surface)] text-[var(--color-text)]',
          )}
          onClick={() => dismiss(t.id)}
        >
          {t.message}
        </button>
      ))}
    </div>
  )
}
