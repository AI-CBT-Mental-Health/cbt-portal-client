import { MapPin, Phone, Shield } from 'lucide-react'

import { toTelHref } from '../domain/safetyPlan'

const TYPE_LABEL = {
  emergency: 'Cấp cứu',
  crisis: 'Khủng hoảng tâm lý',
  psychological: 'Tâm lý',
  facility: 'Bệnh viện',
  text: 'Nhắn tin',
}

function CallLink({ phone, className, children }) {
  const href = toTelHref(phone)
  if (!href) return <span className={className}>{children}</span>
  return (
    <a href={href} className={className}>
      {children}
    </a>
  )
}

/**
 * Hero của màn hình khủng hoảng: đường dây ưu tiên cao nhất, số điện thoại là
 * con số lớn nhất trang và cả khối là một link gọi. Người đang hoảng loạn chỉ
 * cần một đích nhấn duy nhất, không phải quét qua nhiều thẻ.
 *
 * @param {{ hotline: object | null, isLoading?: boolean }} props
 */
export function PrimaryHotline({ hotline, isLoading = false }) {
  if (!hotline) {
    return (
      <section
        aria-labelledby="primary-hotline-title"
        className="cbt-surface ed-rise p-6 sm:p-8"
        aria-busy={isLoading}
      >
        <p className="text-sm font-semibold text-rose-700">Cần giúp đỡ ngay</p>
        <h2
          id="primary-hotline-title"
          className="mt-2 text-balance text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-slate-900 sm:text-4xl"
        >
          {isLoading ? 'Đang tải đường dây khẩn cấp…' : 'Gọi 115 nếu bạn đang gặp nguy hiểm'}
        </h2>
        <CallLink
          phone="115"
          className="mt-4 inline-block text-7xl font-bold leading-none tracking-[-0.045em] text-rose-600 tabular-nums"
        >
          115
        </CallLink>
      </section>
    )
  }

  return (
    <section aria-labelledby="primary-hotline-title" className="cbt-surface ed-rise p-6 sm:p-8">
      <p className="text-sm font-semibold text-rose-700">
        {TYPE_LABEL[hotline.type] ?? 'Đường dây hỗ trợ'} · {hotline.availability}
      </p>
      <h2
        id="primary-hotline-title"
        className="mt-2 text-balance text-2xl font-semibold tracking-[-0.02em] text-slate-900 sm:text-3xl"
      >
        {hotline.name}
      </h2>
      <CallLink
        phone={hotline.phone}
        className="mt-5 flex min-h-16 items-center gap-4 rounded-2xl bg-rose-50 px-5 py-4 text-rose-700 transition-[transform,background-color] duration-100 hover:bg-rose-100 active:scale-[0.99]"
      >
        <Phone className="h-7 w-7 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span className="text-6xl font-bold leading-none tracking-[-0.045em] tabular-nums sm:text-7xl">
          {hotline.phone}
        </span>
        <span className="ml-auto hidden text-sm font-semibold sm:inline">Gọi ngay</span>
      </CallLink>
      {hotline.description ? (
        <p className="mt-4 text-pretty text-base leading-relaxed text-slate-600">
          {hotline.description}
        </p>
      ) : null}
    </section>
  )
}

/**
 * Các đường dây còn lại dạng inset list: mỗi dòng là một link gọi, số điện
 * thoại căn phải để quét nhanh theo cột.
 *
 * @param {{ hotlines: object[] }} props
 */
export function HotlineList({ hotlines }) {
  if (hotlines.length === 0) return null
  return (
    <section aria-labelledby="more-hotlines-title" className="cbt-reveal">
      <div className="mb-3 px-1">
        <p className="text-sm font-semibold text-brand-700">Miễn phí và bảo mật</p>
        <h2
          id="more-hotlines-title"
          className="text-xl font-semibold tracking-[-0.01em] text-slate-900"
        >
          Các đường dây khác
        </h2>
      </div>
      <ul className="cbt-surface divide-y divide-slate-900/[0.06] overflow-hidden" role="list">
        {hotlines.map((h) => (
          <li key={h.id}>
            <CallLink
              phone={h.phone}
              className="group flex min-h-16 items-center gap-4 px-4 py-3.5 transition-colors duration-150 hover:bg-slate-900/[0.035] active:bg-slate-900/[0.06] sm:px-5"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium text-slate-900">
                  {h.name}
                </span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-slate-600">
                  <span className="flex items-center gap-1">
                    <Shield className="h-3 w-3" aria-hidden="true" />
                    {h.availability}
                  </span>
                  {h.region ? (
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      {h.region}
                    </span>
                  ) : null}
                </span>
              </span>
              <span className="shrink-0 text-lg font-semibold tracking-[-0.01em] text-brand-700 tabular-nums">
                {h.phone}
              </span>
            </CallLink>
          </li>
        ))}
      </ul>
    </section>
  )
}
