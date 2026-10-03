import { Link, useParams } from 'react-router-dom'

import { Badge, Button, Card, CardContent } from '@/components/ui'
import { formatDateTime, formatVND } from '@/core/format'
import { useCounselor } from '@/features/counselors/data/useCounselors'

/**
 * @file CounselorDetailPage — Phase 2. Replaces public/counselors/detail.html.
 */
export function CounselorDetailPage() {
  const { id } = useParams()
  const { data: counselor, isLoading, error } = useCounselor(id)

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <p className="text-center text-[var(--color-muted)]">Đang tải...</p>
      </div>
    )
  }
  if (error || !counselor) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <Card>
          <CardContent className="p-8 text-center">
            <h2 className="text-xl font-semibold">Không tìm thấy tham vấn viên</h2>
            <p className="mt-2 text-[var(--color-muted)]">Tham vấn viên này không tồn tại hoặc đã bị xóa.</p>
            <Link to="/counselors" className="mt-4 inline-block text-[var(--color-brand-600)] hover:underline">
              ← Quay lại danh sách
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <>
      <section className="bg-gradient-to-br from-[var(--color-brand-50)] to-white py-12">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-4 text-center sm:px-6 lg:px-8 md:flex-row md:text-left">
          <img
            src={counselor.avatar}
            alt={counselor.fullName}
            className="h-40 w-40 rounded-full border-4 border-white object-cover shadow-lg"
          />
          <div>
            <h1 className="text-3xl font-bold">{counselor.fullName}</h1>
            <p className="mt-1 text-lg text-[var(--color-muted)]">{counselor.title}</p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 md:justify-start">
              <Badge variant="brand">⭐ {counselor.rating}</Badge>
              <Badge variant="info">{counselor.totalSessions} phiên</Badge>
              <Badge variant="success">{counselor.experience} năm KN</Badge>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
          <div className="space-y-6 lg:col-span-2">
            <Card>
              <CardContent className="space-y-3 p-6">
                <h2 className="text-xl font-semibold">Giới thiệu</h2>
                <p className="text-[var(--color-text)]">{counselor.bio}</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-3 p-6">
                <h2 className="text-xl font-semibold">Chuyên môn</h2>
                <div className="flex flex-wrap gap-2">
                  {counselor.specialty.map((s) => (
                    <Badge key={s} variant="brand">
                      {s}
                    </Badge>
                  ))}
                </div>
                <p className="text-sm text-[var(--color-muted)]">
                  <strong>Phương pháp:</strong> {counselor.approach}
                </p>
                <p className="text-sm text-[var(--color-muted)]">
                  <strong>Ngôn ngữ:</strong> {counselor.languages}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-3 p-6">
                <h2 className="text-xl font-semibold">Chứng chỉ</h2>
                <ul className="space-y-1 text-sm">
                  {counselor.certifications.map((cert) => (
                    <li key={cert}>✓ {cert}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <CardContent className="space-y-3 p-6">
                <div>
                  <div className="text-sm text-[var(--color-muted)]">Phí mỗi buổi</div>
                  <div className="text-2xl font-bold text-[var(--color-brand-700)]">{formatVND(counselor.pricePerSession)}</div>
                </div>
                <div>
                  <div className="text-sm text-[var(--color-muted)]">Lịch trống sớm nhất</div>
                  <div className="font-medium">{formatDateTime(counselor.nextAvailable)}</div>
                </div>
                <Link to="/register">
                  <Button variant="brand" className="w-full">
                    Đặt lịch ngay
                  </Button>
                </Link>
                <Link to="/counselors">
                  <Button variant="outline" className="w-full">
                    ← Quay lại
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </>
  )
}