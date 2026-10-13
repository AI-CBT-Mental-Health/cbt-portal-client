import { Counter, SectionHeading } from '@/components/ui'
import { useStats } from '@/features/home/data/useHomeData'

/**
 * @file StatsRow — animated counters with a cited source under each figure.
 *
 * Redesign note: this used a teal→amber→rose→indigo gradient, a 24px dot
 * pattern, two `blur-3xl` blobs, a per-index rainbow accent bar, and rainbow
 * gradient text on every number. Four different colour systems in one 5-up
 * grid. The credibility here comes from the *numbers and their citations*, so
 * the styling is now deliberately quiet: one brand colour, a hairline
 * separator, and the source always visible.
 */
export function StatsRow() {
  const { data: stats = [] } = useStats()

  return (
    <section className="relative overflow-hidden bg-slate-50 py-20" aria-label="Số liệu thống kê">
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Số liệu thực tế"
          title={'Hiệu quả <em>đã được chứng minh</em>'}
          description="Mỗi số liệu đều có nguồn minh bạch — chúng tôi tin vào sự minh bạch trong chăm sóc sức khỏe tinh thần."
          align="center"
          withDivider
        />

        <dl className="cbt-stagger mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-5">
          {stats.map((s, i) => (
            <div key={s.id} className="relative text-center">
              {/* Hairline divider between stats, wide screens only. */}
              {i > 0 && (
                <div
                  className="absolute -left-3 top-1/2 hidden h-16 w-px -translate-y-1/2 bg-slate-200 lg:block"
                  aria-hidden="true"
                />
              )}
              <dd className="text-4xl font-extrabold tracking-tight text-teal-700 sm:text-5xl">
                <Counter target={s.value} duration={2000} suffix={s.suffix} />
              </dd>
              <dt className="mt-2 text-sm font-semibold text-slate-700">{s.label}</dt>
              {s.source && (
                <dd className="mt-1.5 text-[11px] leading-snug text-slate-500">{s.source}</dd>
              )}
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
