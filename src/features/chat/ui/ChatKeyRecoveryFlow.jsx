/**
 * @file ChatKeyRecoveryFlow — khôi phục khoá E2E bằng 12 từ dự phòng, ngay
 * trong khung chat.
 *
 * Dùng khi người dùng mất thiết bị / quên passphrase: nhập 12 từ BIP39 +
 * passphrase ban đầu → derive lại keypair → gửi pubKey + recoveryHash lên BE
 * để đối chiếu, rồi lưu private key vào vault của trình duyệt hiện tại.
 *
 * @see features/chat/ui/ChatKeyDialog.jsx
 */
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { useState } from 'react'

import { Button, Input, Label } from '@/components/ui'
import { apiFetch } from '@/core/http/httpClient'
import {
  bytesToBase64,
  postRecovery,
  recoverKeypair,
  savePrivateKey,
} from '@/features/chat/domain/cryptoClient'

const MIN_PASSPHRASE_LENGTH = 8
const MNEMONIC_WORD_COUNT = 12

/**
 * @param {Object} props
 * @param {string} props.userId
 * @param {() => void} [props.onDone]
 */
export function ChatKeyRecoveryFlow({ userId, onDone }) {
  const [mnemonic, setMnemonic] = useState(Array(MNEMONIC_WORD_COUNT).fill(''))
  const [passphrase, setPassphrase] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(/** @type {string|null} */ (null))
  const [done, setDone] = useState(false)

  function updateWord(index, value) {
    setMnemonic((prev) => {
      const next = [...prev]
      next[index] = value.trim().toLowerCase()
      return next
    })
  }

  const formValid =
    mnemonic.every((w) => w.length > 0) && passphrase.length >= MIN_PASSPHRASE_LENGTH

  async function handleSubmit() {
    if (!formValid) {
      setError(
        `Vui lòng nhập đủ ${MNEMONIC_WORD_COUNT} từ và mật khẩu bảo vệ (>= ${MIN_PASSPHRASE_LENGTH} ký tự)`,
      )
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      const phrase = mnemonic.join(' ')
      const { recoveryHash, keys } = await recoverKeypair(phrase, passphrase)
      const { keyId } = await postRecovery(apiFetch, {
        publicKey: bytesToBase64(keys.x25519.publicKey),
        recoveryHash: bytesToBase64(recoveryHash),
      })
      await savePrivateKey(userId, keys, keyId, passphrase)
      setDone(true)
      onDone?.()
    } catch (e) {
      setError(e?.message || 'Khôi phục thất bại')
    } finally {
      setSubmitting(false)
    }
  }

  if (done) {
    return (
      <div
        className="flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-[13px] text-emerald-800"
        data-testid="chat-key-recovery-done"
      >
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Khoá đã được khôi phục và lưu trên trình duyệt này. Bạn có thể chat tiếp.</span>
      </div>
    )
  }

  return (
    <div className="space-y-3" data-testid="chat-key-recovery-flow">
      {error && (
        <p
          className="flex items-start gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-[12.5px] font-medium text-red-700"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      <div>
        <Label className="text-[12px] text-slate-600">12 từ dự phòng (BIP39)</Label>
        <div className="mt-1.5 grid grid-cols-3 gap-1.5">
          {mnemonic.map((word, i) => (
            <div key={i} className="flex items-center gap-1">
              <span className="w-4 text-right text-[11px] text-slate-500">{i + 1}.</span>
              <Input
                value={word}
                onChange={(e) => updateWord(i, e.target.value)}
                placeholder={`từ ${i + 1}`}
                className="h-8 font-mono text-[12px]"
                autoComplete="off"
                spellCheck={false}
              />
            </div>
          ))}
        </div>
      </div>

      <div>
        <Label htmlFor="chat-recover-pass" className="text-[12px] text-slate-600">
          Mật khẩu bảo vệ ban đầu
        </Label>
        <Input
          id="chat-recover-pass"
          type="password"
          value={passphrase}
          onChange={(e) => setPassphrase(e.target.value)}
          autoComplete="current-password"
          placeholder={`Ít nhất ${MIN_PASSPHRASE_LENGTH} ký tự`}
          className="mt-1 h-9 text-[13px]"
        />
      </div>

      <p className="rounded-lg bg-amber-50 px-3 py-2 text-[12.5px] leading-relaxed text-amber-900">
        Mỗi lần nhập sai đều được ghi log. Nếu sai nhiều lần, giám sát viên có thể được thông báo.
      </p>

      <div className="flex justify-end">
        <Button
          size="sm"
          onClick={handleSubmit}
          disabled={!formValid || submitting}
          data-testid="chat-key-recovery-submit"
        >
          {submitting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Đang khôi phục…
            </>
          ) : (
            'Khôi phục khoá'
          )}
        </Button>
      </div>
    </div>
  )
}
