import { ArrowRight } from 'lucide-react'
import { Link, useInRouterContext } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * @file EditorialHero — large-title header dùng chung cho mọi trang role.
 *
 * Cùng hệ chữ với `ClientPageHeader` (iOS "large title"): một tiêu đề đậm
 * 36-48px tracking âm, một câu mô tả 18px, tối đa một hành động chính. Từ nhấn
 * (`em`) chỉ đổi sang màu thương hiệu đặc (gradient chữ không đạt AA).
 *
 * `cta` là shadcn `Button` (`asChild`) bọc `<Link>` khi nằm trong Router và
 * `<a>` khi render ngoài Router (vd. test render tĩnh).
 * `actions` (slot) dùng khi trang cần nút thao tác thật (mở dialog, xuất file).
 *
 * @example
 *   <EditorialHero
 *     title="Hôm nay"
 *     description="Ba buổi hẹn và một cảnh báo cần xem."
 *     cta={{ label: 'Mở lịch hẹn', href: '/therapist/schedule' }}
 *   />
 */
export function EditorialHero({
  eyebrow,
  title,
  em, // từ nhấn đặt cuối title
  description,
  cta, // { label, href }
  actions,
  className,
  ...props
}) {
  const inRouter = useInRouterContext()
  const ctaContent = (
    <>
      {cta?.label}
      <ArrowRight aria-hidden="true" />
    </>
  )

  return (
    <section className={cn('ed-rise mx-auto w-full max-w-4xl', className)} {...props}>
      {eyebrow && <div className="mb-2 text-sm font-semibold text-brand-700">{eyebrow}</div>}

      <h1 className="text-balance text-2xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-3xl">
        {title}
        {em && (
          <>
            {' '}
            <em className="not-italic text-brand-600">{em}</em>
          </>
        )}
      </h1>

      {description && (
        <p className="mt-2 max-w-2xl text-pretty text-base leading-relaxed text-slate-600">
          {description}
        </p>
      )}

      {(cta?.href || actions) && (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {cta?.href && (
            <Button asChild variant="brand" className="rounded-full">
              {inRouter ? (
                <Link to={cta.href}>{ctaContent}</Link>
              ) : (
                <a href={cta.href}>{ctaContent}</a>
              )}
            </Button>
          )}
          {actions}
        </div>
      )}
    </section>
  )
}
