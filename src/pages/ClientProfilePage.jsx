import { Save, UserRound } from 'lucide-react'
import { useState } from 'react'

import { useToastStore } from '@/app/providers/toastStore'
import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import {
  useAccountProfile,
  useUpdateAccountProfile,
} from '@/features/account/data/useAccountProfile'
import { IdentityEditor } from '@/features/account/ui/IdentityEditor'
import { ProfileHero } from '@/features/account/ui/ProfileHero'

const EMPTY_FORM = {
  fullName: '',
  nickname: '',
  phone: '',
  age: '',
  gender: '',
  occupation: '',
}

/** Radix Select không cho `value=""`, nên "chưa cung cấp" dùng sentinel này. */
const NONE = 'none'
/** Chọn "Khác" để tự nhập nghề nghiệp không có trong danh sách. */
const OTHER = 'other'

const MIN_AGE = 10
const MAX_AGE = 100
const AGE_OPTIONS = Array.from({ length: MAX_AGE - MIN_AGE + 1 }, (_, i) => String(MIN_AGE + i))

const GENDER_OPTIONS = [
  { value: 'female', label: 'Nữ' },
  { value: 'male', label: 'Nam' },
  { value: 'other', label: 'Khác' },
  { value: 'prefer_not_to_say', label: 'Không muốn trả lời' },
]

const OCCUPATION_OPTIONS = [
  'Học sinh',
  'Sinh viên',
  'Nhân viên văn phòng',
  'Kỹ sư / Công nghệ thông tin',
  'Giáo viên / Giảng viên',
  'Nhân viên y tế',
  'Kinh doanh / Buôn bán',
  'Lao động tự do',
  'Nội trợ',
  'Đã nghỉ hưu',
  'Chưa có việc làm',
]

const SELECT_TRIGGER_CLASS =
  'h-11 rounded-xl border-slate-300 px-3.5 text-base focus:ring-4 focus:ring-brand-600/20 sm:text-sm'

/** Tuổi: danh sách 10–100. Giá trị đã lưu nằm ngoài khoảng này vẫn được giữ lại trong danh sách. */
function AgeSelect({ id, value, onChange }) {
  const current = value === '' || value == null ? '' : String(value)
  const options =
    current && !AGE_OPTIONS.includes(current)
      ? [...AGE_OPTIONS, current].sort((a, b) => Number(a) - Number(b))
      : AGE_OPTIONS
  return (
    <Select value={current || NONE} onValueChange={(next) => onChange(next === NONE ? '' : next)}>
      <SelectTrigger id={id} className={SELECT_TRIGGER_CLASS}>
        <SelectValue placeholder="Chưa cung cấp" />
      </SelectTrigger>
      <SelectContent className="max-h-72">
        <SelectItem value={NONE}>Chưa cung cấp</SelectItem>
        {options.map((age) => (
          <SelectItem key={age} value={age}>
            {age}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/**
 * Nghề nghiệp: chọn từ danh sách gợi ý, hoặc "Khác" để tự nhập. Backend lưu
 * chuỗi tự do (tối đa 255 ký tự) nên giá trị cũ không nằm trong danh sách sẽ
 * tự mở sẵn ô nhập, không bị mất.
 */
function OccupationField({ id, value, onChange }) {
  const [customMode, setCustomMode] = useState(!!value && !OCCUPATION_OPTIONS.includes(value))
  const selectValue = customMode ? OTHER : value || NONE

  function handleSelect(next) {
    if (next === OTHER) {
      setCustomMode(true)
      if (OCCUPATION_OPTIONS.includes(value)) onChange('')
      return
    }
    setCustomMode(false)
    onChange(next === NONE ? '' : next)
  }

  return (
    <div className="space-y-2">
      <Select value={selectValue} onValueChange={handleSelect}>
        <SelectTrigger id={id} className={SELECT_TRIGGER_CLASS}>
          <SelectValue placeholder="Chưa cung cấp" />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          <SelectItem value={NONE}>Chưa cung cấp</SelectItem>
          {OCCUPATION_OPTIONS.map((job) => (
            <SelectItem key={job} value={job}>
              {job}
            </SelectItem>
          ))}
          <SelectItem value={OTHER}>Khác…</SelectItem>
        </SelectContent>
      </Select>
      {customMode ? (
        <Input
          aria-label="Nghề nghiệp khác"
          placeholder="Nhập nghề nghiệp của bạn"
          maxLength={255}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : null}
    </div>
  )
}

export function ClientProfilePage() {
  const { data: profile, isLoading, isError } = useAccountProfile()
  const updateProfile = useUpdateAccountProfile()
  const push = useToastStore((state) => state.push)
  const [draft, setDraft] = useState(null)
  const [now] = useState(() => Date.now())
  const form =
    draft ??
    (profile
      ? {
          fullName: profile.fullName ?? '',
          nickname: profile.nickname ?? '',
          phone: profile.phone ?? '',
          age: profile.age ?? '',
          gender: profile.gender ?? '',
          occupation: profile.occupation ?? '',
        }
      : EMPTY_FORM)

  const update = (key, value) => setDraft((current) => ({ ...form, ...current, [key]: value }))
  const submit = async (event) => {
    event.preventDefault()
    // `nickname` là bắt buộc (NOT NULL ở DB) — không cho gửi rỗng.
    const nickname = form.nickname.trim()
    if (nickname.length < 2) {
      push('error', 'Biệt danh tối thiểu 2 ký tự.')
      return
    }
    try {
      await updateProfile.mutateAsync({
        fullName: form.fullName.trim(),
        nickname,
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
    <div className="care-profile-page mx-auto grid w-full max-w-6xl items-start gap-6 py-6 sm:py-8 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
      <div className="space-y-6">
        <ProfileHero profile={profile} />
        <IdentityEditor />
      </div>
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
              <Label htmlFor="profile-nickname">Biệt danh (hiển thị trong hộp chat)</Label>
              <Input
                id="profile-nickname"
                disabled={Boolean(
                  profile.nicknameChangeAvailableAt &&
                  new Date(profile.nicknameChangeAvailableAt).getTime() > now,
                )}
                maxLength={100}
                placeholder="Ví dụ: Bông"
                value={form.nickname}
                onChange={(e) => update('nickname', e.target.value)}
              />
              <p className="text-xs text-slate-500">
                Tên pháp lý của bạn không bao giờ hiển thị trong hộp chat — người khác chỉ thấy biệt
                danh này.
              </p>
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
              <AgeSelect id="profile-age" value={form.age} onChange={(age) => update('age', age)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-gender">Giới tính</Label>
              <Select
                value={form.gender || NONE}
                onValueChange={(next) => update('gender', next === NONE ? '' : next)}
              >
                <SelectTrigger id="profile-gender" className={SELECT_TRIGGER_CLASS}>
                  <SelectValue placeholder="Chưa cung cấp" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Chưa cung cấp</SelectItem>
                  {GENDER_OPTIONS.map((g) => (
                    <SelectItem key={g.value} value={g.value}>
                      {g.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-occupation">Nghề nghiệp</Label>
              <OccupationField
                id="profile-occupation"
                value={form.occupation}
                onChange={(job) => update('occupation', job)}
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
