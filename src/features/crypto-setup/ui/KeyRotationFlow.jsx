/**
 * @file KeyRotationFlow — xoay khoá E2E (key rotation) cho counselor.
 *
 * ## Vì sao cần xác nhận
 *
 * Xoay khoá ⇒ CK của các tin nhắn CŨ đã wrap bằng khoá cũ → **lịch sử trước
 * thời điểm này không đọc lại được**. Vì vậy flow bắt buộc:
 *
 * 1. `KeyRotationConfirmDialog` — liệt kê thứ sẽ mất + bắt gõ từ xác nhận.
 * 2. Chỉ khi xác nhận mới sinh keypair MỚI (mnemonic 12 từ MỚI) và gửi
 *    `POST /crypto/setup` với `isRotation: true`.
 * 3. BE soft-delete row khoá cũ, audit `crypto_key_rotated`.
 *
 * Mnemonic mới hiển thị 1 lần — counselor PHẢI lưu lại, nếu không sẽ mất
 * quyền truy cập khi mất thiết bị.
 */
import { AlertCircle, CheckCircle2, KeyRound } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/feedback'
import { Label } from '@/components/ui/input'
import { apiFetch } from '@/core/http/httpClient'
import {
  generateKeypair,
  getSetupChallenge,
  postSetup,
  savePrivateKey,
  bytesToBase64,
} from '@/features/chat/domain/cryptoClient'
import { KeyRotationConfirmDialog } from '@/features/crypto-setup/ui/KeyRotationConfirmDialog'

const MIN_PASSPHRASE_LENGTH = 8

/**
 * Panel xoay khoá.
 *
 * @param {Object} props
 * @param {string} props.userId
 */
export function KeyRotationFlow({ userId }) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [step, setStep] = useState(/** @type {'idle'|'passphrase'|'mnemonic'|'done'} */ ('idle'))
  const [passphrase, setPassphrase] = useState('')
  const [passphraseConfirm, setPassphraseConfirm] = useState('')
  const [mnemonic, setMnemonic] = useState('')
  const [confirmSaved, setConfirmSaved] = useState(false)
  const [error, setError] = useState(/** @type {string|null} */ (null))
  const [submitting, setSubmitting] = useState(false)

  /** Bundle keypair mới — giữ trong RAM tới khi lưu xong. */
  const [bundle, setBundle] = useState(/** @type {any} */ (null))

  /** Bước 1 (sau khi xác nhận): sinh keypair MỚI + yêu cầu passphrase mới. */
  async function handleStartRotation() {
    setDialogOpen(false)
    setError(null)
    setStep('passphrase')
  }

  async function handleGenerateNewKey() {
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
        setError('CHAT_ENCRYPTION_MODE=off trên server — không thể xoay khóa.')
        return
      }
      const generated = await generateKeypair(passphrase)
      setBundle(generated)
      setMnemonic(generated.mnemonic)
      setStep('mnemonic')
    } catch (e) {
      setError(e?.message || 'Không tạo được khóa mới')
    } finally {
      setSubmitting(false)
    }
  }

  /** Bước 3: gửi khóa mới lên server + lưu vào vault. */
  async function handleSaveNewKey() {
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
      await postSetup(apiFetch, {
        publicKey: bytesToBase64(keys.x25519.publicKey),
        signingPublicKey: bytesToBase64(keys.ed25519.publicKey),
        recoveryHash: bytesToBase64(recoveryHash),
        isRotation: true,
      })
      await savePrivateKey(userId, keys, 'rotated', passphrase)
      setBundle(null)
      setMnemonic('')
      setPassphrase('')
      setPassphraseConfirm('')
      setStep('done')
    } catch (e) {
      setError(e?.message || 'Xoay khóa thất bại')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl p-6" data-testid="key-rotation-flow">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound size={20} />
            Khóa bảo mật E2E
          </CardTitle>
          <CardDescription>
            Khóa hiện tại dùng để mã hoá cuộc trò chuyện với bệnh nhân. Bạn có thể xoay khóa nếu
            nghi ngờ khóa đã bị lộ.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="error">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Lỗi</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {step === 'idle' && (
            <Button variant="destructive" onClick={() => setDialogOpen(true)}>
              Xoay khóa mã hoá
            </Button>
          )}

          {step === 'passphrase' && (
            <div className="space-y-3">
              <Alert variant="warning">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Khóa mới sẽ dùng mật khẩu bảo vệ mới. Lịch sử chat cũ sẽ không đọc lại được.
                </AlertDescription>
              </Alert>
              <div>
                <Label htmlFor="rot-pass">Mật khẩu bảo vệ mới</Label>
                <input
                  id="rot-pass"
                  type="password"
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  autoComplete="new-password"
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <Label htmlFor="rot-pass-confirm">Xác nhận mật khẩu bảo vệ</Label>
                <input
                  id="rot-pass-confirm"
                  type="password"
                  value={passphraseConfirm}
                  onChange={(e) => setPassphraseConfirm(e.target.value)}
                  autoComplete="new-password"
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={handleGenerateNewKey} disabled={submitting}>
                  {submitting ? 'Đang sinh khóa…' : 'Tiếp tục'}
                </Button>
                <Button variant="outline" onClick={() => setStep('idle')} disabled={submitting}>
                  Huỷ
                </Button>
              </div>
            </div>
          )}

          {step === 'mnemonic' && (
            <div className="space-y-4">
              <p className="text-sm text-gray-700">
                Ghi lại 12 từ dự phòng mới này. Từ cũ KHÔNG còn dùng được.
              </p>
              <div className="grid grid-cols-3 gap-2 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
                {mnemonic.split(' ').map((word, i) => (
                  <div key={i} className="flex items-center gap-2 font-mono">
                    <span className="w-5 text-right text-xs text-gray-500">{i + 1}.</span>
                    <span className="font-medium">{word}</span>
                  </div>
                ))}
              </div>
              <Alert variant="warning">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  12 từ này chỉ hiển thị <strong>một lần duy nhất</strong>. Không lưu lại thì bạn sẽ
                  không khôi phục được khóa.
                </AlertDescription>
              </Alert>
              <label htmlFor="rot-mnemonic-saved" className="flex items-center gap-2 text-sm">
                <input
                  id="rot-mnemonic-saved"
                  type="checkbox"
                  checked={confirmSaved}
                  onChange={(e) => setConfirmSaved(e.target.checked)}
                />
                Tôi đã lưu 12 từ vào nơi an toàn
              </label>
              <Button onClick={handleSaveNewKey} disabled={!confirmSaved || submitting}>
                {submitting ? 'Đang lưu...' : 'Hoàn tất xoay khóa'}
              </Button>
            </div>
          )}

          {step === 'done' && (
            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>
                Khóa mới đã được lưu. Lịch sử chat trước thời điểm này sẽ không còn đọc lại được.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <KeyRotationConfirmDialog
        open={dialogOpen}
        onCancel={() => setDialogOpen(false)}
        onConfirm={handleStartRotation}
      />
    </div>
  )
}
