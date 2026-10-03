import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Award, Briefcase, Calendar, GraduationCap, Languages, Star } from 'lucide-react'

import { Badge, Button, Card, CardContent, DecorativeBlob } from '@/components/ui'
import { formatDateTime, formatVND } from '@/core/format'
import { useCounselor } from '@/features/counselors/data/useCounselors'

/**
 * @file CounselorDetailPage — Chi tiết tham vấn viên với design soul mới.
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
            <p className="mt-2 text-[var(--color-muted)]">
              Tham vấn viên này không tồn tại hoặc đã bị xóa.
            </p>
            <Link
              to="/counselors"
              className="mt-4 inline-flex items-center gap-1 text-brand-600 hover:underline"
            >
              <ArrowLeft className="h-4 w-4" /> Quay lại danh sách
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <>
      {/* Hero */}
      <section className="cbt-hero">
        <DecorativeBlob color="primary" size="lg" position="top-right" opacity={0.18} />
        <DecorativeBlob color="secondary" size="md" position="bottom-left" opacity={0.15} />
        <div className="relative mx-auto flex max-w-5xl flex-col items-center gap-6 px-4 text-center sm:px-6 lg:px-8 md:flex-row md:text-left">
          <div className="cbt-avatar-ring h-40 w-40 shrink-0">
            <img
              src={counselor.avatar}
              alt={counselor.fullName}
              className="h-full w-full rounded-full object-cover"
            />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold sm:text-4xl">
              {counselor.fullName}
            </h1>
            <p className="mt-1 text-lg text-[var(--color-muted)]">{counselor.title}</p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 md:justify-start">
              <Badge variant="brand">
                <Star className="h-3 w-3 fill-current" /> {counselor.rating}
              </Badge>
              <Badge variant="info">
                <Briefcase className="h-3 w-3" /> {counselor.totalSessions} phiên
              </Badge>
              <Badge variant="success">
                <Award className="h-3 w-3" /> {counselor.experience} năm KN
              </Badge>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
          <div className="cbt-stagger space-y-6 lg:col-span-2">
            <Card>
              <CardContent className="space-y-3 p-6">
                <h2 className="text-xl font-bold">Giới thiệu</h2>
                <p className="leading-relaxed text-[var(--color-text)]">{counselor.bio}</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-3 p-6">
                <h2 className="text-xl font-bold">Chuyên môn</h2>
                <div className="flex flex-wrap gap-2">
                  {counselor.specialty.map((s) => (
                    <Badge key={s} variant="brand">
                      {s}
                    </Badge>
                  ))}
                </div>
                <div className="space-y-2 text-sm text-[var(--color-muted)]">
                  <p>
                    <strong className="text-[var(--color-text)]">Phương pháp:</strong>{' '}
                    {counselor.approach}
                  </p>
                  <p className="flex items-center gap-2">
                    <Languages className="h-4 w-4" />
                    <span>
                      <strong className="text-[var(--color-text)]">Ngôn ngữ:</strong>{' '}
                      {counselor.languages}
                    </span>
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-3 p-6">
                <h2 className="flex items-center gap-2 text-xl font-bold">
                  <GraduationCap className="h-5 w-5 text-brand-600" /> Chứng chỉ
                </h2>
                <ul className="space-y-2 text-sm">
                  {counselor.certifications.map((cert) => (
                    <li key={cert} className="flex items-start gap-2">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs text-brand-700">
                        ✓
                      </span>
                      {cert}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <Card variant="gradient-border" className="sticky top-24">
              <div className="h-1.5 rounded-t-[var(--radius-card)] bg-eduwell" />
              <CardContent className="space-y-4 p-6">
                <div>
                  <div className="text-sm text-[var(--color-muted)]">Phí mỗi buổi</div>
                  <div className="cbt-stat-card-value text-2xl">
                    {formatVND(counselor.pricePerSession)}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-[var(--color-muted)]">Lịch trống sớm nhất</div>
                  <div className="mt-1 flex items-center gap-2 font-semibold">
                    <Calendar className="h-4 w-4 text-brand-600" />
                    {formatDateTime(counselor.nextAvailable)}
                  </div>
                </div>
                <Link to="/register" className="block">
                  <Button variant="brand" className="w-full" size="lg">
                    Đặt lịch ngay
                  </Button>
                </Link>
                <Link to="/counselors" className="block">
                  <Button variant="outline" className="w-full">
                    <ArrowLeft className="h-4 w-4" /> Quay lại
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
