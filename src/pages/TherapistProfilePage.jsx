import { Card, CardContent } from '@/components/ui'
import { getCurrentUser } from '@/data/mockAuth'

/**
 * @file TherapistProfilePage — therapist profile.
 */
export function TherapistProfilePage() {
  const user = getCurrentUser()
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Hồ sơ của tôi</h1>
      <Card>
        <CardContent className="space-y-3 p-5">
          <div><strong>Họ tên:</strong> {user?.fullName}</div>
          <div><strong>Email:</strong> {user?.email}</div>
          <div><strong>Chuyên môn:</strong> {user?.specialty || 'CBT'}</div>
        </CardContent>
      </Card>
    </div>
  )
}