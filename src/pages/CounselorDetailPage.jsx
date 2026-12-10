import { ArrowLeft, ArrowRight, BadgeCheck, MapPin, Star } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { formatVND } from '@/core/format'
import { useMyConnectionRequests } from '@/features/connection-requests/data/useConnectionRequests'
import { connectionEligibility } from '@/features/connection-requests/domain/connectionEligibility'
import { RequestConnectionModal } from '@/features/connection-requests/ui/RequestConnectionModal'
import { useCounselor } from '@/features/counselors/data/useCounselors'
import {
  formatMaxSeverity,
  formatModalities,
  formatNextAvailable,
  formatSessionFormats,
} from '@/features/counselors/domain/counselorLabels'
import { counselorInitials } from '@/features/counselors/domain/matchTone'
import { getCurrentUser } from '@/stores/authStore'

const POPULATION_LABELS = {
  adolescents: 'Thanh thiếu niên',
  adults: 'Người trưởng thành',
  older_adults: 'Người cao tuổi',
  veterans: 'Cựu chiến binh',
  perinatal: 'Phụ nữ sau sinh',
  telehealth_ok: 'Tư vấn từ xa',
  comorbidity_ok: 'Đồng bệnh',
  axis_ii_ok: 'Rối loạn nhân cách',
}

const populationLabel = (slug) => POPULATION_LABELS[slug] ?? slug

/**
 * @file CounselorDetailPage — hồ sơ tham vấn viên.
 *
 * Dùng chung design language với các trang client khác: large-title header,
 * các nhóm nội dung `.cbt-surface` (bo 24px, hairline ring) trên nền xám,
 * `divide-y` cho danh sách, và CTA capsule màu thương hiệu. Không còn đường
 * kẻ toàn chiều rộng / nhãn 11px kiểu editorial cũ.
 *
 * Mọi giá trị máy đọc từ API (`video`, `moderate`, ISO datetime) đều đi qua
 * `features/counselors/domain/counselorLabels` trước khi hiển thị.
 *
 * Render ở 2 ngữ cảnh:
 *  - `/client/counselors/:id` (trong DashboardShell) → `context="client"`.
 *  - `/counselors/:id` (public) → trang tự bọc padding riêng.
 */
