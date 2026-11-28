import { profileCompleteness } from '../domain/profileCompleteness'

import { initials } from '@/core/format/initials'

/**
 * Hero của trang Hồ sơ: chính người dùng là nhân vật chính. Avatar chữ cái đầu
 * (không dùng ảnh nên không cần tài nguyên riêng), tên lớn, email, rồi một
 * thanh tiến độ cho biết còn thiếu gì.
 *
 * @param {{ profile: { fullName?: string, email?: string } & Record<string, unknown> }} props
 */
export function ProfileHero({ profile }) {
  const { filled, total, percent, missing } = profileCompleteness(profile)
  const name = profile.fullName?.trim() || 'Chưa đặt tên'

  return (
    <section
      aria-labelledby="profile-hero-name"
      className="cbt-surface ed-rise min-w-0 p-6 lg:sticky lg:top-6"
    >
      <div className="flex flex-wrap items-center gap-4 lg:flex-col lg:items-start">
        <div
          aria-hidden="true"
          className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-brand-600 text-3xl font-semibold tracking-[-0.02em] text-white"
        >
          {initials(profile.fullName ?? '')}
        </div>
        <div className="min-w-0 max-w-full flex-1">
          <p className="text-sm font-semibold text-brand-700">Tài khoản</p>
          <h1
            id="profile-hero-name"
            className="mt-1 break-words text-2xl font-semibold leading-tight tracking-tight text-slate-900"
          >
            {name}
          </h1>
          {profile.email ? (
            <p className="mt-1 truncate text-sm text-slate-600">{profile.email}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-8">
        <div
          role="progressbar"
          aria-label="Mức độ đầy đủ của hồ sơ"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-1.5 overflow-hidden rounded-full bg-slate-900/[0.08]"
        >
          <div
            className="h-full rounded-full bg-brand-600 transition-[width] duration-500"
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="mt-2 text-sm text-slate-600">
          {missing.length === 0 ? (
            'Hồ sơ của bạn đã đầy đủ.'
          ) : (
            <>
              Đã điền <span className="font-semibold tabular-nums text-slate-900">{filled}</span> /{' '}
              <span className="tabular-nums">{total}</span> mục. Còn thiếu: {missing.join(', ')}.
            </>
          )}
        </p>
      </div>
    </section>
  )
}
