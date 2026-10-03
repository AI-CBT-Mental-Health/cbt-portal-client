import { cn } from '@/lib/utils'

/**
 * @file GradientText — wrapper component áp dụng brand gradient text fill.
 *
 * @example
 *   <GradientText as="h1" className="text-4xl font-black">CBT Portal</GradientText>
 *   <GradientText variant="glass">12,000+ người dùng</GradientText>
 */
export function GradientText({
  as: Component = 'span',
  variant = 'eduwell',
  className,
  children,
  ...props
}) {
  return (
    <Component
      className={cn(
        variant === 'glass' ? 'text-glass' : 'text-eduwell',
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  )
}
