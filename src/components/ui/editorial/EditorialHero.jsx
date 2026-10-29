import { useInRouterContext, Link } from 'react-router-dom'

import { cn } from '@/lib/utils'

/**
 * @file EditorialHero — page header dùng chung cho mọi trang role.
 *
 * Apple-style hierarchy: một tiêu đề rõ ràng (h1, tracking âm, text-balance),
 * một dòng mô tả, tối đa một hành động chính. Từ nhấn (`em`) chỉ đổi sang màu
 * thương hiệu đặc (gradient chữ trên nền sage không đạt tương phản AA).
 *
 * CTA dùng <Link> khi nằm trong Router (điều hướng SPA, không tải lại trang)
 * và rơi về <a> khi render ngoài Router (vd. test render tĩnh).
 *
 * @example
 *   <EditorialHero
 *     title="Đường đi"
 *     em="của bạn"
 *     description="Số đo cảm xúc hôm nay."
 *     cta={{ label: 'Mở lịch hẹn', href: '/therapist/schedule' }}
 *   />
 */
export function EditorialHero({
  eyebrow,
  title,
  em, // từ nhấn đặt cuối title
  description,
  cta, // { label, href }
  className,
  ...props
}) {
  const inRouter = useInRouterContext()
  const ctaClass =
    'group mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-600 px-5 text-sm font-semibold text-white shadow-glow-brand transition-[transform,background-color,box-shadow] duration-150 hover:bg-brand-700 active:scale-[0.97]'
  const ctaContent = (
    <>
      {cta?.label}
      <svg
        className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 12h14" />
        <path d="m12 5 7 7-7 7" />
      </svg>
    </>
  )

  return (
    <section className={cn('ed-rise mx-auto max-w-4xl', className)} {...props}>
      {eyebrow && <div className="mb-2 text-sm font-semibold text-brand-700">{eyebrow}</div>}

      <h1 className="text-balance text-3xl font-bold leading-[1.1] tracking-[-0.025em] text-slate-900 sm:text-4xl">
        {title}
        {em && (
          <>
            {' '}
            <em className="not-italic text-brand-600">{em}</em>
          </>
        )}
      </h1>

      {description && (
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600">{description}</p>
      )}

      {cta?.href &&
        (inRouter ? (
          <Link to={cta.href} className={ctaClass}>
            {ctaContent}
          </Link>
        ) : (
          <a href={cta.href} className={ctaClass}>
            {ctaContent}
          </a>
        ))}
    </section>
  )
}
