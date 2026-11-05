/**
 * @file KeySetupWizard — first-time setup wizard cho counselor E2E key.
 *
 * Phase 8 (PLAN-002 §8.3):
 * Step 1: Counselor nhập passphrase (>= 8 ký tự + confirm).
 * Step 2: Hiển thị 12 từ BIP39 mnemonic — counselor PHẢI ghi lại rồi
 *         tích "Tôi đã lưu 12 từ" để tiếp tục.
 * Step 3: Setup xong → lưu private key vào vault mã hoá trong IndexedDB,
 *         navigate về /therapist/chat.
 *
 * Sau khi setup xong, lần sau load trang chat sẽ phải mở khoá vault bằng
 * passphrase (private key chỉ nằm trong RAM sau khi unlock).
 *
 * Tại sao KHÔNG lưu mnemonic: mnemonic = "master recovery key". Nếu IndexedDB
 * bị attacker dump (qua XSS), mnemonic đủ để derive lại private key. Nên
 * mnemonic chỉ hiển thị 1 lần — counselor phải tự lưu ở nơi an toàn.
 */
import { AlertCircle, CheckCircle2, Copy, Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/feedback'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/input'
import { SectionHeading } from '@/components/ui/section-heading'
import { apiFetch } from '@/core/http/httpClient'
import {
  generateKeypair,
  getSetupChallenge,
  postSetup,
  savePrivateKey,
  bytesToBase64,
} from '@/features/chat/domain/cryptoClient'
import { useAuthStore } from '@/stores/authStore'

const MIN_PASSPHRASE_LENGTH = 8

export function KeySetupWizard() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const [step, setStep] = useState(1)
  const [passphrase, setPassphrase] = useState('')
  const [passphraseConfirm, setPassphraseConfirm] = useState('')
  const [showPassphrase, setShowPassphrase] = useState(false)
  const [mnemonic, setMnemonic] = useState('')
  const [confirmSaved, setConfirmSaved] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [copied, setCopied] = useState(false)

  /**
   * Keypair đã derive ở bước 1, giữ trong RAM (component state) cho tới bước 3.
   * KHÔNG derive lại ở bước 3 — nếu derive lại, mnemonic sẽ khác và setup fail.
   * @type {{mnemonic: string, recoveryHash: Uint8Array, keys: Object}|null}
   */
  const [bundle, setBundle] = useState(/** @type {any} */ (null))

  if (!user || user.role !== 'therapist') {
    return (
      <div className="mx-auto max-w-2xl p-8 text-center text-sm text-gray-500">
        Trang này chỉ dành cho counselor.
      </div>
    )
  }

  function validatePassphrase() {
    if (passphrase.length < MIN_PASSPHRASE_LENGTH) {
      return `Passphrase phải có ít nhất ${MIN_PASSPHRASE_LENGTH} ký tự`
    }
    if (passphrase !== passphraseConfirm) {
      return 'Passphrase và xác nhận không khớp'
    }
    return null
  }

  async function handleStep1Next() {
    const err = validatePassphrase()
    if (err) {
      setError(err)
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      // 1. Kiểm tra server có bật chế độ mã hoá E2E không.
      const { mode } = await getSetupChallenge(apiFetch)
      if (mode === 'off') {
        setError('CHAT_ENCRYPTION_MODE=off trên server — không cần setup E2E key. Liên hệ admin.')
        setSubmitting(false)
        return
      }
      // 2. Sinh keypair MỘT LẦN từ passphrase (salt cố định trong cryptoClient).
      //    Bundle được giữ trong RAM tới bước 3.
      const generated = await generateKeypair(passphrase)
      setBundle(generated)
      setMnemonic(generated.mnemonic)
      setStep(2)
    } catch (e) {
      setError(e?.message || 'Lỗi không xác định')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleStep3Finish() {
    if (!confirmSaved) {
      setError('Vui lòng xác nhận đã lưu 12 từ trước khi tiếp tục')
      return
    }
    if (!bundle) {
      setError('Phiên thiết lập đã hết hạn — vui lòng tải lại trang.')
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      // 1. Dùng CHÍNH bundle đã derive ở bước 1 (không sinh lại mnemonic).
      const { recoveryHash, keys } = bundle
      // 2. Gửi pubKey + recoveryHash lên BE.
      const { keyId } = await postSetup(apiFetch, {
        publicKey: bytesToBase64(keys.x25519.publicKey),
        signingPublicKey: bytesToBase64(keys.ed25519.publicKey),
        recoveryHash: bytesToBase64(recoveryHash),
      })
      // 3. Lưu private key vào vault mã hoá (IndexedDB) — KHÔNG lưu plaintext.
      await savePrivateKey(user.id, keys, keyId, passphrase)
      // 4. Xoá bundle khỏi RAM sau khi đã lưu.
      setBundle(null)
      setMnemonic('')
      setStep(3)
    } catch (e) {
      setError(e?.message || 'Setup thất bại')
    } finally {
      setSubmitting(false)
    }
  }

  function copyMnemonic() {
    navigator.clipboard.writeText(mnemonic).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className="mx-auto max-w-2xl p-6" data-testid="key-setup-wizard">
      <SectionHeading
        title="Thiết lập mã hoá E2E"
        subtitle="Mã hoá đầu cuối cho cuộc trò chuyện với bệnh nhân. Chỉ bạn và bệnh nhân mới đọc được nội dung."
      />

      {/* Stepper */}
      <ol className="mt-6 flex items-center justify-between text-xs">
        {[1, 2, 3].map((n) => (
          <li key={n} className="flex flex-1 items-center gap-2">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full ${
                step >= n ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'
              }`}
            >
              {step > n ? <CheckCircle2 size={16} /> : n}
            </span>
            <span className={step >= n ? 'text-gray-900' : 'text-gray-500'}>
              {n === 1 && 'Passphrase'}
              {n === 2 && 'Mã dự phòng'}
              {n === 3 && 'Hoàn tất'}
            </span>
            {n < 3 && <span className="mx-2 h-px flex-1 bg-gray-200" />}
          </li>
        ))}
      </ol>

      {error && (
        <Alert variant="destructive" className="mt-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Lỗi</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {step === 1 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Bước 1 — Tạo passphrase</CardTitle>
            <CardDescription>
              Passphrase dùng để mã hoá private key trong trình duyệt. Khác với mật khẩu đăng nhập.
              Hãy dùng mật khẩu bảo vệ mạnh (ít nhất {MIN_PASSPHRASE_LENGTH} ký tự).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="pass">Mật khẩu bảo vệ</Label>
              <div className="relative">
                <Input
                  id="pass"
                  type={showPassphrase ? 'text' : 'password'}
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Ít nhất 8 ký tự"
                />
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setShowPassphrase(!showPassphrase)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 text-gray-500"
                  aria-label={showPassphrase ? 'Ẩn' : 'Hiện'}
                >
                  {showPassphrase ? <EyeOff size={16} /> : <Eye size={16} />}
                </Button>
              </div>
            </div>
            <div>
              <Label htmlFor="pass-confirm">Xác nhận passphrase</Label>
              <Input
                id="pass-confirm"
                type={showPassphrase ? 'text' : 'password'}
                value={passphraseConfirm}
                onChange={(e) => setPassphraseConfirm(e.target.value)}
                autoComplete="new-password"
              />
            </div>
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Server <strong>không bao giờ</strong> thấy passphrase này. Nếu quên, bạn sẽ cần dùng
                mã dự phòng 12 từ ở bước tiếp theo.
              </AlertDescription>
            </Alert>
            <Button onClick={handleStep1Next} disabled={submitting} className="w-full">
              {submitting ? 'Đang sinh key...' : 'Tiếp tục'}
            </Button>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Bước 2 — Lưu mã dự phòng 12 từ</CardTitle>
            <CardDescription>
              Đây là cách duy nhất để khôi phục key nếu mất thiết bị hoặc quên passphrase. Ghi ra
              giấy và cất ở nơi an toàn.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-2 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
              {mnemonic.split(' ').map((word, i) => (
                <div key={i} className="flex items-center gap-2 font-mono">
                  <span className="w-5 text-right text-xs text-gray-500">{i + 1}.</span>
                  <span className="font-medium">{word}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={copyMnemonic}>
                <Copy size={14} className="mr-1" />
                {copied ? 'Đã copy' : 'Copy'}
              </Button>
            </div>
            <Alert variant="warning">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Sau khi bấm "Hoàn tất" bạn <strong>KHÔNG THỂ</strong> xem lại 12 từ này. Hãy chắc
                chắn đã ghi lại trước khi tiếp tục.
              </AlertDescription>
            </Alert>
            <label htmlFor="mnemonic-saved" className="flex items-center gap-2 text-sm">
              <Checkbox
                id="mnemonic-saved"
                checked={confirmSaved}
                onCheckedChange={(v) => setConfirmSaved(v === true)}
              />
              Tôi đã lưu 12 từ vào nơi an toàn
            </label>
            <Button
              onClick={handleStep3Finish}
              disabled={!confirmSaved || submitting}
              className="w-full"
            >
              {submitting ? 'Đang gửi lên server...' : 'Hoàn tất'}
            </Button>
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Hoàn tất</CardTitle>
            <CardDescription>
              Key E2E đã được lưu trong trình duyệt này. Bạn có thể bắt đầu chat với bệnh nhân.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>
                Private key đã được mã hoá (AES-GCM) và lưu trong IndexedDB của trình duyệt này. Lần
                tới truy cập chat bạn sẽ cần nhập lại mật khẩu bảo vệ để mở khoá key.
              </AlertDescription>
            </Alert>
            <Button onClick={() => navigate('/therapist/chat')} className="w-full">
              Đi tới chat
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
