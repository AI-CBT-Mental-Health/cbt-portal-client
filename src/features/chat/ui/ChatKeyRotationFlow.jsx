/**
 * @file ChatKeyRotationFlow — xoay khoá E2E ngay trong khung chat.
 *
 * Xoay khoá ⇒ CK của các tin nhắn CŨ đã wrap bằng khoá cũ → lịch sử trước
 * thời điểm này không đọc lại được. Vì vậy flow bắt buộc:
 *
 * 1. Xác nhận bằng cách gõ đúng `ROTATION_CONFIRM_WORD`.
 * 2. Nhập passphrase mới → sinh keypair MỚI + mnemonic bộ mã khôi phục mới.
 * 3. Gửi `POST /crypto/setup` với `isRotation: true` → BE soft-delete khoá cũ,
 *    audit `crypto_key_rotated`; FE lưu private key mới vào vault IndexedDB.
 *
 * @see features/chat/ui/ChatKeyDialog.jsx
 */
import { AlertCircle, CheckCircle2, KeyRound } from 'lucide-react'
import { useState } from 'react'

import { ROTATION_CONFIRM_WORD, ROTATION_WARNINGS } from '../domain/keyRotation.js'
import { downloadRecoveryFile, recoveryCode } from '../domain/recoveryFile'

import { Button, Input, Label } from '@/components/ui'
import { notify } from '@/components/ui/notify'
import { apiFetch } from '@/core/http/httpClient'
import {
  bytesToBase64,
  generateKeypair,
  getSetupChallenge,
  postSetup,
  savePrivateKey,
} from '@/features/chat/domain/cryptoClient'

/**
 * @param {Object} props
 * @param {string} props.userId
 * @param {() => void} props.onDone — gọi sau khi xoay xong (refresh strategy).
 * @param {() => void} [props.onCancel]
 */