export function CounselorDetailPage({ context }) {
  const { id } = useParams()
  const location = useLocation()
  const { data: counselor, isLoading, error } = useCounselor(id)
  const [requestOpen, setRequestOpen] = useState(false)
  // Lượt gợi ý AI dẫn tới hồ sơ này (từ danh sách gợi ý). Đến từ URL trực
  // tiếp thì không có, và yêu cầu kết nối vẫn gửi được mà không kèm id.
  const recommendationRunId = location.state?.recommendationRunId

  const isClientArea = context === 'client'
  const backTo = isClientArea ? '/client/counselors' : '/counselors'
  const backLabel = isClientArea ? 'Tìm tham vấn viên' : 'Danh sách tham vấn viên'
  const wrapper = isClientArea
    ? 'mx-auto w-full max-w-4xl space-y-8 py-6 sm:py-8'
    : 'mx-auto w-full max-w-4xl space-y-8 px-4 py-10 sm:px-6'

  const user = getCurrentUser()
  const canRequest = user?.role === 'client'
  const requestsQuery = useMyConnectionRequests({ enabled: canRequest })
  const eligibility = connectionEligibility(
    requestsQuery.data?.requests,
    id,
    requestsQuery.data?.assignedCounselorId,
  )

  if (isLoading) {
    return (
      <div className={wrapper}>
        <p className="py-10 text-center text-sm text-slate-500" role="status">
          Đang tải hồ sơ…
        </p>
      </div>
    )
  }

  if (error || !counselor) {
    return (
      <div className={wrapper}>
        <div className="cbt-surface px-6 py-14 text-center">
          <p className="text-xl font-semibold text-slate-900">Không tìm thấy tham vấn viên</p>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-600">
            Hồ sơ này không tồn tại hoặc đã ngừng hoạt động.
          </p>
          <Link to={backTo} className="cbt-action mt-6 inline-flex">
            <ArrowLeft aria-hidden="true" />
            {backLabel}
          </Link>
        </div>
      </div>
    )
  }

  const specialty = counselor.specialty ?? []
  const modalities = formatModalities(counselor.treatmentModalities)
  const populations = counselor.populationSuitability ?? []
  const education = counselor.education ?? []
  const certifications = counselor.certifications ?? []
  const sessionFormats = formatSessionFormats(counselor.sessionFormats)
  const maxSeverity = formatMaxSeverity(counselor.maxSeverity)
  const nextAvailable = formatNextAvailable(counselor.nextAvailable)

  /** Hàng thông tin nhanh: chỉ hiện mục có dữ liệu, không để dòng "—". */
  const facts = [
    ['Phương thức buổi', sessionFormats],
    ['Ngôn ngữ', counselor.languages],
    ['Cách tiếp cận', counselor.approach],
    ['Mức độ ca tối đa', maxSeverity],
    ['Thời gian phản hồi', counselor.responseTime],
  ].filter(([, value]) => Boolean(value))

  return (
    <div className={wrapper}>
      <Link
        to={backTo}
        className="ed-fade inline-flex min-h-9 items-center gap-1.5 text-[13px] font-medium text-slate-500 transition-colors duration-150 hover:text-slate-900 active:opacity-60"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {backLabel}
      </Link>

      {/* ─── Hồ sơ: avatar + tên + chỉ số + CTA ─── */}
      <section className="cbt-surface ed-rise p-6 sm:p-8" aria-labelledby="counselor-name">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-4 sm:gap-5">
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xl font-semibold tracking-[-0.01em] text-brand-700 sm:h-20 sm:w-20 sm:text-2xl"
              aria-hidden="true"
            >
              {counselorInitials(counselor.nickname || 'Tham vấn viên')}
            </div>
            <div className="min-w-0">
              <h1
                id="counselor-name"
                className="text-balance text-3xl font-bold leading-[1.05] tracking-[-0.025em] text-slate-900 sm:text-4xl"
              >
                {counselor.nickname || 'Tham vấn viên'}
              </h1>
              {counselor.uniqueCode ? (
                <p className="mt-2 text-sm text-slate-500">
                  @{counselor.uniqueCode.replace(/^@/, '')}
                </p>
              ) : null}
              {counselor.title ? (
                <p className="mt-1.5 text-[15px] leading-snug text-slate-600">{counselor.title}</p>
              ) : null}

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {typeof counselor.rating === 'number' ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-surface-2)] px-3 py-1 text-[13px] font-medium tabular-nums text-slate-700">
                    <Star
                      className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                      aria-hidden="true"
                    />
                    {counselor.rating}
                  </span>
                ) : null}
                {counselor.totalSessions != null ? (
                  <span className="rounded-full bg-[var(--color-surface-2)] px-3 py-1 text-[13px] font-medium tabular-nums text-slate-700">
                    {counselor.totalSessions} phiên
                  </span>
                ) : null}
                {counselor.experience != null ? (
                  <span className="rounded-full bg-[var(--color-surface-2)] px-3 py-1 text-[13px] font-medium tabular-nums text-slate-700">
                    {counselor.experience} năm kinh nghiệm
                  </span>
                ) : null}
                {counselor.crisisCompetent ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-[13px] font-medium text-rose-700">
                    <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Xử lý khủng hoảng
                  </span>
                ) : null}
              </div>

              {counselor.location ? (
                <p className="mt-3 flex items-center gap-1.5 text-[13px] text-slate-500">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {counselor.location}
                </p>
              ) : null}
            </div>
          </div>

          <div className="shrink-0 sm:text-right">
            <p className="text-[13px] text-slate-500">Phí mỗi buổi</p>
            <p className="mt-1 text-3xl font-bold leading-none tracking-[-0.03em] tabular-nums text-slate-900">
              {formatVND(counselor.pricePerSession)}
            </p>
            {nextAvailable ? (
              <p className="mt-1.5 text-[13px] text-slate-500">Lịch trống: {nextAvailable}</p>
            ) : null}
          </div>
        </div>

        <div className="mt-6 border-t border-slate-900/[0.06] pt-5">
          {canRequest ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-md text-[13px] leading-relaxed text-slate-600">
                {requestsQuery.isLoading
                  ? 'Đang kiểm tra trạng thái kết nối…'
                  : requestsQuery.isError
                    ? 'Chưa kiểm tra được trạng thái kết nối. Vui lòng tải lại trước khi gửi.'
                    : eligibility.message}
              </p>
              {eligibility.allowed ? (
                <Button
                  variant="brand"
                  size="lg"
                  disabled={requestsQuery.isLoading || requestsQuery.isError}
                  onClick={() => setRequestOpen(true)}
                  className="shrink-0 rounded-full"
                >
                  {eligibility.label}
                  <ArrowRight aria-hidden="true" />
                </Button>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="brand">
                    <Link
                      to={
                        eligibility.status === 'connected' ? '/client/chat' : '/client/my-requests'
                      }
                    >
                      {eligibility.status === 'connected' ? 'Mở tin nhắn' : 'Xem yêu cầu của tôi'}
                    </Link>
                  </Button>
                  <span className="self-center text-sm font-semibold text-brand-700">
                    {eligibility.label}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-md text-[13px] leading-relaxed text-slate-600">
                Đăng nhập bằng tài khoản bệnh nhân để gửi yêu cầu kết nối.
              </p>
              <Button asChild variant="brand" size="lg" className="shrink-0 rounded-full">
                <Link
                  to={`/login?next=${encodeURIComponent(
                    isClientArea ? `/client/counselors/${id}` : `/counselors/${id}`,
                  )}`}
                >
                  Đăng nhập để kết nối
                </Link>
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* ─── Giới thiệu ─── */}
      {counselor.bio ? (
        <section className="cbt-surface cbt-reveal p-6 sm:p-8" aria-labelledby="bio-heading">
          <h2 id="bio-heading" className="text-xl font-semibold tracking-[-0.01em] text-slate-900">
            Giới thiệu
          </h2>
          <p className="mt-3 text-pretty text-[15px] leading-relaxed text-slate-700">
            {counselor.bio}
          </p>
        </section>
      ) : null}

      {/* ─── Chuyên môn ─── */}
      <section className="cbt-surface cbt-reveal p-6 sm:p-8" aria-labelledby="expertise-heading">
        <h2
          id="expertise-heading"
          className="text-xl font-semibold tracking-[-0.01em] text-slate-900"
        >
          Chuyên môn
        </h2>

        {specialty.length > 0 ? (
          <ul className="mt-4 flex flex-wrap gap-2" role="list">
            {specialty.map((s) => (
              <li
                key={s}
                className="rounded-full bg-brand-50 px-3 py-1.5 text-[13px] font-medium text-brand-700"
              >
                {s}
              </li>
            ))}
          </ul>
        ) : null}

        {facts.length > 0 ? (
          <dl className="mt-6 divide-y divide-slate-900/[0.06] border-t border-slate-900/[0.06]">
            {facts.map(([label, value]) => (
              <div key={label} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:gap-6">
                <dt className="w-44 shrink-0 text-[13px] text-slate-500">{label}</dt>
                <dd className="text-[15px] leading-relaxed text-slate-800">{value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </section>

      {/* ─── Phương pháp trị liệu + đối tượng phù hợp ─── */}
      {modalities.length > 0 || populations.length > 0 ? (
        <section
          className="cbt-surface cbt-reveal p-6 sm:p-8"
          aria-label="Phương pháp và đối tượng"
        >
          <div className="grid gap-8 sm:grid-cols-2">
            {modalities.length > 0 ? (
              <div>
                <h2 className="text-xl font-semibold tracking-[-0.01em] text-slate-900">
                  Phương pháp trị liệu
                </h2>
                <ul className="mt-3 flex flex-wrap gap-2" role="list">
                  {modalities.map((m) => (
                    <li
                      key={m}
                      className="rounded-full bg-[var(--color-surface-2)] px-3 py-1.5 text-[13px] font-medium text-slate-700"
                    >
                      {m}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {populations.length > 0 ? (
              <div>
                <h2 className="text-xl font-semibold tracking-[-0.01em] text-slate-900">
                  Đối tượng phù hợp
                </h2>
                <ul className="mt-3 flex flex-wrap gap-2" role="list">
                  {populations.map((p) => (
                    <li
                      key={p}
                      className="rounded-full bg-[var(--color-surface-2)] px-3 py-1.5 text-[13px] font-medium text-slate-700"
                    >
                      {populationLabel(p)}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* ─── Học vấn + chứng chỉ ─── */}
      {education.length > 0 || certifications.length > 0 ? (
        <section
          className="cbt-surface cbt-reveal overflow-hidden"
          aria-label="Học vấn và chứng chỉ"
        >
          {education.length > 0 ? (
            <div className="p-6 sm:p-8">
              <h2 className="text-xl font-semibold tracking-[-0.01em] text-slate-900">Học vấn</h2>
              <ol className="mt-4 divide-y divide-slate-900/[0.06]" role="list">
                {education.map((entry) => (
                  <li key={`${entry.degree}-${entry.year}`} className="flex flex-col gap-0.5 py-3">
                    <span className="text-[15px] font-medium text-slate-900">{entry.degree}</span>
                    <span className="text-[13px] text-slate-500">
                      {[entry.institution, entry.year].filter(Boolean).join(' · ')}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          {certifications.length > 0 ? (
            <div className="border-t border-slate-900/[0.06] p-6 sm:p-8">
              <h2 className="text-xl font-semibold tracking-[-0.01em] text-slate-900">Chứng chỉ</h2>
              <ul className="mt-4 space-y-2.5" role="list">
                {certifications.map((cert) => (
                  <li key={cert} className="flex items-start gap-2.5 text-[15px] text-slate-800">
                    <span
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600"
                      aria-hidden="true"
                    />
                    {cert}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}

      <RequestConnectionModal
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        counselor={counselor}
        recommendationRunId={recommendationRunId}
      />
    </div>
  )
}
