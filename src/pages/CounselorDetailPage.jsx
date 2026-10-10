import {
  ArrowLeft,
  Award,
  Briefcase,
  Calendar,
  GraduationCap,
  Languages,
  Shield,
  Sparkles,
  Star,
  UserPlus,
  Users,
  Video,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { Badge, Button, Card, CardContent, DecorativeBlob } from '@/components/ui'
import { avatarColor, avatarInitials, formatDateTime, formatVND } from '@/core/format'
import { toCdnUrl } from '@/core/uploads/cloudinary'
import { RequestConnectionModal } from '@/features/connection-requests/ui/RequestConnectionModal'
import { useCounselor } from '@/features/counselors/data/useCounselors'
import { getCurrentUser } from '@/stores/authStore'

/**
 * @file CounselorDetailPage — Chi tiết tham vấn viên với 5 sections.
 * Sections: Giới thiệu | Chuyên môn | Bằng cấp | Phương pháp | Lịch khả dụng
 *
 * Phase 2: thay placeholder "Đặt lịch ngay" bằng nút "Yêu cầu kết nối" mở
 * `RequestConnectionModal`. CTA ẩn với counselor chưa đăng nhập, hiển thị
 * link tới trang đăng nhập thay vì modal.
 */
export function CounselorDetailPage() {
  const { id } = useParams()
  const { data: counselor, isLoading, error } = useCounselor(id)
  const [requestOpen, setRequestOpen] = useState(false)

  const user = getCurrentUser()
  const canRequest = user?.role === 'client'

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
            {counselor.avatar ? (
              <img
                src={toCdnUrl(counselor.avatar, { w: 300, h: 300, crop: 'fill', gravity: 'face' })}
                alt={counselor.fullName}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center rounded-full text-4xl font-bold text-white"
                style={{ backgroundColor: avatarColor(counselor.fullName) }}
                aria-label={counselor.fullName}
              >
                {avatarInitials(counselor.fullName)}
              </div>
            )}
          </div>
          <div className="flex-1">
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
              {counselor.crisisCompetent && (
                <Badge variant="warning">
                  <Shield className="h-3 w-3" /> Crisis Competent
                </Badge>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
          <div className="cbt-stagger space-y-6 lg:col-span-2">
            {/* Giới thiệu */}
            <Card>
              <CardContent className="space-y-3 p-6">
                <h2 className="text-xl font-bold">Giới thiệu</h2>
                <p className="leading-relaxed text-[var(--color-text)]">{counselor.bio}</p>
              </CardContent>
            </Card>

            {/* Chuyên môn */}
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
                  {counselor.location && (
                    <p>
                      <strong className="text-[var(--color-text)]">Vị trí:</strong>{' '}
                      {counselor.location}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Bằng cấp & Học vấn */}
            {counselor.education?.length > 0 && (
              <Card>
                <CardContent className="space-y-3 p-6">
                  <h2 className="flex items-center gap-2 text-xl font-bold">
                    <GraduationCap className="h-5 w-5 text-brand-600" /> Học vấn
                  </h2>
                  <div className="space-y-3">
                    {counselor.education.map((e, i) => (
                      <div key={i} className="flex gap-3 border-l-2 border-brand-200 pl-4">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                          <GraduationCap className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold">{e.degree}</div>
                          <div className="text-xs text-[var(--color-muted)]">
                            {e.institution} • {e.year}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Chứng chỉ */}
            <Card>
              <CardContent className="space-y-3 p-6">
                <h2 className="flex items-center gap-2 text-xl font-bold">
                  <Award className="h-5 w-5 text-amber-500" /> Chứng chỉ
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

            {/* Phương pháp & Đối tượng phù hợp */}
            {(counselor.treatmentModalities?.length > 0 || counselor.populationSuitability?.length > 0) && (
              <Card>
                <CardContent className="space-y-4 p-6">
                  <h2 className="flex items-center gap-2 text-xl font-bold">
                    <Sparkles className="h-5 w-5 text-purple-500" /> Phương pháp & Đối tượng
                  </h2>

                  {counselor.treatmentModalities?.length > 0 && (
                    <div>
                      <h3 className="mb-2 text-sm font-semibold text-[var(--color-muted)]">
                        Phương pháp đã đào tạo
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {counselor.treatmentModalities.map((m) => (
                          <Badge key={m} variant="info">
                            {m}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {counselor.populationSuitability?.length > 0 && (
                    <div>
                      <h3 className="mb-2 text-sm font-semibold text-[var(--color-muted)]">
                        Đối tượng phù hợp
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {counselor.populationSuitability.map((p) => (
                          <Badge key={p} variant="success">
                            {p === 'adolescents' && 'Thanh thiếu niên'}
                            {p === 'adults' && 'Người trưởng thành'}
                            {p === 'older_adults' && 'Người cao tuổi'}
                            {p === 'veterans' && 'Cựu chiến binh'}
                            {p === 'perinatal' && 'Phụ nữ sau sinh'}
                            {p === 'telehealth_ok' && 'Tư vấn từ xa'}
                            {p === 'comorbidity_ok' && 'Đồng bệnh'}
                            {p === 'axis_ii_ok' && 'Rối loạn nhân cách'}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg bg-amber-50 p-3 text-sm">
                      <strong>Mức độ tối đa nhận:</strong> {counselor.maxSeverity}
                    </div>
                    <div className="rounded-lg bg-emerald-50 p-3 text-sm">
                      <strong>Khủng hoảng:</strong>{' '}
                      {counselor.crisisCompetent ? 'Có thể xử lý' : 'Không'}
                    </div>
                  </div>

                  {counselor.sessionFormats?.length > 0 && (
                    <div className="flex items-center gap-2 text-sm text-[var(--color-muted)]">
                      <Video className="h-4 w-4" />
                      <span>Hình thức: {counselor.sessionFormats.join(', ')}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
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
                {counselor.responseTime && (
                  <div className="rounded-lg bg-blue-50 p-3 text-xs">
                    <strong>Phản hồi:</strong> {counselor.responseTime}
                  </div>
                )}
                {canRequest ? (
                  <Button
                    variant="brand"
                    className="w-full"
                    size="lg"
                    onClick={() => setRequestOpen(true)}
                  >
                    <UserPlus className="h-4 w-4" /> Yêu cầu kết nối
                  </Button>
                ) : (
                  <Link to={`/login?next=${encodeURIComponent(`/counselors/${id}`)}`} className="block">
                    <Button variant="brand" className="w-full" size="lg">
                      <Users className="h-4 w-4" /> Đăng nhập để gửi yêu cầu
                    </Button>
                  </Link>
                )}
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

      <RequestConnectionModal
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        counselor={counselor}
      />
    </>
  )
}