export function ChatKeyRotationFlow({ userId, onDone, onCancel }) {
  const [step, setStep] = useState(
    /** @type {'confirm'|'passphrase'|'mnemonic'|'done'} */ ('confirm'),
  )
  const [typed, setTyped] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [passphraseConfirm, setPassphraseConfirm] = useState('')
  const [mnemonic, setMnemonic] = useState('')
  const [confirmSaved, setConfirmSaved] = useState(false)
  const [bundle, setBundle] = useState(/** @type {any} */ (null))
  const [submitting, setSubmitting] = useState(false)
  const [validationError, setValidationError] = useState(/** @type {string|null} */ (null))

  const confirmed = typed.trim() === ROTATION_CONFIRM_WORD

  async function handleGenerateNewKey() {
    if (!/^\d{6}$/.test(passphrase)) {
      setValidationError('Mã PIN phải gồm đúng 6 chữ số')
      return
    }
    if (passphrase !== passphraseConfirm) {
      setValidationError('Mật khẩu bảo vệ và xác nhận không khớp')
      return
    }
    setValidationError(null)
    setSubmitting(true)
    try {
      const { mode } = await getSetupChallenge(apiFetch)
      if (mode === 'off') {
        notify.error('Máy chủ đang tắt mã hoá E2E — không thể xoay khoá.')
        return
      }
      const generated = await generateKeypair(passphrase)
      setBundle(generated)
      setMnemonic(generated.mnemonic)
      setStep('mnemonic')
    } catch (e) {
      notify.error(e?.message || 'Không tạo được khoá mới')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSaveNewKey() {
    if (!confirmSaved) {
      setValidationError('Vui lòng xác nhận đã lưu bộ mã khôi phục trước khi tiếp tục')
      return
    }
    if (!bundle) {
      notify.error('Phiên thiết lập đã hết hạn — vui lòng thử lại.')
      return
    }
    setValidationError(null)
    setSubmitting(true)
    try {
      const { recoveryHash, keys } = bundle
      const { keyId } = await postSetup(apiFetch, {
        publicKey: bytesToBase64(keys.x25519.publicKey),
        signingPublicKey: bytesToBase64(keys.ed25519.publicKey),
        recoveryHash: bytesToBase64(recoveryHash),
        isRotation: true,
      })
      await savePrivateKey(userId, keys, keyId, passphrase)
      setBundle(null)
      setMnemonic('')
      setPassphrase('')
      setPassphraseConfirm('')
      setStep('done')
      notify.success(
        'Đã xoay khoá thành công. Khoá mới đã được lưu và vault đã mở. Lịch sử chat trước thời điểm này sẽ không đọc lại được.',
      )
      onDone?.()
    } catch (e) {
      notify.error(e?.message || 'Xoay khoá thất bại')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-4" data-testid="chat-key-rotation-flow">
      {validationError && (
        <p
          className="flex items-start gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-[12.5px] font-medium text-red-700"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {validationError}
        </p>
      )}

      {step === 'confirm' && (
        <>
          <ul className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[13px] leading-relaxed text-amber-900">
            {ROTATION_WARNINGS.map((w) => (
              <li key={w} className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{w}</span>
              </li>
            ))}
          </ul>
          <div>
            <Label
              htmlFor="chat-rotation-confirm"
              required
              className="text-[12.5px] text-slate-600"
            >
              Gõ <strong>{ROTATION_CONFIRM_WORD}</strong> để xác nhận
            </Label>
            <Input
              id="chat-rotation-confirm"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={ROTATION_CONFIRM_WORD}
              autoComplete="off"
              spellCheck={false}
              className="mt-1.5 h-9 text-[13px]"
              data-testid="key-rotation-confirm-input"
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            {onCancel && (
              <Button variant="outline" onClick={onCancel} size="sm">
                Huỷ
              </Button>
            )}
            <Button
              variant="destructive"
              size="sm"
              disabled={!confirmed}
              onClick={() => {
                setValidationError(null)
                setStep('passphrase')
              }}
              data-testid="key-rotation-confirm-button"
            >
              Xoay khoá
            </Button>
          </div>
        </>
      )}

      {step === 'passphrase' && (
        <>
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-[12.5px] leading-relaxed text-amber-900">
            Khoá mới dùng mật khẩu bảo vệ mới. Lịch sử chat cũ sẽ không đọc lại được.
          </p>
          <div>
            <Label htmlFor="chat-rot-pass" required className="text-[12.5px] text-slate-600">
              Mật khẩu bảo vệ mới
            </Label>
            <Input
              id="chat-rot-pass"
              inputMode="numeric"
              maxLength={6}
              placeholder="PIN mới gồm 6 chữ số"
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              autoComplete="new-password"
              className="mt-1.5 h-9 text-[13px]"
              required
            />
          </div>
          <div>
            <Label
              htmlFor="chat-rot-pass-confirm"
              required
              className="text-[12.5px] text-slate-600"
            >
              Xác nhận mật khẩu bảo vệ
            </Label>
            <Input
              id="chat-rot-pass-confirm"
              type="password"
              value={passphraseConfirm}
              onChange={(e) => setPassphraseConfirm(e.target.value)}
              autoComplete="new-password"
              className="mt-1.5 h-9 text-[13px]"
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setStep('confirm')}>
              Quay lại
            </Button>
            <Button size="sm" onClick={handleGenerateNewKey} disabled={submitting}>
              {submitting ? 'Đang sinh khoá…' : 'Tiếp tục'}
            </Button>
          </div>
        </>
      )}

      {step === 'mnemonic' && (
        <>
          <p className="text-[13px] leading-relaxed text-slate-700">
            Ghi lại bộ mã khôi phục dự phòng mới này. Từ cũ KHÔNG còn dùng được.
          </p>
          <p className="break-all rounded-lg border border-amber-200 bg-amber-50 p-3 font-mono text-sm">
            {recoveryCode(mnemonic)}
          </p>
          <Button
            variant="outline"
            onClick={() => {
              try {
                downloadRecoveryFile(mnemonic)
                setConfirmSaved(true)
              } catch {
                notify.error('Không tải được tệp. Vui lòng lưu bộ mã đang hiển thị.')
              }
            }}
          >
            Tải bộ mã khôi phục (.txt)
          </Button>
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-[12.5px] leading-relaxed text-amber-900">
            bộ mã khôi phục này chỉ hiển thị <strong>một lần duy nhất</strong>. Không lưu lại thì
            bạn sẽ không khôi phục được khoá.
          </p>
          <label htmlFor="chat-rot-mnemonic-saved" className="flex items-center gap-2 text-[13px]">
            <input
              id="chat-rot-mnemonic-saved"
              type="checkbox"
              checked={confirmSaved}
              onChange={(e) => setConfirmSaved(e.target.checked)}
            />
            Tôi đã lưu bộ mã khôi phục vào nơi an toàn
          </label>
          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={handleSaveNewKey}
              disabled={!confirmSaved || submitting}
              data-testid="chat-key-rotation-save"
            >
              {submitting ? 'Đang lưu…' : 'Hoàn tất xoay khoá'}
            </Button>
          </div>
        </>
      )}

      {step === 'done' && (
        <div
          className="flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-[13px] text-emerald-800"
          data-testid="chat-key-rotation-done"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Khoá mới đã được lưu và vault đã mở. Lịch sử chat trước thời điểm này sẽ không đọc lại
            được.
          </span>
        </div>
      )}

      {step === 'done' && (
        <div className="flex justify-end">
          <Button size="sm" onClick={onCancel} data-testid="chat-key-rotation-close">
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            Xong
          </Button>
        </div>
      )}
    </div>
  )
}
