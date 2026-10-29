import { Counter, SectionHeading } from '@/components/ui'
import { useStats } from '@/features/home/data/useHomeData'

/**
 * @file StatsRow — animated counters with a cited source under each figure.
 *
 * Renders nothing until the API returns at least one figure. A "proof" section
 * with an empty list (or hard-coded numbers nobody can verify) is worse than
 * no section on a mental-health product, where trust is the whole point.
 * The credibility comes from the numbers and their citations, so styling is
 * deliberately quiet: one brand colour, hairline separators, source always
 * visible at a readable size.
 */
export function StatsRow() {
  const { data: stats = [] } = useStats()

  if (!stats.length) return null

  return (
    <section className="bg-slate-50 py-20 lg:py-24" aria-label="Số liệu thống kê">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Số liệu"
          title={'Hiệu quả <em>có nguồn rõ ràng</em>'}
          description="Mỗi con số đều ghi nguồn bên dưới để bạn tự kiểm chứng."
          align="center"
        />

        <dl className="cbt-stagger grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-5">
          {stats.map((s, i) => (
            <div key={s.id} className="relative text-center">
              {/* Hairline divider between stats, wide screens only. */}
              {i > 0 && (
                <div
                  className="absolute -left-3 top-1/2 hidden h-16 w-px -translate-y-1/2 bg-slate-200 lg:block"
                  aria-hidden="true"
                />
              )}
              <dd className="text-4xl font-bold tabular-nums tracking-[-0.03em] text-brand-700 sm:text-5xl">
                <Counter target={s.value} duration={2000} suffix={s.suffix} />
              </dd>
              <dt className="mt-2 text-sm font-semibold text-slate-800">{s.label}</dt>
              {s.source && (
                <dd className="mt-1.5 text-xs leading-snug text-slate-600">{s.source}</dd>
              )}
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
