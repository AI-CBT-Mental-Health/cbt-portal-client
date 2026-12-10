/**
 * @file ChatUnlockGate — cổng chặn gửi tin khi vault E2E đang khoá.
 *
 * Hiện khi trình duyệt chưa được ghi nhớ hoặc không thể khôi phục khóa cục bộ.
 * Sau khi mở khóa thành công, vault ghi nhớ thiết bị để tự mở khi tải lại.
 * Composer vẫn chặn gửi khi vault chưa mở khóa.
 *
 * Đây là bản rút gọn theo style editorial của vùng chat (brand-600/eduwell),
 * dùng trực tiếp trong khung chat (cả composer lẫn hộp thoại quản lý khoá).
 *
 * Sau khi mở khoá thành công → `onUnlocked()` để ChatThread chạy lại việc xác
 * định strategy (composer trở lại bình thường, tin gửi đi được mã hoá).
 */
import { AlertCircle, KeyRound, Lock } from 'lucide-react'
import { useState } from 'react'

import { ChatKeyRecoveryFlow } from './ChatKeyRecoveryFlow'
import { ChatKeyRotationFlow } from './ChatKeyRotationFlow'

import { Button, Input, Label } from '@/components/ui'
import { notify } from '@/components/ui/notify'
import { migrateLegacyVault, unlockVault } from '@/features/chat/domain/keyVault'

export function ChatUnlockGate({ userId, onUnlocked, missingLocalVault = false }) {
  const [vaultMissing, setVaultMissing] = useState(false)
  const needsRecovery = missingLocalVault || vaultMissing
  const [recoveryMode, setRecoveryMode] = useState(null)
  const activeRecoveryMode = recoveryMode || (needsRecovery ? 'recover' : null)
  const [passphrase, setPassphrase] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [validationError, setValidationError] = useState(null)

  async function handleUnlock() {
    if (!passphrase) {
      setValidationError('Vui lòng nhập mật khẩu mã hoá')
      return
    }
    setValidationError(null)
    setSubmitting(true)
    try {
      await unlockVault(userId, passphrase)
      onUnlocked?.()
    } catch (e) {
      if (e?.code === 'VAULT_NOT_FOUND') {
        setVaultMissing(true)
        setPassphrase('')
        setRecoveryMode('recover')
      } else if (e?.code === 'VAULT_LEGACY') {
        // Bản ghi cũ chưa mã hoá → migrate rồi mở khoá.
        try {
          await migrateLegacyVault(userId, passphrase)
          await unlockVault(userId, passphrase)
          onUnlocked?.()
        } catch (err) {
          notify.error(err?.message || 'Không thể mở khoá key')
        }
      } else {
        notify.error(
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
            {needsRecovery
              ? 'Trình duyệt này chưa có khóa mã hóa'
              : 'Khoá mã hoá đang đóng — cần mở khoá để gửi tin'}
          </p>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-600">
            {needsRecovery
              ? 'Chỉ nhập PIN không thể khôi phục khóa trên trình duyệt này. Dùng tệp hoặc bộ mã khôi phục đã lưu cùng PIN ban đầu để giữ quyền đọc tin nhắn cũ. Nếu thiết bị cũ vẫn dùng được, hãy giữ dữ liệu trình duyệt ở đó.'
              : 'Nhập PIN để mở khóa đã lưu trên trình duyệt này. Thiết bị sẽ được ghi nhớ để bạn không phải nhập lại khi mở chat.'}
          </p>
        </div>
      </div>

      {!needsRecovery && (
        <>
          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <Label htmlFor="chat-unlock-pass" required className="text-[12px] text-slate-600">
                PIN 6 số hoặc mật khẩu cũ
              </Label>
              <Input
                id="chat-unlock-pass"
                type="password"
                required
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

          <Button
            type="button"
            variant="ghost"
            className="mt-2 text-sm text-brand-700"
            disabled={submitting}
            onClick={() => setRecoveryMode(recoveryMode ? null : 'options')}
          >
            {recoveryMode ? 'Quay lại mở khóa' : 'Quên PIN / mật khẩu?'}
          </Button>
        </>
      )}
      {activeRecoveryMode && (
        <div className="mt-3 space-y-3 border-t border-brand-200 pt-3">
          <p className="text-sm text-slate-600">
            Nếu còn PIN ban đầu, dùng bộ mã khôi phục để lấy lại khóa. Nếu quên PIN, bạn có thể tạo
            khóa và PIN mới; tin nhắn được mã hóa bằng khóa cũ sẽ không đọc lại được.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => setRecoveryMode('recover')}>
              Dùng bộ mã khôi phục
            </Button>
            <Button type="button" variant="outline" onClick={() => setRecoveryMode('reset')}>
              Tạo khóa và PIN mới
            </Button>
          </div>
          {activeRecoveryMode === 'recover' && (
            <ChatKeyRecoveryFlow userId={userId} onDone={onUnlocked} />
          )}
          {activeRecoveryMode === 'reset' && (
            <ChatKeyRotationFlow
              userId={userId}
              onDone={onUnlocked}
              onCancel={() => setRecoveryMode('options')}
            />
          )}
        </div>
      )}
      {validationError && (
        <p
          className="mt-2 flex items-center gap-1.5 text-[12.5px] font-medium text-red-700"
          data-testid="chat-unlock-error"
        >
          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
          {validationError}
        </p>
      )}
    </div>
  )
}
