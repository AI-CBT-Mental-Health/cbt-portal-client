import { Camera } from 'lucide-react'
import { useState } from 'react'

import { profileCompleteness } from '../domain/profileCompleteness'

import { AvatarStudioDialog } from './AvatarStudioDialog'

import { Button } from '@/components/ui'
import { UserAvatar } from '@/components/ui/user-avatar'
import { useUpdateAccountProfile } from '@/features/account/data/useAccountProfile'
import { notify } from '@/components/ui/notify'

/**
 * Hero của trang Hồ sơ: chính người dùng là nhân vật chính. Avatar là ảnh
 * nhân vật do người dùng chọn (DiceBear / ảnh Cloudinary), rơi về chữ cái đầu
 * khi chưa đặt; tên lớn, email, rồi một thanh tiến độ cho biết còn thiếu gì.
 *
 * Avatar có thể sửa được ngay tại đây (khách hàng cũng cần chỗ đổi ảnh — trước
 * đây chỉ tham vấn viên có studio avatar ở trang hồ sơ riêng).
 *
 * @param {{ profile: { fullName?: string, email?: string, avatar?: string } & Record<string, unknown> }} props
 */
export function ProfileHero({ profile }) {
  const { filled, total, percent, missing } = profileCompleteness(profile)
  const name = profile.fullName?.trim() || 'Chưa đặt tên'
  const updateProfile = useUpdateAccountProfile()
  const [studioOpen, setStudioOpen] = useState(false)

  return (
    <section
      aria-labelledby="profile-hero-name"
      className="cbt-surface ed-rise min-w-0 p-6 lg:sticky lg:top-6"
    >
      <div className="flex flex-wrap items-center gap-4 lg:flex-col lg:items-start">
        <div className="group relative shrink-0">
          <UserAvatar
            src={profile.avatar ?? null}
            name={profile.fullName ?? ''}
            size={80}
            fallbackClassName="text-3xl tracking-[-0.02em]"
          />
          <Button
            type="button"
            variant="brand"
            size="icon-sm"
            aria-label="Đổi ảnh đại diện"
            title="Đổi ảnh đại diện"
            className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full shadow-md"
            onClick={() => setStudioOpen(true)}
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
          </Button>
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

      <AvatarStudioDialog
        open={studioOpen}
        onOpenChange={setStudioOpen}
        value={profile.avatar ?? null}
        name={profile.fullName ?? ''}
        onSave={async (spec) => {
          try {
            await updateProfile.mutateAsync({ avatar: spec })
            notify.success('Đã cập nhật ảnh đại diện.')
          } catch (error) {
            notify.error(error?.message || 'Không lưu được ảnh đại diện.')
            throw error
          }
        }}
      />
    </section>
  )
}
