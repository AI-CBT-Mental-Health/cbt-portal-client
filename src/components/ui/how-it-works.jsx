import { ArrowRight, CheckCircle2, ClipboardList, MessageCircle, UserPlus, Users } from 'lucide-react'
import { Link } from 'react-router-dom'

import { SectionHeading, SmartImage } from '@/components/ui'
import { useHowItWorks } from '@/features/home/data/useHomeData'

/**
 * @file HowItWorks — 4-step journey from sign-up to first session.
 *
 * Redesign note: the previous version stacked a full-bleed teal→indigo→rose
 * gradient, two radial wash layers, two `DecorativeBlob`s, a horizontal rail
 * plus a dashed overlay, and gave each of the 4 cards its own accent colour
 * (teal / indigo / amber / rose). Eight competing signals, zero photography —
 * it read as generated filler. This version keeps a single brand accent, one
 * quiet rail, and gives every step a real photo so the flow feels concrete.
 */
const ICON_MAP = {
  'user-plus': UserPlus,
  'clipboard-list': ClipboardList,
  users: Users,
  'message-circle': MessageCircle,
}

/** One photo per step, matched to what the step actually describes. */
const STEP_IMAGE = {
  register: 'step-1-register',
  assess: 'step-2-assess',
  match: 'step-3-match',
  start: 'step-4-heal',
}

export function HowItWorks() {
  const { data: steps = [] } = useHowItWorks()
  if (!steps.length) return null

  return (
    <section className="relative overflow-hidden bg-white py-24" aria-label="Quy trình sử dụng">
      {/* A single quiet wash replaces the previous 4 stacked layers. */}
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            'radial-gradient(50rem 26rem at 50% 0%, rgba(13,148,136,0.06), transparent 65%)',
        }}
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Quy trình đơn giản"
          title={'Bắt đầu <em>chỉ trong 4 bước</em>'}
          description="Từ đăng ký đến buổi trị liệu đầu tiên — thiết kế để giảm thiểu rào cản cho người mới. Tổng cộng chưa đầy 10 phút."
          align="center"
          withDivider
        />

        {/* DESKTOP: horizontal stepper with photos */}
        <ol className="cbt-stagger relative mt-16 hidden gap-6 lg:grid lg:grid-cols-4">
          {/* One rail, one colour. */}
          <div
            className="absolute left-[12.5%] right-[12.5%] top-[7.5rem] h-px bg-slate-200"
            aria-hidden="true"
          />

          {steps.map((s) => {
            const Icon = ICON_MAP[s.icon] || MessageCircle
            return (
              <li key={s.id} className="group relative flex flex-col">
                {/* Number node sits on the rail. */}
                <div className="relative z-10 mb-6 flex justify-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border border-teal-200 bg-white text-base font-bold text-teal-700 shadow-sm transition-colors duration-300 group-hover:border-teal-500 group-hover:bg-teal-600 group-hover:text-white">
                    {s.step}
                  </span>
                </div>

                <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-teal-300 hover:shadow-xl">
                  <SmartImage
                    name={STEP_IMAGE[s.id] || 'step-1-register'}
                    className="aspect-[3/2] w-full"
                    imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                  />

                  <div className="flex flex-1 flex-col p-5">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700"
                        aria-hidden="true"
                      >
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                      {s.duration && (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                          {s.duration}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold leading-snug tracking-tight text-slate-900">
                      {s.title}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                      {s.description}
                    </p>

                    {s.cta && (
                      <Link
                        to={s.cta.href}
                        className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 transition-all duration-200 hover:gap-2.5 hover:text-teal-800"
                      >
                        {s.cta.label}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ol>

        {/* MOBILE: vertical timeline with photos */}
        <ol className="cbt-stagger relative mt-12 space-y-6 lg:hidden">
          {steps.map((s) => {
            const Icon = ICON_MAP[s.icon] || MessageCircle
            return (
              <li key={s.id} className="group relative flex gap-4">
                {s.step < steps.length && (
                  <div
                    className="absolute left-5 top-12 h-[calc(100%+1.5rem)] w-px bg-slate-200"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-teal-200 bg-white text-sm font-bold text-teal-700 shadow-sm">
                  {s.step}
                </span>

                <div className="flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <SmartImage
                    name={STEP_IMAGE[s.id] || 'step-1-register'}
                    className="aspect-[16/9] w-full"
                  />
                  <div className="p-5">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700"
                        aria-hidden="true"
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      {s.duration && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {s.duration}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold tracking-tight text-slate-900">{s.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {s.description}
                    </p>
                    {s.cta && (
                      <Link
                        to={s.cta.href}
                        className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700"
                      >
                        {s.cta.label}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ol>

        {/* Reassurance row — flat, not a glass panel on a gradient. */}
        <div className="mt-14 flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-6 py-5 sm:flex-row sm:gap-8">
          {[
            'Miễn phí 100% — không cần thẻ tín dụng',
            'Ẩn danh & bảo mật theo NĐ 13/2023',
            'Hủy bất kỳ lúc nào',
          ].map((label) => (
            <div key={label} className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <CheckCircle2 className="h-4.5 w-4.5 flex-shrink-0 text-teal-600" aria-hidden="true" />
              {label}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
