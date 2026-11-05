/**
 * @file KeyRotationPage — route wrapper cho flow xoay khoá E2E.
 *
 * Route: /therapist/crypto-rotate
 */
import { KeyRotationFlow } from '@/features/crypto-setup/ui/KeyRotationFlow'
import { useAuthStore } from '@/stores/authStore'

export function KeyRotationPage() {
  const user = useAuthStore((s) => s.user)

  if (!user || user.role !== 'therapist') {
    return (
      <div className="p-8 text-center text-sm text-gray-500">Trang này chỉ dành cho counselor.</div>
    )
  }

  return <KeyRotationFlow userId={user.id} />
}
