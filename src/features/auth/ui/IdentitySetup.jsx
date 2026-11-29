import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { Button, Input, Label } from '@/components/ui'
import { apiFetch } from '@/core/http/httpClient'
import { useAuthStore } from '@/stores/authStore'

export function IdentitySetup({ user }) {
  const cache = useQueryClient()
  const [nickname, setNickname] = useState(user.nickname || '')
  const [code, setCode] = useState((user.uniqueCode || '').trim().toLowerCase().replace(/^@/, ''))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await apiFetch('/account/identity', {
        method: 'POST',
        body: { nickname: nickname.trim(), uniqueCode: code.toLowerCase().trim() },
      })
      if (result.identity) {
        const savedUser = { ...user, ...result.identity }
        useAuthStore.getState().setUser(savedUser)
        cache.setQueryData(['auth', 'me'], savedUser)
      }
      await cache.invalidateQueries({ queryKey: ['auth', 'me'] })
    } catch (err) {
      setError(err.message || 'Không lưu được danh tính. Vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-10">
      <form
        onSubmit={submit}
        className="w-full max-w-lg space-y-5 rounded-lg border border-slate-200 bg-white p-6 sm:p-8"
      >
        <div className="care-logo-frame">
          <img src="/images/header-logo.png" alt="MIND" />
        </div>
        <h1 className="text-2xl font-semibold">Chọn danh tính của bạn</h1>
        <p className="text-sm leading-relaxed text-slate-600">
          Client và tham vấn viên chỉ nhìn thấy biệt danh và @id của nhau. Chọn biệt danh không chứa
          họ tên thật. Bạn chỉ cần thiết lập một lần. Biệt danh có thể đổi sau 7 ngày, @id sau 14
          ngày trong hồ sơ tài khoản.
        </p>
        <div className="space-y-2">
          <Label htmlFor="identity-nickname">Biệt danh</Label>
          <Input
            id="identity-nickname"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            required
            minLength={2}
            maxLength={100}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="identity-code">Mã @id duy nhất</Label>
          <div className="flex items-center gap-2">
            <span aria-hidden="true">@</span>
            <Input
              id="identity-code"
              value={code}
              onChange={(e) => setCode(e.target.value.trim().toLowerCase().replace(/^@/, ''))}
              required
              pattern="[a-z0-9][a-z0-9._-]{2,30}"
              minLength={3}
              maxLength={31}
              aria-describedby="identity-code-help"
            />
          </div>
          <p id="identity-code-help" className="text-xs text-slate-500">
            3–31 ký tự sau dấu @: chữ thường không dấu, số, dấu chấm, gạch ngang hoặc gạch dưới.
          </p>
        </div>
        <div className="rounded-lg bg-brand-50 p-4 text-brand-800">
          <p className="text-xs">Người khác sẽ nhìn thấy</p>
          <p className="mt-1 font-semibold">
            {nickname || 'Biệt danh'} <span className="font-normal">(@{code || 'ma-cua-ban'})</span>
          </p>
        </div>
        {error && (
          <p role="alert" className="text-sm text-rose-700">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" variant="brand" disabled={busy}>
          {busy ? 'Đang lưu…' : 'Xác nhận và tiếp tục'}
        </Button>
      </form>
    </main>
  )
}
