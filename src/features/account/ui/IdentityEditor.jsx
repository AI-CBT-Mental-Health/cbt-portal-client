import { useState } from 'react'

import { useAccountProfile, useUpdateAccountProfile } from '../data/useAccountProfile'

import { Button, Input, Label } from '@/components/ui'

export function IdentityEditor() {
  const { data: profile } = useAccountProfile()
  const save = useUpdateAccountProfile()
  const [draft, setDraft] = useState(null)
  const [message, setMessage] = useState('')
  const [now] = useState(() => Date.now())
  if (!profile) return null
  const form = draft ?? { nickname: profile.nickname, uniqueCode: profile.uniqueCode }
  const locked = (date) => Boolean(date && new Date(date).getTime() > now)
  async function submit(event) {
    event.preventDefault()
    setMessage('')
    try {
      await save.mutateAsync({ nickname: form.nickname.trim(), uniqueCode: form.uniqueCode.trim() })
      setDraft(null)
      setMessage('Đã lưu danh tính.')
    } catch (error) {
      setMessage(error.message || 'Không lưu được danh tính.')
    }
  }
  return (
    <form onSubmit={submit} className="cbt-surface space-y-4 p-6">
      <h2 className="text-lg font-semibold">Biệt danh và @id</h2>
      <p className="text-sm text-slate-600">
        Biệt danh có thể trùng và đổi sau 7 ngày. @id là duy nhất và đổi sau 14 ngày.
      </p>
      {[
        ['nickname', 'Biệt danh', profile.nicknameChangeAvailableAt],
        ['uniqueCode', 'Mã @id duy nhất', profile.uniqueCodeChangeAvailableAt],
      ].map(([field, label, available]) => (
        <div key={field} className="space-y-2">
          <Label htmlFor={`edit-identity-${field}`}>{label}</Label>
          <Input
            id={`edit-identity-${field}`}
            value={form[field] ?? ''}
            disabled={locked(available)}
            required
            minLength={field === 'nickname' ? 2 : 3}
            maxLength={field === 'nickname' ? 100 : 32}
            onChange={(event) => setDraft({ ...form, [field]: event.target.value })}
          />
          <p className="text-xs text-slate-500">
            {locked(available)
              ? `Có thể đổi từ ${new Date(available).toLocaleString('vi-VN')}.`
              : 'Bạn có thể đổi ngay.'}
          </p>
        </div>
      ))}
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
      <Button
        type="submit"
        disabled={
          save.isPending ||
          (locked(profile.nicknameChangeAvailableAt) && locked(profile.uniqueCodeChangeAvailableAt))
        }
      >
        Lưu danh tính
      </Button>
    </form>
  )
}
