import { usePartners } from '@/features/home/data/useHomeData'

/**
 * @file TrustBadges — Logo strip đối tác / chứng nhận.
 * Pattern từ healthcare landing 2026: hiển thị credibility signals.
 */
export function TrustBadges() {
  const { data: partners = [], isLoading } = usePartners()

  return (
    <section
      className="border-y border-[var(--color-border)] bg-[var(--color-surface-2)] py-10"
      aria-label="Đối tác và chứng nhận"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="mb-6 text-center text-xs font-semibold uppercase tracking-widest text-[var(--color-muted)]">
          Được tin tưởng bởi các tổ chức uy tín
        </p>

        {isLoading ? (
          <div className="flex justify-center">
            <div className="h-8 w-32 animate-pulse rounded bg-[var(--color-border)]" />
          </div>
        ) : (
          <ul className="cbt-stagger flex flex-wrap items-center justify-center gap-x-8 gap-y-4 sm:gap-x-12 lg:gap-x-16">
            {partners.map((p) => (
              <li
                key={p.id}
                className="group flex flex-col items-center gap-1 opacity-60 grayscale transition-all duration-300 hover:opacity-100 hover:grayscale-0"
                title={p.fullName}
              >
                {/* Placeholder text logo (avoid loading external logos) */}
                <span className="text-base font-extrabold tracking-tight text-[var(--color-text)] transition-colors group-hover:text-brand-700 sm:text-lg">
                  {p.name}
                </span>
                <span className="text-[10px] text-[var(--color-muted)] sm:text-xs">
                  {p.type === 'government' && 'Chính phủ'}
                  {p.type === 'international' && 'Quốc tế'}
                  {p.type === 'academic' && 'Học thuật'}
                  {p.type === 'association' && 'Hiệp hội'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
