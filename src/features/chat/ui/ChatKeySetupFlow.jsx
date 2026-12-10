/**
 * @file ChatKeySetupFlow — thiết lập khoá E2E lần đầu NGAY TRONG khung chat.
 *
 * Không còn trang `/therapist/crypto-setup`: khối này hiện inline ở khu vực
 * soạn tin khi người dùng chưa có khoá, nên bác sĩ / bệnh nhân / giám sát
 * viên đều thiết lập được ngay nơi họ đang chat.
 *
 * Bước:
 * 1. Enter a six-digit PIN.
 * 2. Generate a recovery code and save the backup file.
 * 3. POST public key lên server + lưu private key vào vault mã hoá (IndexedDB).
 */
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from 'lucide-react'
import { useState } from 'react'

import { downloadRecoveryFile, recoveryCode } from '../domain/recoveryFile'

import { Button, Label } from '@/components/ui'
import { notify } from '@/components/ui/notify'
import { apiFetch } from '@/core/http/httpClient'
import {
  bytesToBase64,
  generateKeypair,
  getSetupChallenge,
  postSetup,
  savePrivateKey,
} from '@/features/chat/domain/cryptoClient'

function PinInput({ id, value, onChange, disabled, testId, required }) {
  const [focused, setFocused] = useState(false)
  return (
    <div className="relative mt-2 w-full max-w-[320px]">
      <div className="grid grid-cols-6 gap-2" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <span
            key={index}
            className={`flex h-12 items-center justify-center rounded-lg border bg-white text-xl font-semibold text-slate-900 transition-colors ${focused && index === Math.min(value.length, 5) ? 'border-brand-600 ring-2 ring-brand-600/20' : 'border-slate-300'}`}
          >
            {value[index] ? '●' : ''}
          </span>
        ))}
      </div>
      <input
        id={id}
        type="password"
        inputMode="numeric"
        pattern="[0-9]{6}"
        maxLength={6}
        autoComplete="new-password"
        required={required}
        aria-required={required ? 'true' : undefined}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, 6))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="absolute inset-0 h-full w-full cursor-text opacity-0"
        data-testid={testId}
      />
    </div>
  )
}

/**
 * @param {Object} props
 * @param {string} props.userId
 * @param {() => void} [props.onDone] — gọi sau khi thiết lập xong (refresh strategy).
 * @param {() => void} [props.onClose] — đóng hộp thoại.
 */
export function ChatKeySetupFlow({ userId, onDone, onClose }) {
  const [step, setStep] = useState(/** @type {'passphrase'|'mnemonic'|'done'} */ ('passphrase'))
  const [passphrase, setPassphrase] = useState('')
  const [pinConfirmation, setPinConfirmation] = useState('')
  const [mnemonic, setMnemonic] = useState('')
  const [confirmSaved, setConfirmSaved] = useState(false)
  const [bundle, setBundle] = useState(/** @type {any} */ (null))
  const [submitting, setSubmitting] = useState(false)
  const [validationError, setValidationError] = useState(/** @type {string|null} */ (null))

  async function handlePassphraseNext() {
    if (!/^\d{6}$/.test(passphrase)) {
      setValidationError('Mã PIN phải gồm đúng 6 chữ số')
      return
    }
    if (passphrase !== pinConfirmation) {
      setValidationError('Mã PIN nhập lại không khớp')
      return
    }
    setValidationError(null)
    setSubmitting(true)
    try {
      const { mode } = await getSetupChallenge(apiFetch)
      if (mode === 'off') {
        notify.error('Máy chủ đang tắt mã hoá E2E — không cần thiết lập khoá.')
        return
      }
      const generated = await generateKeypair(passphrase)
      setBundle(generated)
      setMnemonic(generated.mnemonic)
      setStep('mnemonic')
    } catch (e) {
      notify.error(e?.message || 'Không tạo được khoá')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleFinish() {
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
      })
      await savePrivateKey(userId, keys, keyId, passphrase)
      setBundle(null)
      setMnemonic('')
      setPassphrase('')
      setPinConfirmation('')
      setStep('done')
      notify.success('Đã thiết lập khoá E2E. Tin nhắn giữa bạn và bệnh nhân được mã hoá đầu cuối.')
      onDone?.()
    } catch (e) {
      notify.error(e?.message || 'Thiết lập thất bại')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-3" data-testid="chat-key-setup-flow">
      {validationError && (
        <p
          className="flex items-start gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-[12.5px] font-medium text-red-700"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {validationError}
        </p>
      )}

      {step === 'passphrase' && (
        <>
          <p className="text-[12.5px] leading-relaxed text-slate-600">
            Đặt PIN 6 chữ số để mở khóa tin nhắn trên trình duyệt này. PIN có thể trùng với tài
            khoản khác; khóa của mỗi tài khoản vẫn riêng biệt.
          </p>
          <div>
            <Label htmlFor="chat-setup-pass" required className="text-[12px] text-slate-600">
              Mã PIN 6 chữ số
            </Label>
            <PinInput
              id="chat-setup-pass"
              value={passphrase}
              onChange={setPassphrase}
              disabled={submitting}
              testId="chat-key-setup-passphrase"
              required
            />
          </div>
          <div>
            <Label htmlFor="chat-setup-pin-confirm" required className="text-[12px] text-slate-600">
              Nhập lại mã PIN
            </Label>
            <PinInput
              id="chat-setup-pin-confirm"
              value={pinConfirmation}
              onChange={setPinConfirmation}
              disabled={submitting}
              required
            />
          </div>
          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={handlePassphraseNext}
              disabled={submitting}
              data-testid="chat-key-setup-next"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Đang sinh khoá…
                </>
              ) : (
                'Tiếp tục'
              )}
            </Button>
          </div>
        </>
      )}

      {step === 'mnemonic' && (
        <>
          <p className="text-[12.5px] leading-relaxed text-slate-600">
            Bộ mã khôi phục đã được tạo tự động. Lưu tệp và nhớ PIN để khôi phục trên thiết bị khác.
            Giữ tệp riêng tư, không gửi cho người khác.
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
          <label
            htmlFor="chat-setup-mnemonic-saved"
            className="flex items-center gap-2 text-[13px]"
          >
            <input
              id="chat-setup-mnemonic-saved"
              type="checkbox"
              checked={confirmSaved}
              onChange={(e) => setConfirmSaved(e.target.checked)}
            />
            Tôi đã lưu bộ mã khôi phục vào nơi an toàn
          </label>
          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={handleFinish}
              disabled={!confirmSaved || submitting}
              data-testid="chat-key-setup-finish"
            >
              {submitting ? 'Đang gửi lên máy chủ…' : 'Hoàn tất thiết lập'}
            </Button>
          </div>
        </>
      )}

      {step === 'done' && (
        <div
          className="flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-[13px] text-emerald-800"
          data-testid="chat-key-setup-done"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Khoá E2E đã được thiết lập. Từ giờ tin nhắn giữa bạn và bệnh nhân được mã hoá đầu cuối.
          </span>
        </div>
      )}

      {step === 'done' && (
        <div className="flex justify-end">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              onDone?.()
              onClose?.()
            }}
            data-testid="chat-key-setup-close"
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            Bắt đầu chat
          </Button>
        </div>
      )}
    </div>
  )
}
