import { Briefcase, Mail, Save, User as UserIcon } from 'lucide-react'

import { Button, Card, CardContent, DecorativeBlob, Input, Label, SectionHeading } from '@/components/ui'
import { getCurrentUser } from '@/data/mockAuth'

/**
 * @file TherapistProfilePage — therapist profile với design soul.
 */
export function TherapistProfilePage() {
  const user = getCurrentUser()
  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Cá nhân</h6>
        <h4>Hồ sơ <em>của tôi</em></h4>
        <p>Quản lý thông tin cá nhân, chuyên môn và hồ sơ công khai.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardContent className="p-6 text-center">
            <div className="cbt-avatar-ring mx-auto h-32 w-32">
              <div className="flex h-full w-full items-center justify-center rounded-full bg-eduwell text-3xl font-bold text-white">
                {user?.fullName?.charAt(0) ?? 'T'}
              </div>
            </div>
            <h2 className="cbt-gradient-text mt-4 text-xl font-bold">
              {user?.fullName ?? 'Tham vấn viên'}
            </h2>
            <p className="mt-1 text-sm text-[var(--color-muted)]">
              {user?.specialty || 'Chuyên gia CBT'}
            </p>
            <div className="mt-4 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Đang hoạt động
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardContent className="space-y-4 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="fullName">Họ và tên</Label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
                  <Input id="fullName" defaultValue={user?.fullName} className="pl-10" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
                  <Input id="email" type="email" defaultValue={user?.email} className="pl-10" />
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="specialty">Chuyên môn</Label>
              <div className="relative">
                <Briefcase className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
                <Input
                  id="specialty"
                  defaultValue={user?.specialty || 'CBT, Trầm cảm, Lo âu'}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <Button variant="brand">
                <Save className="h-4 w-4" /> Lưu thay đổi
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
