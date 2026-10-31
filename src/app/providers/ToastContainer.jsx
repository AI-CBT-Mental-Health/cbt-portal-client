import { useToastStore } from './toastStore'

import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

/**
 * Container render toast. Đặt ở root của App.
 *
 * Mỗi toast là `Button` (không phải `<div>`) để:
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
        <Button
          key={t.id}
          variant="ghost"
          aria-label={`Dismiss ${t.type}: ${t.message}`}
          className={cn(
            'pointer-events-auto h-auto w-full justify-start rounded-md border p-4 text-left text-sm font-normal shadow-md',
            t.type === 'success' && 'border-green-500 bg-green-50 text-green-900 hover:bg-green-50',
            t.type === 'error' && 'border-red-500 bg-red-50 text-red-900 hover:bg-red-50',
            t.type === 'info' &&
              'bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface)]',
          )}
          onClick={() => dismiss(t.id)}
        >
          {t.message}
        </Button>
      ))}
    </div>
  )
}
