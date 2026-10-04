import { Counter, SectionHeading } from '@/components/ui'
import { useStats } from '@/features/home/data/useHomeData'

const ACCENTS = [
  'before:bg-brand-500', // teal
  'before:bg-amber-500', // amber
  'before:bg-indigo-500', // indigo
  'before:bg-rose-500', // rose
  'before:bg-emerald-500', // emerald
]

/**
 * @file StatsRow — Multi-tone gradient bg + animated counters với accent border trái theo index.
 * Mỗi stat có màu nhấn riêng (teal/amber/indigo/rose/emerald) → tạo nhịp rainbow nhẹ.
 */
export function StatsRow() {
  const { data: stats = [] } = useStats()

  return (
    <section className="relative overflow-hidden py-20" aria-label="Số liệu thống kê">
      {/* Gradient mesh bg: teal → amber → rose → indigo */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-50/60 via-amber-50/40 to-rose-50/60" />
      {/* Dot pattern overlay */}
      <div
        className="absolute inset-0 -z-10 opacity-[0.35]"
        style={{
          backgroundImage:
            'radial-gradient(circle, rgba(45,139,139,0.15) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />
      {/* Soft blobs */}
      <div className="absolute -top-20 -left-20 -z-10 h-72 w-72 rounded-full bg-amber-200/30 blur-3xl" />
      <div className="absolute -bottom-20 -right-20 -z-10 h-72 w-72 rounded-full bg-rose-200/30 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Số liệu thực tế"
          title={'Hiệu quả <em>đã được chứng minh</em>'}
          description="Mỗi số liệu đều có nguồn minh bạch — chúng tôi tin vào sự minh bạch trong chăm sóc sức khỏe tinh thần."
          align="center"
          withDivider
        />

        <div className="cbt-stagger mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {stats.map((s, i) => (
            <div
              key={s.id}
              className={`cbt-stat-card relative text-center before:absolute before:left-0 before:top-1/2 before:h-12 before:w-1 before:-translate-y-1/2 before:rounded-r-full ${ACCENTS[i % ACCENTS.length]}`}
            >
              <div className="cbt-stat-card-value bg-gradient-to-br from-brand-700 via-indigo-600 to-rose-600 bg-clip-text text-4xl text-transparent sm:text-5xl">
                <Counter target={s.value} duration={2000} suffix={s.suffix} />
              </div>
              <div className="cbt-stat-card-label mt-2 font-semibold">{s.label}</div>
              {s.source && (
                <div className="mt-1 text-[10px] text-[var(--color-muted)] opacity-70">
                  {s.source}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
