/**
 * @file ChatKeySetupFlow — thiết lập khoá E2E lần đầu NGAY TRONG khung chat.
 *
 * Không còn trang `/therapist/crypto-setup`: khối này hiện inline ở khu vực
 * soạn tin khi người dùng chưa có khoá, nên bác sĩ / bệnh nhân / giám sát
 * viên đều thiết lập được ngay nơi họ đang chat.
 *
 * Bước:
 * 1. Nhập passphrase (>= 8 ký tự) + xác nhận.
 * 2. Hiện 12 từ BIP39 — bắt tích xác nhận đã lưu.
 * 3. POST public key lên server + lưu private key vào vault mã hoá (IndexedDB).
 */
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from 'lucide-react'
import { useState } from 'react'

import { Button, Input, Label } from '@/components/ui'
import { apiFetch } from '@/core/http/httpClient'
import {
  bytesToBase64,
  generateKeypair,
  getSetupChallenge,
  postSetup,
  savePrivateKey,
} from '@/features/chat/domain/cryptoClient'

const MIN_PASSPHRASE_LENGTH = 8

/**
 * @param {Object} props
 * @param {string} props.userId
 * @param {() => void} [props.onDone] — gọi sau khi thiết lập xong (refresh strategy).
 * @param {() => void} [props.onClose] — đóng hộp thoại.
 */
export function ChatKeySetupFlow({ userId, onDone, onClose }) {
  const [step, setStep] = useState(/** @type {'passphrase'|'mnemonic'|'done'} */ ('passphrase'))
  const [passphrase, setPassphrase] = useState('')
  const [passphraseConfirm, setPassphraseConfirm] = useState('')
  const [mnemonic, setMnemonic] = useState('')
  const [confirmSaved, setConfirmSaved] = useState(false)
  const [bundle, setBundle] = useState(/** @type {any} */ (null))
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(/** @type {string|null} */ (null))

  async function handlePassphraseNext() {
    if (passphrase.length < MIN_PASSPHRASE_LENGTH) {
      setError(`Mật khẩu bảo vệ phải có ít nhất ${MIN_PASSPHRASE_LENGTH} ký tự`)
      return
    }
    if (passphrase !== passphraseConfirm) {
      setError('Mật khẩu bảo vệ và xác nhận không khớp')
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      const { mode } = await getSetupChallenge(apiFetch)
      if (mode === 'off') {
        setError('Máy chủ đang tắt mã hoá E2E — không cần thiết lập khoá.')
        return
      }
      const generated = await generateKeypair(passphrase)
      setBundle(generated)
      setMnemonic(generated.mnemonic)
      setStep('mnemonic')
    } catch (e) {
      setError(e?.message || 'Không tạo được khoá')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleFinish() {
    if (!confirmSaved) {
      setError('Vui lòng xác nhận đã lưu 12 từ trước khi tiếp tục')
      return
    }
    if (!bundle) {
      setError('Phiên thiết lập đã hết hạn — vui lòng thử lại.')
      return
    }
    setError(null)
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
      setStep('done')
      onDone?.()
    } catch (e) {
      setError(e?.message || 'Thiết lập thất bại')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-3" data-testid="chat-key-setup-flow">
      {error && (
        <p
          className="flex items-start gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-[12.5px] font-medium text-red-700"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      {step === 'passphrase' && (
        <>
          <p className="text-[12.5px] leading-relaxed text-slate-600">
            Đặt mật khẩu bảo vệ để mã hoá khoá riêng (private key) lưu trong trình duyệt này. Máy
            chủ không bao giờ thấy mật khẩu này.
          </p>
          <div>
            <Label htmlFor="chat-setup-pass" className="text-[12px] text-slate-600">
              Mật khẩu bảo vệ
            </Label>
            <Input
              id="chat-setup-pass"
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              autoComplete="new-password"
              placeholder={`Ít nhất ${MIN_PASSPHRASE_LENGTH} ký tự`}
              className="mt-1 h-9 text-[13px]"
              data-testid="chat-key-setup-passphrase"
            />
          </div>
          <div>
            <Label htmlFor="chat-setup-pass-confirm" className="text-[12px] text-slate-600">
              Xác nhận mật khẩu bảo vệ
            </Label>
            <Input
              id="chat-setup-pass-confirm"
              type="password"
              value={passphraseConfirm}
              onChange={(e) => setPassphraseConfirm(e.target.value)}
              autoComplete="new-password"
              className="mt-1 h-9 text-[13px]"
              data-testid="chat-key-setup-passphrase-confirm"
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
            Ghi lại 12 từ dự phòng — cách duy nhất để khôi phục khoá nếu mất thiết bị. Chỉ hiện một
            lần.
          </p>
          <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[12px]">
            {mnemonic.split(' ').map((word, i) => (
              <div key={i} className="flex items-center gap-1.5 font-mono">
                <span className="w-4 text-right text-[11px] text-slate-500">{i + 1}.</span>
                <span className="font-medium">{word}</span>
              </div>
            ))}
          </div>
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
            Tôi đã lưu 12 từ vào nơi an toàn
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
