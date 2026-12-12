import { AtSign, Tag } from 'lucide-react'
import { useState } from 'react'

import { useAccountProfile, useUpdateAccountProfile } from '../data/useAccountProfile'

import { Button, Input, Label } from '@/components/ui'
import { notify } from '@/components/ui/notify'

/**
 * @file IdentityEditor — đổi biệt danh và @id.
 *
 * Hai giá trị này dễ bị hiểu lẫn, nên mỗi ô có một thẻ giải thích riêng: dùng
 * để làm gì, có trùng được không, và khi nào đổi được. Trước đây chỉ một dòng
 * gộp chung khiến người dùng không biết chọn cái nào để gõ.
 */
export function IdentityEditor() {
  const { data: profile } = useAccountProfile()
  const save = useUpdateAccountProfile()
  const [draft, setDraft] = useState(null)
  const [now] = useState(() => Date.now())
  if (!profile) return null
  const form = draft ?? { nickname: profile.nickname, uniqueCode: profile.uniqueCode }
  const locked = (date) => Boolean(date && new Date(date).getTime() > now)
  async function submit(event) {
    event.preventDefault()
    try {
      await save.mutateAsync({ nickname: form.nickname.trim(), uniqueCode: form.uniqueCode.trim() })
      setDraft(null)
      notify.success('Đã lưu danh tính.')
    } catch (error) {
      notify.error(error?.message || 'Không lưu được danh tính.')
    }
  }
  return (
    <form onSubmit={submit} className="cbt-surface space-y-5 p-6">
      <div>
        <h2 className="text-lg font-semibold">Biệt danh và @id</h2>
        <p className="mt-1 text-sm text-slate-600">
          Hai thông tin này hiển thị cho khách hàng thay cho tên pháp lý của bạn.
        </p>
      </div>

      {/* Một cột: khối này nằm trong cột hồ sơ rộng 320px, chia 2 cột sẽ ép
          mỗi thẻ còn ~127px và chữ xuống dòng liên tục. */}
      <div className="grid gap-4">
        <IdentityFieldCard
          icon={Tag}
          title="Biệt danh"
          summary="Tên ngắn khách hàng thấy khi chat và xem hồ sơ."
          points={[
            'Có thể trùng với người khác.',
            'Đổi được sau mỗi 7 ngày.',
            'Hiện ở tiêu đề chat, gợi ý và lịch hẹn.',
          ]}
          id="edit-identity-nickname"
          label="Biệt danh"
          value={form.nickname ?? ''}
          disabled={locked(profile.nicknameChangeAvailableAt)}
          minLength={2}
          maxLength={100}
          placeholder="Ví dụ: Cô Linh"
          available={profile.nicknameChangeAvailableAt}
          onChange={(value) => setDraft({ ...form, nickname: value })}
        />
        <IdentityFieldCard
          icon={AtSign}
          title="Mã @id"
          summary="Mã định danh duy nhất để tìm đúng bạn."
          points={[
            'Không trùng ai và không đổi sang mã đã có người dùng.',
            'Đổi được sau mỗi 14 ngày.',
            'Dùng khi khách hàng tìm bạn bằng mã hoặc mở hồ sơ.',
          ]}
          id="edit-identity-uniqueCode"
          label="Mã @id duy nhất"
          value={form.uniqueCode ?? ''}
          disabled={locked(profile.uniqueCodeChangeAvailableAt)}
          minLength={3}
          maxLength={32}
          placeholder="Ví dụ: linhcbt"
          available={profile.uniqueCodeChangeAvailableAt}
          onChange={(value) => setDraft({ ...form, uniqueCode: value })}
        />
      </div>

      <Button
        type="submit"
        disabled={
          save.isPending ||
          (locked(profile.nicknameChangeAvailableAt) && locked(profile.uniqueCodeChangeAvailableAt))
        }
      >
        {save.isPending ? 'Đang lưu...' : 'Lưu danh tính'}
      </Button>
    </form>
  )
}

function IdentityFieldCard({
  icon: Icon,
  title,
  summary,
  points,
  id,
  label,
  value,
  disabled,
  minLength,
  maxLength,
  placeholder,
  available,
  onChange,
}) {
  const locked = disabled && available
  return (
    <div className="space-y-3 rounded-xl border border-slate-900/[0.07] p-4">
      <div className="flex items-start gap-2">
        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">{title}</p>
          <p className="text-[13px] text-slate-600">{summary}</p>
        </div>
      </div>
      <ul className="space-y-1 text-[12px] text-slate-500">
        {points.map((point) => (
          <li key={point} className="flex gap-1.5">
            <span aria-hidden="true" className="text-slate-300">
              •
            </span>
            <span>{point}</span>
          </li>
        ))}
      </ul>
      <div className="space-y-1.5">
        <Label htmlFor={id} required className="text-[13px] text-slate-600">
          {label}
        </Label>
        <Input
          id={id}
          value={value}
          disabled={disabled}
          required
          minLength={minLength}
          maxLength={maxLength}
          placeholder={placeholder}
          aria-describedby={`${id}-hint`}
          onChange={(event) => onChange(event.target.value)}
        />
        <p id={`${id}-hint`} className="text-[12px] text-slate-500">
          {locked
            ? `Có thể đổi từ ${new Date(available).toLocaleString('vi-VN')}.`
            : 'Bạn có thể đổi ngay bây giờ.'}
        </p>
      </div>
    </div>
  )
}
