import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'

import { SectionHeading, SmartImage } from '@/components/ui'
import { useHowItWorks } from '@/features/home/data/useHomeData'

/**
 * @file HowItWorks — 4-step journey from sign-up to first session.
 *
 * Redesign: the previous version rendered every step twice (a desktop
 * stepper and a separate mobile timeline), with a rail, number nodes, an icon
 * tile and a photo per card. One responsive grid now carries the same content
 * once: photo, "Bước n" label, title, description, optional link. Fewer
 * elements, same information, and the DOM no longer contains duplicate
 * headings for screen-reader users.
 */

/** One photo per step, matched to what the step actually describes. */
const STEP_IMAGE = {
  register: 'step-1-register',
  assess: 'step-2-assess',
  match: 'step-3-match',
  start: 'step-4-heal',
}

const REASSURANCE = [
  'Miễn phí, không cần thẻ tín dụng',
  'Ẩn danh và bảo mật theo NĐ 13/2023',
  'Hủy bất kỳ lúc nào',
]

export function HowItWorks() {
  const { data: steps = [] } = useHowItWorks()
  if (!steps.length) return null

  return (
    <section className="bg-white py-20 lg:py-28" aria-label="Quy trình sử dụng">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Quy trình"
          title={'Bắt đầu <em>chỉ trong 4 bước</em>'}
          description="Từ đăng ký đến buổi trị liệu đầu tiên, thiết kế để giảm rào cản cho người mới. Tổng cộng chưa đầy 10 phút."
          align="center"
        />

        <ol className="cbt-stagger grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <li
              key={s.id}
              className="group flex flex-col overflow-hidden rounded-3xl bg-slate-50 ring-1 ring-slate-900/5"
            >
              <SmartImage
                name={STEP_IMAGE[s.id] || 'step-1-register'}
                className="aspect-[3/2] w-full"
                imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
              <div className="flex flex-1 flex-col p-5">
                <p className="flex items-center justify-between gap-2 text-sm font-semibold text-brand-700">
                  <span>Bước {s.step}</span>
                  {s.duration && (
                    <span className="text-xs font-medium text-slate-600">{s.duration}</span>
                  )}
                </p>
                <h3 className="mt-2 text-lg font-semibold leading-snug text-slate-900">
                  {s.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                  {s.description}
                </p>
                {s.cta && (
                  <Link
                    to={s.cta.href}
                    className="mt-4 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-brand-700 transition-[gap,color] duration-150 hover:gap-2.5 hover:text-brand-800"
                  >
                    {s.cta.label}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ol>

        <ul className="mt-12 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-8">
          {REASSURANCE.map((label) => (
            <li key={label} className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
