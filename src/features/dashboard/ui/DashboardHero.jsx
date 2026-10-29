import { ArrowRight, MessageCircle } from 'lucide-react'
import { Link } from 'react-router-dom'

import { dashboardImages } from '../data/dashboardImages'

import { formatDateTime } from '@/core/format'

/** Next appointment on a frosted card; the only translucent layer over the photo. */
function NextSessionCard({ session }) {
  return (
    <aside
      aria-label="Buổi hẹn kế tiếp"
      className="cbt-material ed-scale-in w-full rounded-3xl p-5 text-slate-900 lg:w-80"
      style={{ animationDelay: '260ms' }}
    >
      <p className="text-xs font-semibold text-slate-600">Buổi hẹn kế tiếp</p>
      {session ? (
        <>
          <p className="mt-2 text-lg font-semibold leading-snug">{session.title}</p>
          <p className="mt-1 text-sm text-slate-700">{formatDateTime(session.scheduledAt)}</p>
          <Link to="/client/sessions" className="cbt-action mt-4">
            Xem lịch
            <ArrowRight aria-hidden="true" />
          </Link>
        </>
      ) : (
        <>
          <p className="mt-2 text-base leading-snug text-slate-800">
            Chưa có buổi hẹn nào sắp tới.
          </p>
          <Link to="/client/counselors" className="cbt-action mt-4">
            Tìm tham vấn viên
            <ArrowRight aria-hidden="true" />
          </Link>
        </>
      )}
    </aside>
  )
}

/**
 * Full-width photographic hero. The photo drifts slower than the page
 * (`cbt-parallax`, scroll-driven, off under reduced motion) and the headline
 * and cards rise in on a short stagger.
 */
export function DashboardHero({ dateLabel, greeting, nextSession }) {
  return (
    <section
      aria-label="Chào mừng"
      className="relative isolate overflow-hidden rounded-[2rem] bg-slate-900 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.45)]"
    >
      <div className="ed-zoom absolute inset-0 -z-10" aria-hidden="true">
        <img
          src={dashboardImages.hero.src}
          alt=""
          width={dashboardImages.hero.width}
          height={dashboardImages.hero.height}
          fetchPriority="high"
          decoding="sync"
          draggable={false}
          className="cbt-parallax h-full w-full object-cover will-change-transform"
        />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/35 to-black/10"
      />

      <div className="flex min-h-[24rem] flex-col justify-end gap-8 p-6 sm:min-h-[30rem] sm:p-10 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-xl text-white [text-shadow:0_1px_28px_rgba(0,0,0,0.4)]">
          <p className="ed-rise text-sm font-medium text-white/90">{dateLabel}</p>
          <h1
            className="ed-rise mt-2 text-balance text-4xl font-bold leading-[1.03] sm:text-6xl"
            style={{ animationDelay: '60ms' }}
          >
            {greeting}
          </h1>
          <p className="ed-rise mt-3 text-lg text-white/90" style={{ animationDelay: '120ms' }}>
            Hôm nay bạn cảm thấy thế nào?
          </p>
          <div
            className="ed-rise mt-6 flex flex-wrap gap-3 [text-shadow:none]"
            style={{ animationDelay: '180ms' }}
          >
            <Link
              to="/client/mood"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-slate-900 transition-[transform,background-color] duration-100 hover:bg-white/90 active:scale-[0.97]"
            >
              Ghi tâm trạng hôm nay
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/client/chat/ai"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white/15 px-5 text-sm font-semibold text-white ring-1 ring-white/35 backdrop-blur-xl transition-[transform,background-color] duration-100 hover:bg-white/25 active:scale-[0.97]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Trò chuyện với AI
            </Link>
          </div>
        </div>

        <NextSessionCard session={nextSession} />
      </div>
    </section>
  )
}
