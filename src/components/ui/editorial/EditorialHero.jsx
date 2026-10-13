import { cn } from '@/lib/utils'

/**
 * @file EditorialHero — header pattern theo editorial /client dashboard:
 *   - `ed-rise` entrance animation
 *   - eyebrow uppercase tracking-[0.18em] text-slate-500 (kèm hairline `--`)
 *   - serif h1 44px tracking-[-0.02em]
 *   - emphasis word (optional) gradient italic via <em>
 *   - description dưới title (text-slate-600)
 *   - CTA inline-link underline (stroke-only SVG arrow)
 *
 * Triết lý: page hero KHÔNG dùng gradient panel hay DecorativeBlob — đó là
 * pattern marketing cũ. Editorial dùng serif headline thuần, gradient chỉ
 * áp dụng cho 1 từ emphasis qua `bg-clip-text`.
 *
 * @example
 *   <EditorialHero
 *     eyebrow="Một."
 *     title="Đường đi"
 *     em="của bạn"
 *     description="Số đo cảm xúc hôm nay."
 *     cta={{ label: 'Hôm nay →', href: '/therapist/dashboard' }}
 *   />
 */
export function EditorialHero({
  eyebrow,
  title,
  em, // emphasis word đặt cuối title, gradient italic
  description,
  cta, // { label, href }
  className,
  ...props
}) {
  return (
    <section
      className={cn('ed-rise mx-auto max-w-4xl', className)}
      {...props}
    >
      {eyebrow && (
        <div className="mb-3 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
          <span aria-hidden="true" className="h-px w-6 bg-slate-400" />
          <span>{eyebrow}</span>
        </div>
      )}

      <h1
        className="text-[44px] font-medium leading-[1.05] tracking-[-0.02em] text-slate-900"
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        {title}
        {em && (
          <>
            {' '}
            <em className="bg-gradient-to-r from-brand-700 to-emerald-700 bg-clip-text italic text-transparent">
              {em}
            </em>
          </>
        )}
        {em && '.'}
      </h1>

      {description && (
        <p className="mt-4 text-[15px] leading-relaxed text-slate-600">
          {description}
        </p>
      )}

      {cta?.href && (
        <a
          href={cta.href}
          className="group mt-6 inline-flex items-center gap-2 border-b-2 border-slate-900 pb-0.5 text-[15px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
        >
          {cta.label}
          <svg
            className="h-4 w-4 transition group-hover:translate-x-0.5"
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
        </a>
      )}
    </section>
  )
}
