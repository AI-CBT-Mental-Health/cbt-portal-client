/**
 * @file CryptoSetupPage — page wrapper cho KeySetupWizard.
 *
 * Check nhanh trong IndexedDB: nếu counselor đã setup rồi → redirect về /therapist/chat.
 * Nếu chưa → render wizard.
 *
 * Route: /therapist/crypto-setup
 */
import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'

import { useAuthStore } from '@/stores/authStore'
import { hasPrivateKey } from '@/features/chat/domain/cryptoClient'
import { KeySetupWizard } from './KeySetupWizard'

export function CryptoSetupPage() {
  const user = useAuthStore((s) => s.user)
  const [ready, setReady] = useState(false)
  const [hasKey, setHasKey] = useState(false)

  useEffect(() => {
    if (!user) {
      setReady(true)
      return
    }
    hasPrivateKey(user.id).then((exists) => {
      setHasKey(exists)
      setReady(true)
    })
  }, [user])

  if (!user || user.role !== 'therapist') {
    return (
      <div className="p-8 text-center text-sm text-gray-500">
        Trang này chỉ dành cho counselor.
      </div>
    )
  }

  if (!ready) {
    return <div className="p-8 text-center text-sm text-gray-500">Đang kiểm tra...</div>
  }

  // Nếu đã setup → bounce về chat. (Vẫn có thể truy cập lại qua menu Profile nếu cần rotate.)
  if (hasKey) {
    return <Navigate to="/therapist/chat" replace />
  }

  return <KeySetupWizard />
}
