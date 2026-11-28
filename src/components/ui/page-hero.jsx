import { cn } from '@/lib/utils'

/**
 * @file PageHero — hero block shared by the public pages (about, counselors,
 * articles, contact) so they read as one family with the landing page.
 *
 * Same hierarchy as the landing hero: sentence-case brand eyebrow, one bold h1
 * with negative tracking, solid-colour accent word, one lead paragraph.
 * `aside` is an optional right column (a stat, a link) shown from `lg` up.
 *
 * @example
 *   <PageHero id="articles-title" eyebrow="Thư viện" title="Đọc &" em="áp dụng." />
 */
export function PageHero({ id, eyebrow, title, em, description, aside, className }) {
  return (
    <section aria-labelledby={id} className={cn('bg-white', className)}>
      <div
        className={cn(
          'care-container pb-10 pt-10 lg:pb-12 lg:pt-12',
          aside && 'grid gap-10 lg:grid-cols-12 lg:items-end',
        )}
      >
        <div className={cn('animate-fade-in-up', aside ? 'lg:col-span-8' : 'max-w-3xl')}>
          {eyebrow && <p className="text-sm font-semibold text-brand-700">{eyebrow}</p>}
          <h1
            id={id}
            className="mt-3 max-w-4xl text-balance text-[length:clamp(2rem,3.2vw,2.75rem)] font-semibold leading-[1.16] tracking-[-0.025em] text-slate-900"
          >
            {title}
            {em && (
              <>
                {' '}
                <em className="not-italic text-brand-600">{em}</em>
              </>
            )}
          </h1>
          {description && (
            <p className="mt-5 max-w-2xl text-[1.0625rem] leading-8 text-slate-600">{description}</p>
          )}
        </div>

        {aside && (
          <div
            className="animate-fade-in-up flex flex-col items-start gap-5 lg:col-span-4 lg:items-end lg:text-right"
            style={{ animationDelay: '120ms' }}
          >
            {aside}
          </div>
        )}
      </div>
    </section>
  )
}

/** Big number + caption, used as the `aside` of a PageHero. */
export function PageHeroStat({ value, label }) {
  return (
    <div>
      <p className="text-5xl font-bold leading-none tabular-nums tracking-[-0.03em] text-slate-900">
        {value}
      </p>
      <p className="mt-2 text-sm text-slate-600">{label}</p>
    </div>
  )
}
