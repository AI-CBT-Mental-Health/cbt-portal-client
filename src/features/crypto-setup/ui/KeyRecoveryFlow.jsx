/**
 * @file KeyRecoveryFlow — khôi phục key E2E khi counselor mất device hoặc quên passphrase.
 *
 * Flow (PLAN-002 §8.3):
 * 1. Counselor nhập 12 từ BIP39 + passphrase ban đầu.
 * 2. FE validate mnemonic + derive keypair từ mnemonic + passphrase.
 * 3. FE gửi pubKey + recoveryHash = SHA256(mnemonic) lên BE.
 * 4. BE so sánh recoveryHash với hash đã lưu → nếu match → audit 'crypto_recovery'.
 * 5. FE lưu private key mới vào IndexedDB → có thể chat bình thường.
 *
 * Lưu ý bảo mật: BE trả 401 INVALID_CREDENTIALS nếu mnemonic sai (do recoveryHash
 * mismatch). Audit 'crypto_recovery_failed' ở BE — nếu thấy nhiều lần failed
 * cho 1 user → supervisor cần review.
 *
 * Route: /therapist/crypto-recovery
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, CheckCircle2, KeyRound } from 'lucide-react'

import { useAuthStore } from '@/stores/authStore'
import { apiFetch } from '@/core/http/httpClient'
import {
  recoverKeypair,
  getRecoveryChallenge,
  postRecovery,
  savePrivateKey,
  bytesToBase64,
  base64ToBytes,
} from '@/features/chat/domain/cryptoClient'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { SectionHeading } from '@/components/ui/section-heading'

const MIN_PASSPHRASE_LENGTH = 8
const MNEMONIC_WORD_COUNT = 12

export function KeyRecoveryFlow() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const [mnemonic, setMnemonic] = useState(Array(MNEMONIC_WORD_COUNT).fill(''))
  const [passphrase, setPassphrase] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [done, setDone] = useState(false)

  if (!user || user.role !== 'therapist') {
    return (
      <div className="p-8 text-center text-sm text-gray-500">
        Trang này chỉ dành cho counselor.
      </div>
    )
  }

  function updateWord(index, value) {
    setMnemonic((prev) => {
      const next = [...prev]
      next[index] = value.trim().toLowerCase()
      return next
    })
  }

  function isFormValid() {
    if (mnemonic.some((w) => w.length === 0)) return false
    if (passphrase.length < MIN_PASSPHRASE_LENGTH) return false
    return true
  }

  async function handleSubmit() {
    setError(null)
    if (!isFormValid()) {
      setError(`Vui lòng nhập đủ ${MNEMONIC_WORD_COUNT} từ và passphrase (>= ${MIN_PASSPHRASE_LENGTH} ký tự)`)
      return
    }
    setSubmitting(true)
    try {
      // 1. Lấy challenge mới từ BE
      const { challenge } = await getRecoveryChallenge(apiFetch)
      const salt = base64ToBytes(challenge)
      // 2. Derive keypair từ mnemonic + passphrase
      const phrase = mnemonic.join(' ')
      const { recoveryHash, keys } = await recoverKeypair(phrase, passphrase, salt)
      // 3. Gửi pubKey + recoveryHash lên BE — BE so sánh với stored hash
      const { keyId } = await postRecovery(apiFetch, {
        publicKey: bytesToBase64(keys.x25519.publicKey),
        recoveryHash: bytesToBase64(recoveryHash),
      })
      // 4. Lưu private key vào IndexedDB (overwrite nếu đã có)
      await savePrivateKey(user.id, keys, keyId)
      setDone(true)
    } catch (e) {
      const msg = e?.response?.data?.error?.message || e?.message || 'Khôi phục thất bại'
      setError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  if (done) {
    return (
      <div className="mx-auto max-w-2xl p-6" data-testid="key-recovery-done">
        <Card>
          <CardHeader>
            <CardTitle>Khôi phục thành công</CardTitle>
            <CardDescription>
              Private key đã được khôi phục và lưu vào trình duyệt này.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>
                Bạn có thể tiếp tục chat. Lịch sử chat cũ sẽ tự động giải mã với
                key mới này (cùng keypair như trước, chỉ thay đổi storage location).
              </AlertDescription>
            </Alert>
            <Button onClick={() => navigate('/therapist/chat')} className="w-full">
              Đi tới chat
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl p-6" data-testid="key-recovery-flow">
      <SectionHeading
        title="Khôi phục key mã hoá E2E"
        subtitle="Nhập 12 từ dự phòng và passphrase ban đầu để khôi phục quyền truy cập."
      />

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound size={20} />
            Nhập thông tin khôi phục
          </CardTitle>
          <CardDescription>
            Từ dự phòng là chuỗi 12 từ tiếng Anh bạn đã lưu khi thiết lập ban đầu.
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

          <div>
            <Label>12 từ dự phòng (BIP39)</Label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {mnemonic.map((word, i) => (
                <div key={i} className="flex items-center gap-1">
                  <span className="w-5 text-right text-xs text-gray-500">{i + 1}.</span>
                  <Input
                    value={word}
                    onChange={(e) => updateWord(i, e.target.value)}
                    placeholder={`từ ${i + 1}`}
                    className="font-mono text-sm"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="pass">Passphrase ban đầu</Label>
            <Input
              id="pass"
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              autoComplete="current-password"
              placeholder={`Ít nhất ${MIN_PASSPHRASE_LENGTH} ký tự`}
            />
          </div>

          <Alert variant="warning">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Mỗi lần nhập sai sẽ được ghi log audit ở server. Nếu bạn nhập sai
              nhiều lần, supervisor có thể được thông báo.
            </AlertDescription>
          </Alert>

          <Button
            onClick={handleSubmit}
            disabled={!isFormValid() || submitting}
            className="w-full"
          >
            {submitting ? 'Đang khôi phục...' : 'Khôi phục key'}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
