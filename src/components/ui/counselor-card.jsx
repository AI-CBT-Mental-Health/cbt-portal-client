import { ArrowRight, Award, Briefcase, Shield, Star } from 'lucide-react'
import { Link } from 'react-router-dom'

import { formatVND } from '@/core/format'

/**
 * @file CounselorCard — one counselor, text-led (avatars are masked for
 * non-staff, so the API returns none). Shared by the landing `TeamGrid`, the
 * About page and `/counselors` so the three never drift apart.
 */
export function CounselorCard({ counselor: c, nicknameOnly = false }) {
  const name = c.nickname?.trim() || 'Tham vấn viên'
  return (
    <Link
      to={`/counselors/${c.id}`}
      className="group flex h-full min-w-0 w-full flex-col rounded-lg border border-slate-200 bg-white p-6 transition-colors hover:border-brand-500 focus-visible:outline-2 focus-visible:outline-brand-600"
    >
      <h3 className="text-lg font-semibold leading-snug text-slate-900">{name}</h3>
      {!nicknameOnly && c.uniqueCode ? <p className="mt-1 text-xs text-slate-500">@{c.uniqueCode.replace(/^@/, '')}</p> : null}
      <p className="mt-0.5 text-sm text-slate-600">{c.title}</p>

      {c.specialty?.length > 0 && (
        <p className="mt-3 text-sm font-medium text-brand-700">
          {c.specialty.slice(0, 2).join(' · ')}
        </p>
      )}

      <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
        <span className="flex items-center gap-1">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
          <span className="sr-only">Đánh giá </span>
          <span className="font-semibold tabular-nums text-slate-800">{c.rating}</span>
        </span>
        <span className="flex items-center gap-1">
          <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="tabular-nums">{c.experience}</span> năm
        </span>
        <span className="flex items-center gap-1">
          <Award className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="tabular-nums">{c.totalSessions}+</span> phiên
        </span>
      </p>

      {c.crisisCompetent && (
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
          <Shield className="h-3.5 w-3.5" aria-hidden="true" />
          Có kinh nghiệm hỗ trợ khủng hoảng
        </p>
      )}

      <div className="mt-auto flex items-end justify-between gap-3 border-t border-slate-200 pt-4">
        <div className="mt-4">
          <p className="text-xs text-slate-600">Từ</p>
          <p className="text-2xl font-bold tabular-nums tracking-[-0.02em] text-brand-700">
            {formatVND(c.pricePerSession)}
            <span className="ml-1 text-xs font-medium tracking-normal text-slate-600">
              / buổi 50 phút
            </span>
          </p>
        </div>
        <span className="mb-1 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 transition-[gap] duration-150 group-hover:gap-2">
          Xem hồ sơ
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  )
}
