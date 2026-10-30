import { useState } from 'react'
import { Save, UserRound } from 'lucide-react'

import { useToastStore } from '@/app/providers/toastStore'
import { Button, EditorialHero, Input, Label } from '@/components/ui'
import {
  useAccountProfile,
  useUpdateAccountProfile,
} from '@/features/account/data/useAccountProfile'

const EMPTY_FORM = { fullName: '', phone: '', age: '', gender: '', occupation: '' }

export function ClientProfilePage() {
  const { data: profile, isLoading, isError } = useAccountProfile()
  const updateProfile = useUpdateAccountProfile()
  const push = useToastStore((state) => state.push)
  const [draft, setDraft] = useState(null)
  const form =
    draft ??
    (profile
      ? {
          fullName: profile.fullName ?? '',
          phone: profile.phone ?? '',
          age: profile.age ?? '',
          gender: profile.gender ?? '',
          occupation: profile.occupation ?? '',
        }
      : EMPTY_FORM)

  const update = (key, value) => setDraft((current) => ({ ...form, ...current, [key]: value }))
  const submit = async (event) => {
    event.preventDefault()
    try {
      await updateProfile.mutateAsync({
        fullName: form.fullName.trim(),
        phone: form.phone.trim() || null,
        age: form.age === '' ? null : Number(form.age),
        gender: form.gender || null,
        occupation: form.occupation.trim() || null,
      })
      setDraft(null)
      push('success', 'Đã cập nhật hồ sơ.')
    } catch (error) {
      push('error', error?.message || 'Không cập nhật được hồ sơ.')
    }
  }

  if (isLoading)
    return (
      <p className="py-10 text-center text-sm text-slate-500" role="status">
        Đang tải hồ sơ…
      </p>
    )
  if (isError || !profile)
    return (
      <p role="alert" className="py-10 text-center text-sm text-rose-700">
        Không tải được hồ sơ. Vui lòng tải lại trang.
      </p>
    )

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8 py-6 sm:py-8">
      <EditorialHero
        eyebrow="Tài khoản"
        title="Hồ sơ"
        em="cá nhân"
        description="Cập nhật thông tin liên hệ và thông tin cá nhân của bạn."
      />
      <form onSubmit={submit} className="space-y-6">
        <section className="cbt-surface cbt-reveal space-y-5 p-6 sm:p-8">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-[-0.01em] text-slate-900">
            <UserRound className="h-5 w-5 text-brand-700" strokeWidth={1.75} aria-hidden="true" />
            Thông tin cá nhân
          </h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="profile-name">Họ và tên</Label>
              <Input
                id="profile-name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={255}
                value={form.fullName}
                onChange={(e) => update('fullName', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-email">Email</Label>
              <Input id="profile-email" type="email" value={profile.email ?? ''} disabled />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-phone">Số điện thoại</Label>
              <Input
                id="profile-phone"
                type="tel"
                autoComplete="tel"
                maxLength={20}
                value={form.phone}
                onChange={(e) => update('phone', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-age">Tuổi</Label>
              <Input
                id="profile-age"
                type="number"
                min="1"
                max="120"
                value={form.age}
                onChange={(e) => update('age', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-gender">Giới tính</Label>
              <select
                id="profile-gender"
                className="flex h-11 w-full rounded-xl border border-slate-300 bg-[var(--color-surface)] px-3.5 text-base transition-[border-color,box-shadow] duration-150 focus-visible:border-brand-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-600/20 sm:text-sm"
                value={form.gender}
                onChange={(e) => update('gender', e.target.value)}
              >
                <option value="">Chưa cung cấp</option>
                <option value="female">Nữ</option>
                <option value="male">Nam</option>
                <option value="other">Khác</option>
                <option value="prefer_not_to_say">Không muốn trả lời</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-occupation">Nghề nghiệp</Label>
              <Input
                id="profile-occupation"
                maxLength={255}
                value={form.occupation}
                onChange={(e) => update('occupation', e.target.value)}
              />
            </div>
          </div>
        </section>
        <div className="flex justify-end">
          <Button
            type="submit"
            variant="brand"
            disabled={updateProfile.isPending}
            className="gap-2"
          >
            <Save className="h-4 w-4" />
            {updateProfile.isPending ? 'Đang lưu…' : 'Lưu thay đổi'}
          </Button>
        </div>
      </form>
    </div>
  )
}
