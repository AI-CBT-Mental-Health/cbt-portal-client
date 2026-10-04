import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  MessageCircle,
  UserPlus,
  Users,
} from 'lucide-react'

import { DecorativeBlob, SectionHeading } from '@/components/ui'
import { useHowItWorks } from '@/features/home/data/useHomeData'

/**
 * @file HowItWorks — Timeline 4 bước với rail ngang, mỗi step có accent color riêng.
 * Pattern SaaS 2026: numbered timeline + progress rail + duration badge.
 *
 * Visual:
 *  - Mobile:  rail dọc trái, step card bên phải
 *  - Desktop: rail ngang trên, 4 step card bên dưới nối tiếp nhau
 */
const ICON_MAP = {
  'user-plus': UserPlus,
  'clipboard-list': ClipboardList,
  users: Users,
  'message-circle': MessageCircle,
}

// Mỗi step có accent riêng (teal → indigo → amber → rose) tạo rainbow journey
const STEP_THEMES = [
  {
    // Step 1: teal — bắt đầu
    ring: 'ring-teal-400/40',
    bg: 'bg-teal-50',
    bgDeep: 'from-teal-400 to-teal-600',
    text: 'text-teal-700',
    textDeep: 'text-teal-600',
    badge: 'bg-teal-100 text-teal-700 ring-teal-200',
    border: 'border-teal-200 hover:border-teal-400',
    shadow: 'hover:shadow-[0_10px_30px_-5px_rgba(20,184,166,0.35)]',
    iconBg: 'bg-teal-100 text-teal-700',
  },
  {
    // Step 2: indigo — đánh giá
    ring: 'ring-indigo-400/40',
    bg: 'bg-indigo-50',
    bgDeep: 'from-indigo-400 to-indigo-600',
    text: 'text-indigo-700',
    textDeep: 'text-indigo-600',
    badge: 'bg-indigo-100 text-indigo-700 ring-indigo-200',
    border: 'border-indigo-200 hover:border-indigo-400',
    shadow: 'hover:shadow-[0_10px_30px_-5px_rgba(99,102,241,0.35)]',
    iconBg: 'bg-indigo-100 text-indigo-700',
  },
  {
    // Step 3: amber — matching
    ring: 'ring-amber-400/40',
    bg: 'bg-amber-50',
    bgDeep: 'from-amber-400 to-orange-500',
    text: 'text-amber-700',
    textDeep: 'text-amber-600',
    badge: 'bg-amber-100 text-amber-700 ring-amber-200',
    border: 'border-amber-200 hover:border-amber-400',
    shadow: 'hover:shadow-[0_10px_30px_-5px_rgba(245,158,11,0.35)]',
    iconBg: 'bg-amber-100 text-amber-700',
  },
  {
    // Step 4: rose — chữa lành
    ring: 'ring-rose-400/40',
    bg: 'bg-rose-50',
    bgDeep: 'from-rose-400 to-pink-600',
    text: 'text-rose-700',
    textDeep: 'text-rose-600',
    badge: 'bg-rose-100 text-rose-700 ring-rose-200',
    border: 'border-rose-200 hover:border-rose-400',
    shadow: 'hover:shadow-[0_10px_30px_-5px_rgba(244,63,94,0.35)]',
    iconBg: 'bg-rose-100 text-rose-700',
  },
]

