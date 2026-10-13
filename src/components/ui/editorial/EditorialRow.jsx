import { cn } from '@/lib/utils'

/**
 * @file EditorialRow — atom row cho editorial list.
 *
 * Dùng bên trong `<EditorialRowList>` (hoặc đứng riêng). Row editorial chỉ là
 * một dải ngang với border-b + padding vừa đủ (py-4/5/6 tuỳ size).
 *
 * Khác với `<Card interactive>` ở chỗ: KHÔNG box, KHÔNG shadow, KHÔNG hover-lift.
 * Chỉ `hover:border-brand-400` khi interactive=true để feedback ngầm.
 *
 * @example
 *   <EditorialRow interactive size="md">
 *     <div>Tên khách hàng</div>
 *     <div>Right meta</div>
 *   </EditorialRow>
 */
export function EditorialRow({
  size = 'md',
  interactive = false,
  divider = 'auto', // 'auto' | 'none'
  animationDelay,
  children,
  className,
  ...props
}) {
  const padding =
    size === 'sm' ? 'py-3' : size === 'lg' ? 'py-6' : 'py-5'

  const border = divider === 'none' ? '' : 'border-b border-slate-200'

  return (
    <div
      className={cn(
        border,
        padding,
        interactive &&
          'group transition hover:border-brand-400',
        className,
      )}
      style={
        animationDelay != null ? { animationDelay: `${animationDelay}ms` } : undefined
      }
      {...props}
    >
      {children}
    </div>
  )
}
