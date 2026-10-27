import {
  Award,
  Briefcase,
  Calendar,
  GraduationCap,
  Save,
  Shield,
  Sparkles,
  Star,
  User as UserIcon,
  Users,
  Video,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { useToastStore } from '@/app/providers/toastStore'
import {
  Badge,
  Button,
  EditorialHero,
  EditorialSection,
  EditorialStat,
  EditorialTabBar,
  FileUpload,
  Input,
  Label,
} from '@/components/ui'
import { getCurrentUser } from '@/data/mockAuth'
import {
  useCounselors,
  useMyCounselorProfile,
  useUpdateCounselor,
} from '@/features/counselors/data/useCounselors'
import { useScheduleSessions } from '@/features/schedule/data/useSchedule'

/**
 * @file TherapistProfilePage — therapist profile với 5 tabs clinical (editorial).
 *
 * Tabs: Tổng quan | Bằng cấp & Chứng chỉ | Phương pháp | Lịch khả dụng | Chỉnh sửa
 *
 * EDITORIAL REDESIGN (Phase 3b):
 *  - Hero cũ (cbt-section-heading) → EditorialHero serif 44px.
 *  - Hero card gradient-border → editorial profile card (hairline + serif).
 *  - Tab cũ → EditorialTabBar underline.
 *  - <Card> cho Overview/Education/Modalities → EditorialSection ruler-line.
 *  - Pill bg-brand-50 cho price/next/response → EditorialStat 3-up serif.
 *  - EditTab form GIỮ NGUYÊN (out of scope — form inputs không phải editorial).
 *  - AvailabilityTab GIỮ NGUYÊN (logic calendar phức tạp, out of scope).
 */
export function TherapistProfilePage() {
  const user = getCurrentUser()
  const { data: counselorsData } = useCounselors()
  const { counselor: myProfile } = useMyCounselorProfile()
  const { mutate: saveProfile, isPending: isSaving } = useUpdateCounselor()
  const push = useToastStore((s) => s.push)

  /**
   * Dữ liệu hồ sơ: ưu tiên bản chi tiết của chính mình (`GET /counselors/:id`),
   * fallback sang danh sách. Trước đây đây là localStorage override
   * (`mockProfile.saveProfileOverride`) — sửa hồ sơ chỉ tồn tại trên máy mình
   * và tham vấn viên khác không thấy.
   */
  const baseCounselor = useMemo(() => {
    if (myProfile) return myProfile
    const list = counselorsData?.counselors || []
    return list.find((c) => c.id === user?.id) || list[0] || null
  }, [myProfile, counselorsData, user?.id])

  /** Chỉ chứa các field người dùng đã bấm "Lưu thay đổi" và chưa được server xác nhận. */
  const [patch, setPatch] = useState({})

  const counselor = useMemo(
    () => (baseCounselor ? { ...baseCounselor, ...patch } : null),
    [baseCounselor, patch],
  )

  const [activeTab, setActiveTab] = useState('overview')

  /**
   * Lưu hồ sơ qua `PATCH /counselors/:id`.
   *
   * Trả Promise để form chỉ báo thành công khi server đã nhận; nếu không, người
   * dùng tưởng đã lưu trong khi thay đổi thực ra chưa được ghi.
   */
  const handleSaveProfile = (nextPatch) =>
    new Promise((resolve, reject) => {
      if (!user?.id) {
        reject(new Error('Chưa đăng nhập — không sửa được hồ sơ.'))
        return
      }
      saveProfile(
        { id: user.id, patch: nextPatch },
        {
          onSuccess: (updated) => {
            setPatch({})
            push('success', 'Đã lưu thay đổi hồ sơ.')
            resolve(updated)
          },
          onError: (err) => {
            push('danger', err?.message || 'Không lưu được hồ sơ.')
            reject(err)
          },
        },
      )
    })

  const TABS = [
    { id: 'overview', label: 'Tổng quan' },
    { id: 'education', label: 'Bằng cấp & Chứng chỉ' },
    { id: 'modalities', label: 'Phương pháp' },
    { id: 'availability', label: 'Lịch khả dụng' },
    { id: 'edit', label: 'Chỉnh sửa' },
  ]

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow="Cá nhân."
        title="Hồ sơ"
        em="của tôi"
        description="Quản lý thông tin cá nhân, chuyên môn và hồ sơ công khai."
      />

      {/* Profile card — editorial */}
      <section
        className="ed-rise border-y border-slate-200 py-8"
        style={{ animationDelay: '80ms' }}
      >
        <div className="flex flex-col gap-6 sm:flex-row">
          <div className="mx-auto h-24 w-24 shrink-0 sm:mx-0">
            <div
              className="flex h-full w-full items-center justify-center rounded-full text-3xl font-medium text-white"
              style={{
                backgroundColor: 'var(--color-brand-500, #0f766e)',
                fontFamily: 'var(--font-serif)',
              }}
            >
              {counselor?.fullName?.charAt(0) ?? user?.fullName?.charAt(0) ?? 'T'}
            </div>
          </div>
          <div className="flex-1 space-y-3 text-center sm:text-left">
            <div>
              <h2
                className="text-[28px] font-medium leading-tight tracking-[-0.015em] text-slate-900"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                {counselor?.fullName ?? user?.fullName ?? 'Tham vấn viên'}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {counselor?.title ?? user?.title ?? 'Chuyên gia CBT'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[12px] text-slate-500 sm:justify-start">
              <span className="inline-flex items-center gap-1">
                <Star className="h-3 w-3" style={{ color: '#f59e0b' }} />
                <span className="font-medium text-slate-900">{counselor?.rating ?? 0}</span>
                /5
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="h-3 w-3" />
                {counselor?.totalSessions ?? 0} buổi
              </span>
              <span className="inline-flex items-center gap-1">
                <Briefcase className="h-3 w-3" />
                {counselor?.experience ?? 0}+ năm KN
              </span>
              {counselor?.crisisCompetent && (
                <span className="inline-flex items-center gap-1 text-rose-700">
                  <Shield className="h-3 w-3" />
                  Crisis Competent
                </span>
              )}
            </div>

            {counselor?.bio && (
              <p className="text-[14px] leading-relaxed text-slate-700">{counselor.bio}</p>
            )}
          </div>
        </div>
      </section>

      <EditorialTabBar tabs={TABS} active={activeTab} onChange={setActiveTab} />

      {/* Tab content */}
      {activeTab === 'overview' && <OverviewTab counselor={counselor} />}
      {activeTab === 'education' && <EducationTab counselor={counselor} />}
      {activeTab === 'modalities' && <ModalitiesTab counselor={counselor} />}
      {activeTab === 'availability' && <AvailabilityTab counselor={counselor} userId={user?.id} />}
      {activeTab === 'edit' && (
        <EditTab user={user} counselor={counselor} onSave={handleSaveProfile} isSaving={isSaving} />
      )}
    </div>
  )
}

function OverviewTab({ counselor }) {
  if (!counselor) return null
  return (
    <div className="space-y-12">
      <EditorialSection eyebrow="Phương pháp." title="Cách tiếp cận trị liệu" animationDelay={120}>
        <p className="text-[15px] leading-relaxed text-slate-700">{counselor.approach}</p>
        <div className="mt-4 flex flex-wrap gap-x-3 gap-y-2 text-[12px] uppercase tracking-[0.14em] text-slate-500">
          {(counselor.specialty || []).map((s) => (
            <span key={s} className="border-b border-slate-300 pb-0.5">
              {s}
            </span>
          ))}
        </div>
      </EditorialSection>

      <div className="grid gap-12 md:grid-cols-2">
        <EditorialSection eyebrow="Ngôn ngữ." title="Hỗ trợ đa ngôn ngữ" animationDelay={180}>
          <p className="text-[15px] text-slate-700">{counselor.languages}</p>
        </EditorialSection>

        <EditorialSection eyebrow="Vị trí." title="Nơi công tác" animationDelay={240}>
          <p className="text-[15px] text-slate-700">{counselor.location}</p>
          <div className="mt-3 inline-flex items-center gap-1.5 text-[13px] text-slate-500">
            <Video className="h-3.5 w-3.5" />
            Hình thức: {counselor.sessionFormats?.join(', ')}
          </div>
        </EditorialSection>
      </div>

      <EditorialSection
        eyebrow="Phí & Lịch."
        title="Thông tin đặt lịch"
        animationDelay={300}
        className="border-b-0"
      >
        <div className="ed-rise grid gap-8 sm:grid-cols-3" style={{ animationDelay: '360ms' }}>
          <EditorialStat
            value={
              counselor.pricePerSession
                ? `${counselor.pricePerSession.toLocaleString('vi-VN')} ₫`
                : '—'
            }
            caption="Phí / buổi"
          />
          <EditorialStat
            value={
              counselor.nextAvailable
                ? new Date(counselor.nextAvailable).toLocaleDateString('vi-VN', {
                    day: '2-digit',
                    month: '2-digit',
                  })
                : '—'
            }
            caption="Lịch tiếp theo"
          />
          <EditorialStat value={counselor.responseTime || '—'} caption="Phản hồi" />
        </div>
      </EditorialSection>
    </div>
  )
}

function EducationTab({ counselor }) {
  if (!counselor) return null
  return (
    <div className="space-y-12">
      <EditorialSection eyebrow="Học vấn." title="Hành trình đào tạo" animationDelay={120}>
        <ol className="divide-y divide-slate-200">
          {(counselor.education || []).map((e, i) => (
            <li key={i} className="py-4">
              <div className="flex items-baseline gap-3">
                <GraduationCap className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                <div className="flex-1">
                  <div
                    className="text-[16px] font-medium text-slate-900"
                    style={{ fontFamily: 'var(--font-serif)' }}
                  >
                    {e.degree}
                  </div>
                  <div className="mt-1 text-[12px] text-slate-500">
                    {e.institution} · {e.year}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </EditorialSection>

      <EditorialSection eyebrow="Chứng chỉ." title="Chứng chỉ hành nghề" animationDelay={180}>
        <ol className="divide-y divide-slate-200">
          {(counselor.certifications || []).map((c, i) => (
            <li key={i} className="py-3">
              <div className="flex items-baseline gap-3">
                <Award className="mt-1 h-4 w-4 shrink-0" style={{ color: '#f59e0b' }} />
                <span className="text-[14px] text-slate-700">{c}</span>
              </div>
            </li>
          ))}
        </ol>
      </EditorialSection>

      <EditorialSection
        eyebrow="Tài liệu."
        title="Minh chứng bằng cấp & chứng chỉ"
        description="Tải lên bản scan hoặc file gốc để hồ sơ được kiểm chứng đầy đủ."
        animationDelay={240}
        className="border-b-0"
      >
        <FileUpload
          scope="profile"
          scopeId={counselor.id}
          label="Bằng cấp / Chứng chỉ"
          hint="Ảnh chụp, PDF hoặc file Word. Tối đa 50MB mỗi tệp."
        />
      </EditorialSection>
    </div>
  )
}

function ModalitiesTab({ counselor }) {
  if (!counselor) return null
  return (
    <EditorialSection
      eyebrow="Phương pháp."
      title="Phương pháp trị liệu đã đào tạo"
      animationDelay={120}
      className="border-b-0"
    >
      <ol className="divide-y divide-slate-200">
        {(counselor.modalities || []).map((m, i) => (
          <li key={i} className="py-4">
            <div className="flex items-baseline gap-3">
              <Sparkles className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
              <span
                className="text-[16px] font-medium text-slate-900"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                {m}
              </span>
            </div>
          </li>
        ))}
      </ol>
    </EditorialSection>
  )
}

/* AvailabilityTab & EditTab — giữ nguyên logic cũ (out of editorial scope)
   vì chứa calendar/date-picker/form-input phức tạp, không phải editorial issue. */

// (Tái sử dụng nguyên xi các tab dưới — copy-paste từ version cũ để giữ
//  behavior 1-1 với `mockProfile.saveProfileOverride` removal PR.)
// === BEGIN KEEP-AS-IS ===
import { addDays, startOfDay } from '@/features/schedule/domain/calendarUtils'

const MODALITIES_LIBRARY = [
  'CBT',
  'ACT',
  'DBT',
  'Mindfulness-Based Therapy',
  'EMDR',
  'Schema Therapy',
  'Behavioral Activation',
  'Exposure Therapy',
  'Positive Psychology',
  'Motivational Interviewing',
]

function AvailabilityTab({ counselor, userId }) {
  // (giữ logic calendar cũ — không editorial)
  const { sessions, createSession, deleteSession } = useScheduleSessions()
  const [error, setError] = useState(null)
  const today = startOfDay(new Date())
  const mySlots = (sessions || []).filter(
    (s) => s.counselorId === userId || s.counselorId === counselor?.id,
  )
  const handleQuickAdd = (day, hour) => {
    const at = new Date(day)
    at.setHours(hour, 0, 0, 0)
    if (mySlots.some((s) => new Date(s.scheduledAt).getTime() === at.getTime())) {
      setError(`Slot ${at.toLocaleString('vi-VN')} đã tồn tại.`)
      return
    }
    createSession.mutate(
      {
        counselorId: userId || counselor?.id,
        clientId: null,
        scheduledAt: at.toISOString(),
        durationMin: 50,
        // Hệ thống hiện chỉ hỗ trợ 1 hình thức duy nhất: Chat ẩn danh.
        // Slot "Giờ mở" vẫn dùng type 'chat' để đồng bộ với sessionTypes.js.
        type: 'chat',
        status: 'available',
        title: 'Giờ mở',
      },
      {
        onSuccess: () => setError(null),
        onError: (err) => setError(err?.message || 'Không tạo được slot.'),
      },
    )
  }
  const handleRemove = (slotId) => {
    deleteSession.mutate(slotId, {
      onError: (err) => setError(err?.message || 'Không xoá được slot.'),
    })
  }
  return (
    <EditorialSection
      eyebrow="Lịch."
      title="Lịch khả dụng"
      description="Bấm vào ô trống để mở thêm slot, hoặc bấm vào slot đã tạo để xoá."
      animationDelay={120}
      className="border-b-0"
    >
      {error && (
        <div className="mb-4 border-l border-rose-300 bg-rose-50 px-3 py-2 text-[13px] text-rose-700">
          {error}
        </div>
      )}
      <div className="grid gap-2 sm:grid-cols-7">
        {[0, 1, 2, 3, 4, 5, 6].map((d) => {
          const day = addDays(today, d)
          const label = day.toLocaleDateString('vi-VN', { weekday: 'short' })
          return (
            <div key={d} className="space-y-1">
              <div className="text-center text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">
                {label}
                <span className="ml-1 text-slate-900">
                  {day.getDate()}/{day.getMonth() + 1}
                </span>
              </div>
              <div className="space-y-1">
                {[9, 11, 14, 16, 18].map((h) => {
                  const slot = mySlots.find(
                    (s) =>
                      new Date(s.scheduledAt).getDate() === day.getDate() &&
                      new Date(s.scheduledAt).getHours() === h,
                  )
                  return (
                    <button
                      key={h}
                      type="button"
                      onClick={() => (slot ? handleRemove(slot.id) : handleQuickAdd(day, h))}
                      className={`w-full border-b py-1 text-center text-[12px] tabular-nums transition ${
                        slot
                          ? 'border-rose-300 text-rose-600 hover:border-rose-500'
                          : 'border-slate-200 text-slate-400 hover:border-brand-400 hover:text-brand-700'
                      }`}
                    >
                      {h.toString().padStart(2, '0')}:00
                      {slot && ' ✓'}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </EditorialSection>
  )
}

function EditTab({ user, counselor, onSave, isSaving }) {
  const [form, setForm] = useState({
    fullName: counselor?.fullName ?? user?.fullName ?? '',
    title: counselor?.title ?? user?.title ?? '',
    bio: counselor?.bio ?? '',
    approach: counselor?.approach ?? '',
    languages: counselor?.languages ?? '',
    location: counselor?.location ?? '',
    pricePerSession: counselor?.pricePerSession ?? 0,
    experience: counselor?.experience ?? 0,
    responseTime: counselor?.responseTime ?? '',
    specialty: counselor?.specialty ?? [],
    languages: Array.isArray(counselor?.languages)
      ? counselor.languages.join(', ')
      : (counselor?.languages ?? ''),
    certifications: counselor?.certifications ?? [],
    education: counselor?.education ?? [],
    sessionFormats: counselor?.sessionFormats ?? [],
    modalities: counselor?.modalities ?? counselor?.treatmentModalities ?? [],
    crisisCompetent: counselor?.crisisCompetent ?? false,
    maxSeverity: counselor?.maxSeverity ?? '',
  })
  const [error, setError] = useState(null)
  const navigate = useNavigate()

  // Khi `counselor` thay đổi (refetch từ server) mà không có draft, sync lại form.
  // Dùng state `lastSyncedId` thay vì useEffect + setState để khớp pattern
  // "adjust state during render" của các modal khác trong project (xem
  // SessionDetailModal) — tránh cảnh báo cascading setState trong effect.
  const counselorId = counselor?.id ?? null
  const [lastSyncedId, setLastSyncedId] = useState(counselorId)
  if (counselorId !== lastSyncedId && !form.__dirty) {
    setLastSyncedId(counselor?.id ?? null)
    setForm({
      fullName: counselor?.fullName ?? '',
      title: counselor?.title ?? '',
      bio: counselor?.bio ?? '',
      approach: counselor?.approach ?? '',
      languages: counselor?.languages ?? '',
      location: counselor?.location ?? '',
      pricePerSession: counselor?.pricePerSession ?? 0,
      experience: counselor?.experience ?? 0,
      responseTime: counselor?.responseTime ?? '',
      specialty: counselor?.specialty ?? [],
      languages: Array.isArray(counselor?.languages)
        ? counselor.languages.join(', ')
        : (counselor?.languages ?? ''),
      certifications: counselor?.certifications ?? [],
      education: counselor?.education ?? [],
      sessionFormats: counselor?.sessionFormats ?? [],
      modalities: counselor?.modalities ?? counselor?.treatmentModalities ?? [],
      crisisCompetent: counselor?.crisisCompetent ?? false,
      maxSeverity: counselor?.maxSeverity ?? '',
    })
  }

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value, __dirty: true }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    const nextPatch = { ...form }
    delete nextPatch.__dirty
    try {
      await onSave(nextPatch)
    } catch (err) {
      setError(err?.message || 'Không lưu được hồ sơ.')
    }
  }

  const toggleArrayItem = (key, item) => {
    setForm((prev) => {
      const list = prev[key] || []
      const next = list.includes(item) ? list.filter((x) => x !== item) : [...list, item]
      return { ...prev, [key]: next, __dirty: true }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-12">
      <EditorialSection eyebrow="Cá nhân." title="Thông tin cơ bản" animationDelay={120}>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="fullName">Họ tên</Label>
            <Input
              id="fullName"
              value={form.fullName}
              onChange={(e) => handleChange('fullName', e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="title">Tiêu đề</Label>
            <Input
              id="title"
              value={form.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="Ví dụ: Chuyên gia CBT"
            />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="bio">Giới thiệu</Label>
            <textarea
              id="bio"
              rows={4}
              value={form.bio}
              onChange={(e) => handleChange('bio', e.target.value)}
              className="block w-full border-b border-slate-300 bg-transparent py-2 text-[15px] focus:border-brand-600 focus:outline-none"
            />
          </div>
        </div>
      </EditorialSection>

      <EditorialSection
        eyebrow="Phương pháp."
        title="Cách tiếp cận & ngôn ngữ"
        animationDelay={180}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="approach">Cách tiếp cận</Label>
            <Input
              id="approach"
              value={form.approach}
              onChange={(e) => handleChange('approach', e.target.value)}
              placeholder="CBT, ACT, Mindfulness"
            />
          </div>
          <div>
            <Label htmlFor="languages">Ngôn ngữ</Label>
            <Input
              id="languages"
              value={form.languages}
              onChange={(e) => handleChange('languages', e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="location">Nơi công tác</Label>
            <Input
              id="location"
              value={form.location}
              onChange={(e) => handleChange('location', e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="experience">Số năm kinh nghiệm</Label>
            <Input
              id="experience"
              type="number"
              min="0"
              max="80"
              value={form.experience}
              onChange={(e) => handleChange('experience', Number(e.target.value) || 0)}
            />
          </div>
          <div>
            <Label htmlFor="responseTime">Thời gian phản hồi</Label>
            <Input
              id="responseTime"
              value={form.responseTime}
              onChange={(e) => handleChange('responseTime', e.target.value)}
              placeholder="< 4 giờ"
            />
          </div>
          <div>
            <Label htmlFor="pricePerSession">Phí / buổi (VND)</Label>
            <Input
              id="pricePerSession"
              type="number"
              min="0"
              step="50000"
              value={form.pricePerSession}
              onChange={(e) => handleChange('pricePerSession', Number(e.target.value) || 0)}
            />
          </div>
        </div>
      </EditorialSection>

      <EditorialSection
        eyebrow="Hồ sơ."
        title="Chuyên khoa & thông tin công khai"
        animationDelay={210}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="specialty">Chuyên khoa (phân tách bằng dấu phẩy)</Label>
            <Input
              id="specialty"
              value={form.specialty.join(', ')}
              onChange={(e) =>
                handleChange(
                  'specialty',
                  e.target.value
                    .split(',')
                    .map((item) => item.trim())
                    .filter(Boolean),
                )
              }
            />
          </div>
          <div>
            <Label htmlFor="sessionFormats">Hình thức buổi (phân tách bằng dấu phẩy)</Label>
            <Input
              id="sessionFormats"
              value={form.sessionFormats.join(', ')}
              onChange={(e) =>
                handleChange(
                  'sessionFormats',
                  e.target.value
                    .split(',')
                    .map((item) => item.trim())
                    .filter(Boolean),
                )
              }
            />
          </div>
          <div>
            <Label htmlFor="maxSeverity">Mức độ ca tối đa</Label>
            <Input
              id="maxSeverity"
              value={form.maxSeverity}
              onChange={(e) => handleChange('maxSeverity', e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 pt-6 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.crisisCompetent}
              onChange={(e) => handleChange('crisisCompetent', e.target.checked)}
            />
            Được đào tạo xử lý khủng hoảng
          </label>
          <div className="md:col-span-2">
            <Label htmlFor="certifications">Chứng chỉ (mỗi dòng một chứng chỉ)</Label>
            <textarea
              id="certifications"
              rows={3}
              value={form.certifications.join('\\n')}
              onChange={(e) =>
                handleChange(
                  'certifications',
                  e.target.value
                    .split('\\n')
                    .map((item) => item.trim())
                    .filter(Boolean),
                )
              }
              className="block w-full border-b border-slate-300 bg-transparent py-2 text-[15px] focus:border-brand-600 focus:outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <Label>Học vấn</Label>
            <div className="space-y-3">
              {form.education.map((item, index) => (
                <div
                  key={`${item.degree}-${index}`}
                  className="grid gap-3 md:grid-cols-[1fr_1fr_120px_auto]"
                >
                  <Input
                    aria-label={`Bằng cấp ${index + 1}`}
                    value={item.degree}
                    placeholder="Bằng cấp"
                    onChange={(e) =>
                      handleChange(
                        'education',
                        form.education.map((entry, i) =>
                          i === index ? { ...entry, degree: e.target.value } : entry,
                        ),
                      )
                    }
                  />
                  <Input
                    aria-label={`Cơ sở đào tạo ${index + 1}`}
                    value={item.institution}
                    placeholder="Cơ sở đào tạo"
                    onChange={(e) =>
                      handleChange(
                        'education',
                        form.education.map((entry, i) =>
                          i === index ? { ...entry, institution: e.target.value } : entry,
                        ),
                      )
                    }
                  />
                  <Input
                    aria-label={`Năm tốt nghiệp ${index + 1}`}
                    type="number"
                    min="1900"
                    max="2200"
                    value={item.year}
                    onChange={(e) =>
                      handleChange(
                        'education',
                        form.education.map((entry, i) =>
                          i === index ? { ...entry, year: Number(e.target.value) || 1900 } : entry,
                        ),
                      )
                    }
                  />
                  <button
                    type="button"
                    className="text-sm text-rose-700"
                    onClick={() =>
                      handleChange(
                        'education',
                        form.education.filter((_, i) => i !== index),
                      )
                    }
                  >
                    Xoá
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="border-b border-slate-800 pb-0.5 text-sm font-medium"
                onClick={() =>
                  handleChange('education', [
                    ...form.education,
                    { degree: '', institution: '', year: new Date().getFullYear() },
                  ])
                }
              >
                Thêm bằng cấp
              </button>
            </div>
          </div>
        </div>
      </EditorialSection>

      <EditorialSection
        eyebrow="Chuyên môn."
        title="Phương pháp đã đào tạo"
        description="Chọn những phương pháp bạn đã được đào tạo chính thức."
        animationDelay={240}
      >
        <div className="flex flex-wrap gap-2">
          {MODALITIES_LIBRARY.map((m) => {
            const active = (form.modalities || []).includes(m)
            return (
              <button
                key={m}
                type="button"
                onClick={() => toggleArrayItem('modalities', m)}
                className={`border-b-2 px-2 py-1 text-[13px] transition ${
                  active
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-400 hover:text-slate-700'
                }`}
              >
                {m}
              </button>
            )
          })}
        </div>
      </EditorialSection>

      {error && (
        <div className="border-l border-rose-300 bg-rose-50 px-3 py-2 text-[13px] text-rose-700">
          {error}
        </div>
      )}

      <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-6">
        <Button type="button" variant="outline" onClick={() => navigate('/therapist/dashboard')}>
          Huỷ bỏ
        </Button>
        <Button type="submit" variant="brand" disabled={isSaving} className="gap-1.5">
          <Save className="h-4 w-4" />
          {isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
        </Button>
      </div>
    </form>
  )
}
// === END KEEP-AS-IS ===
