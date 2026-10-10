import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  GitCompare,
  Shield,
  Sparkles,
  Star,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import {
  Badge,
  Button,
  Card,
  CardContent,
} from '@/components/ui'
import { avatarColor, avatarInitials, formatVND } from '@/core/format'
import { toCdnUrl } from '@/core/uploads/cloudinary'
import { useRankedCounselors } from '@/features/counselors/data/useCounselors'
import { useAiMatching } from '@/features/ai/data/useAi'

/**
 * @file ClientCounselorsPage — ranked counselors với match breakdown + compare modal.
 *
 * Xếp hạng do BE tính (`GET /counselors/match/ranked`, thuật toán 7 trọng số
 * nằm ở `modules/matching/domain/matcher.ts`). Trước đây FE chấm lại bằng
 * `rankCounselors` với dữ liệu bịa thêm (`courseCount: 3`, `available: true`) —
 * cùng một người có thể ra hạng khác nhau giữa trang này và trang `/counselors`,
 * nên người bệnh không biết con số nào mới đúng.
 */
export function ClientCounselorsPage() {
  const location = useLocation()
  // Fallback đọc từ sessionStorage: `location.state` chỉ tồn tại trong 1 lần
  // navigate qua Link có `state` — mất khi user F5 hoặc click sidebar link.
  // Lưu ở `finish()` của ClientIntakePage giúp user thấy lại context sau
  // refresh, đồng thời cho phép test E2E inject context mà không cần đi qua
  // từng bước intake wizard.
  const persistedContext = (() => {
    try {
      const raw = sessionStorage.getItem('cbt-intake-context')
      return raw ? JSON.parse(raw) : {}
    } catch {
      return {}
    }
  })()
  const intakeContext = location.state || persistedContext || {}

  // Không có kết quả PHQ-9 thì để BE tự suy ra chuyên môn/đối tượng từ intake
  // text — bịa `score: 7` để có sẵn "mặc định trung bình" là ra lệnh chỉ định
  // giả cho người chưa được đánh giá.
  const phqScore = intakeContext.phqResult?.score
  const crisis = intakeContext.phqResult?.crisis ?? false

  const { data, isLoading } = useRankedCounselors({
    phq9Score: phqScore,
    crisis,
    specialtyNeeded: intakeContext.specialtyNeeded,
    populations: intakeContext.populations,
    preferredFormat: 'video',
    intakeText: intakeContext.intakeText,
    ageGroup: intakeContext.ageGroup,
    limit: 6,
  })
  const ranked = data?.counselors || []

  // AI matching (kimi-k3): đề xuất specialty/population + rationale từ intake.
  // Gọi 1 lần khi có intakeText, fallback sang regex matcher nếu LLM fail.
  const intakeText = intakeContext.intakeText
  const aiMatching = useAiMatching()
  const aiRationale = aiMatching.data?.matchRationale
  const aiSpecialties = aiMatching.data?.suggestedSpecialties ?? []
  const crisisCompetenceRequired = aiMatching.data?.crisisCompetenceRequired

  // Gọi AI matching 1 lần khi mount nếu có intakeText.
  useEffect(() => {
    if (intakeText && intakeText.trim().length > 0 && !aiMatching.data && !aiMatching.isPending) {
      aiMatching.mutate({
        intakeText,
        phq9Score: phqScore,
        ageGroup: intakeContext.ageGroup,
        crisisFlag: crisis,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intakeText])

  // Compare modal state
  const [compareIds, setCompareIds] = useState([])
  const [showCompare, setShowCompare] = useState(false)

  const toggleCompare = (id) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev,
    )
  }

  const compareList = ranked.filter((c) => compareIds.includes(c.id))

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Matching</h6>
        <h4>Tham vấn viên <em>phù hợp</em></h4>
        <p>
          Được xếp hạng theo chuyên môn, đối tượng phù hợp và điểm match tổng thể.
          {phqScore != null && (
            <>
              {' '}
              PHQ-9: <strong>{phqScore}/27</strong>
              {crisis && ' • Crisis flag'}
            </>
          )}
        </p>
      </div>

      {/* AI matching rationale */}
      {(aiRationale || aiMatching.isPending) && (
        <Card variant="gradient-border">
          <CardContent className="p-4">
            <div className="flex items-start gap-2">
              <Sparkles className="h-5 w-5 shrink-0 text-brand-600" />
              <div className="flex-1">
                <div className="text-sm font-bold text-brand-700">
                  {aiMatching.isPending ? 'AI đang phân tích intake...' : 'AI gợi ý'}
                </div>
                {aiRationale && (
                  <p className="mt-1 text-sm text-[var(--color-text)]">{aiRationale}</p>
                )}
                {aiSpecialties.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {aiSpecialties.map((s) => (
                      <Badge key={s} variant="brand" className="text-xs">
                        {s}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Compare bar */}
      {compareIds.length > 0 && (
        <Card variant="gradient-border" className="sticky top-20 z-10">
          <CardContent className="flex flex-wrap items-center justify-between gap-2 p-3">
            <div className="flex items-center gap-2">
              <GitCompare className="h-5 w-5 text-brand-600" />
              <span className="text-sm font-medium">
                Đã chọn {compareIds.length}/3 để so sánh
              </span>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setCompareIds([])}>
                Xóa hết
              </Button>
              <Button variant="brand" size="sm" onClick={() => setShowCompare(true)}>
                So sánh ngay
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <p className="text-center text-[var(--color-muted)]">Đang tải...</p>
      ) : ranked.length === 0 ? (
        <p className="text-center text-[var(--color-muted)]">
          Chưa có tham vấn viên nào phù hợp với nhu cầu hiện tại.
        </p>
      ) : (
        <div className="cbt-stagger grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {ranked.map((c) => (
            <CounselorCard
              key={c.id}
              counselor={c}
              isComparing={compareIds.includes(c.id)}
              onToggleCompare={() => toggleCompare(c.id)}
            />
          ))}
        </div>
      )}

      {/* Compare modal */}
      {showCompare && compareList.length > 1 && (
        <CompareModal counselors={compareList} onClose={() => setShowCompare(false)} />
      )}
    </div>
  )
}

function CounselorCard({ counselor, isComparing, onToggleCompare }) {
  const c = counselor

  return (
    <Card interactive className="relative overflow-hidden">
      {/* Match badge */}
      <div className="absolute right-3 top-3">
        <Badge
          variant={c.matchScore >= 80 ? 'success' : c.matchScore >= 60 ? 'info' : 'warning'}
          className="text-base font-bold"
        >
          ⭐ {c.matchScore}%
        </Badge>
      </div>

      {/* Compare checkbox */}
      <button
        onClick={onToggleCompare}
        className={`absolute left-3 top-3 flex h-6 w-6 items-center justify-center rounded border-2 transition ${
          isComparing ? 'border-brand-500 bg-brand-500 text-white' : 'border-[var(--color-border)] bg-white'
        }`}
        aria-label="Chọn để so sánh"
      >
        {isComparing && <CheckCircle2 className="h-4 w-4" />}
      </button>

      <CardContent className="space-y-3 p-5">
        <div className="flex items-start gap-3 pt-10">
          <div className="cbt-avatar-ring h-14 w-14 shrink-0">
            {c.avatar ? (
              <img
                src={toCdnUrl(c.avatar, { w: 80, h: 80, crop: 'fill', gravity: 'face' })}
                alt={c.fullName}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center text-sm font-bold text-white"
                style={{ backgroundColor: avatarColor(c.fullName) }}
              >
                {avatarInitials(c.fullName)}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-bold">{c.fullName}</h3>
            <p className="truncate text-sm text-[var(--color-muted)]">{c.title}</p>
          </div>
        </div>

        {/* Match reasons */}
        {counselor.reasons && counselor.reasons.length > 0 && (
          <div className="rounded-lg bg-brand-50 p-2.5 text-xs">
            <strong className="text-brand-700">Lý do match:</strong>
            <ul className="mt-1 space-y-0.5 text-[var(--color-text)]">
              {counselor.reasons.slice(0, 3).map((r, i) => (
                <li key={i} className="flex items-start gap-1">
                  <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap gap-1">
          {c.specialty.slice(0, 3).map((s) => (
            <Badge key={s} variant="brand">
              {s}
            </Badge>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs text-[var(--color-muted)]">
          <span className="flex items-center gap-1">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {c.rating}
          </span>
          <span className="flex items-center gap-1">
            <Briefcase className="h-3 w-3" /> {c.totalSessions} phiên
          </span>
          <span className="flex items-center gap-1">
            <Award className="h-3 w-3" /> {c.experience} năm
          </span>
        </div>

        {/* Clinical indicators */}
        <div className="flex flex-wrap gap-1">
          {c.crisisCompetent && (
            <Badge variant="warning" className="text-xs">
              <Shield className="mr-1 inline h-3 w-3" />
              Crisis
            </Badge>
          )}
          {c.maxSeverity && (
            <Badge variant="info" className="text-xs">
              Max: {c.maxSeverity}
            </Badge>
          )}
        </div>

        <div className="flex items-baseline justify-between border-t pt-3">
          <div>
            <div className="cbt-stat-card-value text-xl">{formatVND(c.pricePerSession)}</div>
            <div className="text-xs text-[var(--color-muted)]">/ buổi</div>
          </div>
          <Link
            to={`/counselors/${c.id}`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 transition-all duration-200 hover:gap-2 hover:text-brand-700"
          >
            Xem chi tiết <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}

function CompareModal({ counselors, onClose }) {
  const fields = [
    { key: 'fullName', label: 'Họ tên' },
    { key: 'specialty', label: 'Chuyên môn', format: (v) => v?.join(', ') },
    { key: 'rating', label: 'Rating' },
    { key: 'experience', label: 'Kinh nghiệm', format: (v) => `${v}+ năm` },
    { key: 'pricePerSession', label: 'Phí / buổi', format: (v) => formatVND(v) },
    { key: 'location', label: 'Vị trí' },
    { key: 'languages', label: 'Ngôn ngữ' },
    { key: 'populationSuitability', label: 'Đối tượng', format: (v) => v?.length },
    { key: 'treatmentModalities', label: 'Phương pháp', format: (v) => v?.join(', ') },
    { key: 'crisisCompetent', label: 'Crisis competent', format: (v) => (v ? '✓' : '✗') },
    { key: 'maxSeverity', label: 'Max severity' },
    { key: 'matchScore', label: 'Match score', suffix: '%' },
  ]

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- lớp phủ nền chỉ bắt click để đóng modal; phần tương tác thật nằm trong khối bên dưới.
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      // Chỉ đóng khi bấm TRÚNG lớp phủ, dùng `e.target === e.currentTarget` thay
      // vì stopPropagation trên lớp con — không cần handler ở lớp bên trong nên
      // không phát sinh lỗi a11y "static element interactions".
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      {
        /* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- khối nội dung chỉ dùng handler để bắt phím Escape; các điều khiển tương tác thật nằm ở nút bên trong. */
        <div
          className="max-h-[90vh] w-full max-w-5xl overflow-auto rounded-[var(--radius-card)] bg-white shadow-2xl"
          onKeyDown={(e) => {
            if (e.key === 'Escape') onClose?.()
          }}
        >
        <div className="sticky top-0 flex items-center justify-between border-b bg-white p-4">
          <h2 className="text-xl font-bold">So sánh {counselors.length} tham vấn viên</h2>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-brand-50">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-x-auto p-4">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="border-b p-3 text-left text-xs text-[var(--color-muted)]">Tiêu chí</th>
                {counselors.map((c) => (
                  <th key={c.id} className="border-b p-3 text-center">
                    <div className="font-bold">{c.fullName}</div>
                    <div className="text-xs text-[var(--color-muted)]">{c.title}</div>
                    <Badge variant="info" className="mt-1">
                      {c.matchScore}%
                    </Badge>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fields.map((f) => (
                <tr key={f.key}>
                  <td className="border-b p-3 font-medium">{f.label}</td>
                  {counselors.map((c) => {
                    const val = c[f.key]
                    const display = f.format ? f.format(val) : val
                    return (
                      <td key={c.id} className="border-b p-3 text-center">
                        {display}
                        {f.suffix && f.suffix}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </div>
      }
    </div>
  )
}