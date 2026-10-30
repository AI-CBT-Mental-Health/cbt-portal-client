import { cn } from '@/lib/utils'

/**
 * Protagonist of the requests page: how many of the pending slots are used.
 * A segmented meter, one segment per slot, reads at a glance.
 */
export function QuotaCard({ used, limit, awaiting, active, closed }) {
  const full = used >= limit
  return (
    <section className="cbt-surface ed-rise p-6 sm:p-8" aria-label="Hạn mức yêu cầu đang chờ">
      <div className="flex items-end justify-between gap-6">
        <div>
          <p className="text-sm font-semibold text-slate-600">Yêu cầu đang chờ</p>
          <div className="mt-2 text-7xl font-bold leading-none tracking-[-0.045em] tabular-nums text-slate-900">
            {used}
            <span className="ml-1 text-3xl font-semibold text-slate-400">/ {limit}</span>
          </div>
        </div>
        <dl className="grid grid-cols-3 gap-x-6 text-right">
          {[
            ['Chờ bạn', awaiting],
            ['Đang kết nối', active],
            ['Đã đóng', closed],
          ].map(([label, value]) => (
            <div key={label}>
              <dd className="text-2xl font-bold leading-none tabular-nums text-slate-900">
                {value}
              </dd>
              <dt className="mt-1 text-xs text-slate-500">{label}</dt>
            </div>
          ))}
        </dl>
      </div>

      <div
        className="mt-6 flex gap-1.5"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={Math.min(used, limit)}
        aria-label={`Đã dùng ${used} trên ${limit} lượt chờ`}
      >
        {Array.from({ length: limit }, (_, i) => (
          <span
            key={i}
            className={cn(
              'h-2 flex-1 rounded-full transition-colors duration-300',
              i < used ? (full ? 'bg-rose-500' : 'bg-brand-600') : 'bg-slate-200',
            )}
          />
        ))}
      </div>

      {full ? (
        <p className="mt-4 text-sm font-medium text-rose-700" role="status">
          Bạn đã đạt giới hạn {limit} yêu cầu đang chờ. Hãy huỷ bớt một yêu cầu bên dưới trước khi
          gửi yêu cầu mới.
        </p>
      ) : null}
    </section>
  )
}