export function HowItWorks() {
  const { data: steps = [] } = useHowItWorks()
  if (!steps.length) return null

  return (
    <section
      className="relative overflow-hidden py-24"
      aria-label="Quy trình sử dụng"
    >
      {/* Multi-layer gradient bg */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-teal-50/70 via-indigo-50/50 to-rose-50/60" />
      <div
        className="absolute inset-0 -z-10 opacity-50"
        style={{
          backgroundImage:
            'radial-gradient(circle at 10% 0%, rgba(20,184,166,0.10), transparent 35%), radial-gradient(circle at 50% 50%, rgba(99,102,241,0.08), transparent 40%), radial-gradient(circle at 90% 100%, rgba(244,63,94,0.10), transparent 35%)',
        }}
      />
      <DecorativeBlob color="primary" size="lg" position="top-left" opacity={0.08} />
      <DecorativeBlob color="secondary" size="md" position="bottom-right" opacity={0.08} />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Quy trình đơn giản"
          title={'Bắt đầu <em>chỉ trong 4 bước</em>'}
          description="Từ đăng ký đến buổi trị liệu đầu tiên — thiết kế để giảm thiểu rào cản cho người mới. Tổng cộng chưa đầy 10 phút."
          align="center"
          withDivider
        />

        {/* DESKTOP: horizontal timeline */}
        <div className="cbt-stagger relative mt-16 hidden lg:block">
          {/* Rail background */}
          <div
            className="absolute left-[8%] right-[8%] top-[40px] h-1 rounded-full bg-gradient-to-r from-teal-300 via-indigo-300 via-amber-300 to-rose-300 opacity-60"
            aria-hidden="true"
          />
          {/* Rail dots (decorative) */}
          <div
            className="absolute left-[8%] right-[8%] top-[36px] h-3 rounded-full"
            style={{
              backgroundImage:
                'linear-gradient(90deg, transparent 0%, transparent 50%, rgba(255,255,255,0.7) 50%, rgba(255,255,255,0.7) 100%)',
              backgroundSize: '12px 3px',
              opacity: 0.6,
            }}
            aria-hidden="true"
          />

          <ol className="relative grid grid-cols-4 gap-6">
            {steps.map((s, idx) => {
              const theme = STEP_THEMES[idx] || STEP_THEMES[0]
              const Icon = ICON_MAP[s.icon] || MessageCircle
              return (
                <li key={s.id} className="group relative">
                  {/* Big numbered node on rail */}
                  <div className="mb-6 flex justify-center">
                    <div className="relative">
                      {/* Glow ring */}
                      <div
                        className={`absolute inset-0 rounded-full bg-gradient-to-br ${theme.bgDeep} opacity-30 blur-xl transition-opacity duration-500 group-hover:opacity-60`}
                        aria-hidden="true"
                      />
                      <div
                        className={`relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br ${theme.bgDeep} text-3xl font-extrabold text-white shadow-xl ring-8 ${theme.ring} ring-offset-4 ring-offset-white transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-105`}
                      >
                        {s.step}
                      </div>
                    </div>
                  </div>

                  {/* Card */}
                  <div
                    className={`group/card relative h-full rounded-2xl border-2 bg-white p-6 transition-all duration-300 hover:-translate-y-1 ${theme.border} ${theme.shadow}`}
                  >
                    {/* Top accent bar */}
                    <div
                      className={`absolute inset-x-0 top-0 h-1 rounded-t-2xl bg-gradient-to-r ${theme.bgDeep}`}
                    />

                    {/* Header: icon + duration badge */}
                    <div className="mb-4 flex items-center justify-between">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl ${theme.iconBg} transition-transform duration-300 group-hover/card:scale-110 group-hover/card:rotate-6`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      {s.duration && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ring-1 ${theme.badge}`}
                        >
                          <svg
                            className="h-3 w-3"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <circle cx="12" cy="12" r="10" />
                            <polyline points="12 6 12 12 16 14" />
                          </svg>
                          {s.duration}
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-extrabold leading-tight">
                      {s.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
                      {s.description}
                    </p>

                    {s.cta && (
                      <Link
                        to={s.cta.href}
                        className={`mt-4 inline-flex items-center gap-1 text-sm font-bold ${theme.textDeep} transition-all duration-200 group-hover/card:gap-2`}
                      >
                        {s.cta.label}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        </div>

        {/* MOBILE: vertical timeline */}
        <ol className="cbt-stagger relative mt-12 space-y-5 lg:hidden">
          {steps.map((s, idx) => {
            const theme = STEP_THEMES[idx] || STEP_THEMES[0]
            const Icon = ICON_MAP[s.icon] || MessageCircle
            return (
              <li key={s.id} className="relative flex gap-4">
                {/* Rail line */}
                {idx < steps.length - 1 && (
                  <div
                    className="absolute left-5 top-12 h-[calc(100%-2.5rem)] w-0.5 bg-gradient-to-b from-indigo-200 via-amber-200 to-rose-200"
                    aria-hidden="true"
                  />
                )}
                {/* Number node */}
                <div
                  className={`relative z-10 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${theme.bgDeep} text-base font-extrabold text-white shadow-lg ring-4 ring-white`}
                >
                  {s.step}
                </div>
                {/* Card */}
                <div
                  className={`flex-1 rounded-2xl border-2 bg-white p-5 ${theme.border} transition-shadow duration-300 ${theme.shadow}`}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-lg ${theme.iconBg}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    {s.duration && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ${theme.badge}`}
                      >
                        {s.duration}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-extrabold">{s.title}</h3>
                  <p className="mt-1.5 text-sm text-[var(--color-muted)]">
                    {s.description}
                  </p>
                  {s.cta && (
                    <Link
                      to={s.cta.href}
                      className={`mt-3 inline-flex items-center gap-1 text-xs font-bold ${theme.textDeep}`}
                    >
                      {s.cta.label}
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              </li>
            )
          })}
        </ol>

        {/* Bottom reassurance row */}
        <div className="mt-14 flex flex-col items-center justify-center gap-4 rounded-2xl border border-white/60 bg-white/70 px-6 py-5 backdrop-blur-sm sm:flex-row sm:gap-8">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text)]">
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            Miễn phí 100% — không cần thẻ tín dụng
          </div>
          <div className="hidden h-4 w-px bg-slate-200 sm:block" />
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text)]">
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            Ẩn danh & bảo mật theo NĐ 13/2023
          </div>
          <div className="hidden h-4 w-px bg-slate-200 sm:block" />
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text)]">
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            Hủy bất kỳ lúc nào
          </div>
        </div>
      </div>
    </section>
  )
}
