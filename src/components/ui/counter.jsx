import { useEffect, useRef, useState } from 'react'

import { cn } from '@/lib/utils'

/**
 * @file Counter — animated counter on scroll into view (legacy 573 pattern).
 * Dùng IntersectionObserver + requestAnimationFrame. NO framer-motion.
 *
 * @example
 *   <Counter target={10000} duration={2000} suffix="+" />
 */
export function Counter({
  target = 0,
  duration = 2000,
  prefix = '',
  suffix = '',
  decimals = 0,
  className,
  ...props
}) {
  const ref = useRef(null)
  const [value, setValue] = useState(0)
  const hasAnimated = useRef(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return undefined

    const animate = () => {
      const start = performance.now()
      const tick = (now) => {
        const elapsed = now - start
        const progress = Math.min(elapsed / duration, 1)
        // ease-out cubic
        const eased = 1 - Math.pow(1 - progress, 3)
        const current = eased * target
        setValue(decimals > 0 ? Number(current.toFixed(decimals)) : Math.floor(current))
        if (progress < 1) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasAnimated.current) {
            hasAnimated.current = true
            animate()
          }
        })
      },
      { threshold: 0.3 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [target, duration, decimals])

  const formatted = decimals > 0
    ? value.toFixed(decimals)
    : value.toLocaleString('vi-VN')

  return (
    <span ref={ref} className={cn('tabular-nums', className)} {...props}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  )
}
