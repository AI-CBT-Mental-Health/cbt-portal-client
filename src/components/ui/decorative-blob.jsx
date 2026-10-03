import { cn } from '@/lib/utils'

/**
 * @file DecorativeBlob — floating gradient blob thay thế PNG decorations
 * (banner-left-dec, testimonials-left-dec, footer-left-dec, v.v.).
 * Sử dụng `cbt-decorative-blob` class từ index.css + animate-float utility.
 *
 * @example
 *   <div className="relative">
 *     <DecorativeBlob color="primary" size="lg" position="top-right" />
 *     <DecorativeBlob color="secondary" size="md" position="bottom-left" opacity={0.3} />
 *     <Content />
 *   </div>
 */
export function DecorativeBlob({
  color = 'primary',
  size = 'lg',
  position = 'top-right',
  opacity = 0.3,
  className,
  ...props
}) {
  return (
    <div
      className={cn(
        'cbt-decorative-blob animate-float pointer-events-none',
        className,
      )}
      data-color={color}
      data-size={size}
      data-position={position}
      style={{ opacity }}
      aria-hidden="true"
      {...props}
    />
  )
}
