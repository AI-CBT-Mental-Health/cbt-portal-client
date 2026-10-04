import { Counter, SectionHeading } from '@/components/ui'
import { useStats } from '@/features/home/data/useHomeData'

/**
 * @file StatsRow — N-up grid với animated Counter + label + source citation.
 * Pattern từ healthcare landing 2026: mỗi stat có nguồn để tăng uy tín.
 */
export function StatsRow() {
  const { data: stats = [] } = useStats()

  return (
    <section className="relative overflow-hidden bg-white py-20" aria-label="Số liệu thống kê">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Số liệu thực tế"
          title={'Hiệu quả <em>đã được chứng minh</em>'}
          description="Mỗi số liệu đều có nguồn minh bạch — chúng tôi tin vào sự minh bạch trong chăm sóc sức khỏe tinh thần."
          align="center"
          withDivider
        />

        <div className="cbt-stagger mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {stats.map((s) => (
            <div key={s.id} className="cbt-stat-card text-center">
              <div className="cbt-stat-card-value text-4xl sm:text-5xl">
                <Counter target={s.value} duration={2000} suffix={s.suffix} />
              </div>
              <div className="cbt-stat-card-label mt-2">{s.label}</div>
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
