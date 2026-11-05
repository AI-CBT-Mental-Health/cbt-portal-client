/**
 * @file UnlockVaultPrompt — mở khoá vault E2E bằng passphrase.
 *
 * Vault lưu private key đã mã hoá (AES-GCM). Sau khi reload trang hoặc đăng
 * xuất, private key không còn trong RAM → cần nhập passphrase để giải mã.
 *
 * Bản ghi cũ (v1, plaintext) sẽ được migrate sang v2 ngay khi mở khoá thành
 * công — plaintext bị xoá khỏi storage.
 */
import { AlertCircle, KeyRound } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/feedback'
import { Input, Label } from '@/components/ui/input'
import { migrateLegacyVault, unlockVault } from '@/features/chat/domain/keyVault'

export function UnlockVaultPrompt({ userId, onUnlocked }) {
  const [passphrase, setPassphrase] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  async function handleUnlock() {
    if (!passphrase) {
      setError('Vui lòng nhập mật khẩu bảo vệ')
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
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound size={20} />
          Mở khoá key mã hoá E2E
        </CardTitle>
        <CardDescription>
          Key mã hoá của bạn đã được lưu (đã mã hoá) trong trình duyệt này. Nhập mật khẩu bảo vệ để
          dùng lại key cho chat.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Lỗi</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div>
          <Label htmlFor="unlock-pass">Mật khẩu bảo vệ</Label>
          <Input
            id="unlock-pass"
            type="password"
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
            autoComplete="current-password"
            placeholder="Mật khẩu bảo vệ bạn đã đặt khi thiết lập"
          />
        </div>
        <Button onClick={handleUnlock} disabled={submitting} className="w-full">
          {submitting ? 'Đang mở khoá...' : 'Mở khoá'}
        </Button>
      </CardContent>
    </Card>
  )
}
