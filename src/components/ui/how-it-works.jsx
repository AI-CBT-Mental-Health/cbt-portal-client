import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ClipboardList,
  MessageCircle,
  UserPlus,
  Users,
} from 'lucide-react'

import { Card, CardContent, DecorativeBlob, SectionHeading } from '@/components/ui'
import { useHowItWorks } from '@/features/home/data/useHomeData'

/**
 * @file HowItWorks — 4 bước step-by-step với gradient numbered circles.
 * Pattern 2026: giảm friction, làm rõ journey.
 */
const ICON_MAP = {
  'user-plus': UserPlus,
  'clipboard-list': ClipboardList,
  users: Users,
  'message-circle': MessageCircle,
}

export function HowItWorks() {
  const { data: steps = [] } = useHowItWorks()

  return (
    <section
      className="relative overflow-hidden bg-[var(--color-surface-2)] py-20"
      aria-label="Quy trình sử dụng"
    >
      <DecorativeBlob color="primary" size="lg" position="top-left" opacity={0.08} />
      <DecorativeBlob color="secondary" size="md" position="bottom-right" opacity={0.08} />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Quy trình đơn giản"
          title={'Bắt đầu <em>chỉ trong 4 bước</em>'}
          description="Từ đăng ký đến buổi trị liệu đầu tiên — thiết kế để giảm thiểu rào cản cho người mới."
          align="center"
          withDivider
        />

        <ol className="cbt-stagger mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, idx) => {
            const Icon = ICON_MAP[s.icon] || MessageCircle
            return (
              <li key={s.id} className="relative">
                {/* Connector line for desktop */}
                {idx < steps.length - 1 && (
                  <div
                    className="absolute left-1/2 top-8 hidden h-0.5 w-full -translate-y-1/2 bg-gradient-to-r from-brand-300 to-secondary-300 lg:block"
                    aria-hidden="true"
                  />
                )}

                <Card
                  className="relative h-full border-[var(--color-border)] hover:border-brand-300"
                  interactive
                >
                  <CardContent className="space-y-4 p-6">
                    {/* Step number with gradient circle */}
                    <div className="flex items-start gap-4">
                      <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-eduwell text-xl font-extrabold text-white shadow-glow-brand">
                        {s.step}
                      </div>
                      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>

                    <h3 className="text-lg font-bold">{s.title}</h3>
                    <p className="text-sm leading-relaxed text-[var(--color-muted)]">
                      {s.description}
                    </p>

                    {s.cta && (
                      <Link
                        to={s.cta.href}
                        className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 transition-all duration-200 hover:gap-2 hover:text-brand-700"
                      >
                        {s.cta.label}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </CardContent>
                </Card>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
