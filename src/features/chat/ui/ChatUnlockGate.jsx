/**
 * @file ChatUnlockGate — cổng chặn gửi tin khi vault E2E đang khoá.
 *
 * FAIL-CLOSED UX: sau khi reload trang, private key chỉ còn nằm trong RAM khi
 * vault được mở khoá bằng passphrase. Nếu gửi đi lúc đó, tin sẽ đến server
 * dạng plaintext dù người dùng tin là đã mã hoá → ta KHÔNG cho gửi, mà hiện
 * cổng mở khoá ngay trong vùng composer.
 *
 * Đây là bản rút gọn theo style editorial của vùng chat (brand-600/eduwell),
 * dùng trực tiếp trong khung chat (cả composer lẫn hộp thoại quản lý khoá).
 *
 * Sau khi mở khoá thành công → `onUnlocked()` để ChatThread chạy lại việc xác
 * định strategy (composer trở lại bình thường, tin gửi đi được mã hoá).
 */
import { AlertCircle, KeyRound, Lock } from 'lucide-react'
import { useState } from 'react'

import { Button, Input, Label } from '@/components/ui'
import { migrateLegacyVault, unlockVault } from '@/features/chat/domain/keyVault'

export function ChatUnlockGate({ userId, onUnlocked }) {
  const [passphrase, setPassphrase] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  async function handleUnlock() {
    if (!passphrase) {
      setError('Vui lòng nhập mật khẩu mã hoá')
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      await unlockVault(userId, passphrase)
      onUnlocked?.()
    } catch (e) {
      if (e?.code === 'VAULT_LEGACY') {
        // Bản ghi cũ chưa mã hoá → migrate rồi mở khoá.
        try {
          await migrateLegacyVault(userId, passphrase)
          await unlockVault(userId, passphrase)
          onUnlocked?.()
        } catch (err) {
          setError(err?.message || 'Không thể mở khoá key')
        }
      } else {
        setError(
          e?.code === 'WRONG_PASSPHRASE'
            ? 'Mật khẩu bảo vệ không đúng'
            : e?.message || 'Không thể mở khoá key',
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="rounded-2xl border border-brand-200 bg-brand-50/40 px-3.5 py-3"
      data-testid="chat-unlock-gate"
      role="note"
    >
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-eduwell text-white shadow-glow-brand">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-semibold leading-tight text-slate-900">
            Khoá mã hoá đang đóng — cần mở khoá để gửi tin
          </p>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-600">
            Tin nhắn sẽ KHÔNG được gửi dạng văn bản thường. Nhập mật khẩu mã hoá để mở khoá key E2E
            của bạn trước khi gửi.
          </p>
        </div>
      </div>

      <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <Label htmlFor="chat-unlock-pass" className="text-[12px] text-slate-600">
            PIN 6 số hoặc mật khẩu cũ
          </Label>
          <Input
            id="chat-unlock-pass"
            type="password"
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleUnlock()
              }
            }}
            autoComplete="current-password"
            placeholder="Nhập PIN hoặc mật khẩu đã thiết lập"
            className="mt-1 h-9 text-[13px]"
            data-testid="chat-unlock-input"
          />
        </div>
        <Button
          onClick={handleUnlock}
          disabled={submitting}
          className="h-9 shrink-0 rounded-full px-4 text-[13px]"
          data-testid="chat-unlock-submit"
        >
          <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
          {submitting ? 'Đang mở khoá…' : 'Mở khoá'}
        </Button>
      </div>

      {error && (
        <p
          className="mt-2 flex items-center gap-1.5 text-[12.5px] font-medium text-red-700"
          data-testid="chat-unlock-error"
        >
          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  )
}
