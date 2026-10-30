import { ArrowRight, Clock } from 'lucide-react'
import { Link } from 'react-router-dom'

import { countdownTo } from '../domain/countdown'

import { formatDateTime } from '@/core/format'

const NUMERAL_TONE = { soon: 'text-amber-600', later: 'text-slate-900' }

function Countdown({ countdown }) {
  if (countdown.started) {
    return (
      <div className="shrink-0 text-right" role="status">
        <div className="flex items-center justify-end gap-2 text-2xl font-bold tracking-[-0.03em] text-emerald-700 sm:text-3xl">
          <span className="ed-pulse h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
          Đến giờ
        </div>
        <div className="mt-2 text-sm text-slate-600">buổi hẹn đã bắt đầu</div>
      </div>
    )
  }

  return (
    <div className="shrink-0 text-right">
      <div
        className={`text-7xl font-bold leading-none tracking-[-0.045em] tabular-nums ${NUMERAL_TONE[countdown.tone]}`}
      >
        {countdown.value}
      </div>
      <div className="mt-2 text-sm text-slate-600">{countdown.unit} nữa</div>
    </div>
  )
}

/**
 * Hero của trang Buổi trị liệu: buổi hẹn gần nhất, với thời gian còn lại là con
 * số lớn nhất trên màn hình. Mọi buổi hiện chỉ có hình thức chat ẩn danh nên
 * hành động là vào hộp thư chat, không phải link gọi video.
 *
 * @param {{
 *   session: object | null,
 *   counselorName: string,
 *   now?: number,
 * }} props `session` là buổi sắp tới gần nhất, null khi chưa có lịch.
 */
export function NextSessionHero({ session, counselorName, now }) {
  if (!session) {
    return (
      <section aria-labelledby="session-hero-title" className="cbt-surface ed-rise p-6 sm:p-8">
        <p className="text-sm font-semibold text-brand-700">Buổi tiếp theo</p>
        <h2
          id="session-hero-title"
          className="mt-2 text-balance text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-slate-900 sm:text-4xl"
        >
          Chưa có buổi hẹn sắp tới
        </h2>
        <p className="mt-3 max-w-xl text-pretty text-base leading-relaxed text-slate-600">
          Chọn một tham vấn viên phù hợp để đặt buổi đầu tiên.
        </p>
        <Link to="/client/counselors" className="cbt-action mt-5">
          Tìm tham vấn viên
          <ArrowRight aria-hidden="true" />
        </Link>
      </section>
    )
  }

  const countdown = countdownTo(session.scheduledAt, now)

  return (
    <section aria-labelledby="session-hero-title" className="cbt-surface ed-rise p-6 sm:p-8">
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-brand-700">
            {typeof session.sessionNumber === 'number'
              ? `Buổi tiếp theo · Buổi ${session.sessionNumber}`
              : 'Buổi tiếp theo'}
          </p>
          <h2
            id="session-hero-title"
            className="mt-2 text-balance text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-slate-900 sm:text-4xl"
          >
            {session.title || 'Buổi trị liệu'}
          </h2>
          <p className="mt-3 text-base text-slate-600">với {counselorName}</p>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {formatDateTime(session.scheduledAt)}
            {session.durationMin ? ` · ${session.durationMin} phút` : ''}
          </p>
        </div>
        {countdown ? <Countdown countdown={countdown} /> : null}
      </div>
      <Link to="/client/chat" className="cbt-action mt-6">
        Vào hộp thư chat
        <ArrowRight aria-hidden="true" />
      </Link>
    </section>
  )
}
