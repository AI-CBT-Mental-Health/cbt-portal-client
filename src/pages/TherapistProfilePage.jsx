import { Award, Briefcase, GraduationCap, Shield, Sparkles, Star, Users, Video } from 'lucide-react'
import { useMemo, useState } from 'react'

import { useToastStore } from '@/app/providers/toastStore'
import {
  Button,
  EditorialHero,
  EditorialSection,
  EditorialStat,
  EditorialTabBar,
  FileUpload,
  Input,
} from '@/components/ui'
import { getCurrentUser } from '@/data/mockAuth'
import {
  useCounselors,
  useMyCounselorProfile,
  useUpdateCounselor,
} from '@/features/counselors/data/useCounselors'
import { useScheduleSessions } from '@/features/schedule/data/useSchedule'
import { addDays, startOfDay } from '@/features/schedule/domain/calendarUtils'

/**
 * @file TherapistProfilePage — therapist profile với bốn tabs clinical (editorial).
 *
 * Tabs: Tổng quan | Bằng cấp & Chứng chỉ | Phương pháp | Lịch khả dụng
 *
 * EDITORIAL REDESIGN (Phase 3b):
 *  - Hero cũ (cbt-section-heading) → EditorialHero serif 44px.
 *  - Hero card gradient-border → editorial profile card (hairline + serif).
 *  - Tab cũ → EditorialTabBar underline.
 *  - <Card> cho Overview/Education/Modalities → EditorialSection ruler-line.
 *  - Pill bg-brand-50 cho price/next/response → EditorialStat 3-up serif.
 *  - Chỉnh sửa được thực hiện ngay trong từng mục hồ sơ.
 *  - Lịch khả dụng cho phép thêm/xoá slot trực tiếp.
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
    return list.find((c) => c.id === user?.id) || null
  }, [myProfile, counselorsData, user?.id])

  /** Chỉ chứa các field người dùng đã bấm "Lưu thay đổi" và chưa được server xác nhận. */
  const [patch, setPatch] = useState({})

  const counselor = useMemo(
    () => (baseCounselor ? { ...baseCounselor, ...patch } : null),
    [baseCounselor, patch],
  )

  const [activeTab, setActiveTab] = useState('overview')
  const [editingSections, setEditingSections] = useState({})
  const [drafts, setDrafts] = useState({})
  const [sectionError, setSectionError] = useState(null)

  const toggleSection = (section) => {
    setSectionError(null)
    const enteringEditMode = !editingSections[section]
    setEditingSections((current) => ({ ...current, [section]: enteringEditMode }))
    if (enteringEditMode) {
      setDrafts((current) => ({ ...current, [section]: counselor ?? {} }))
    }
  }

  const updateDraft = (section, field, value) => {
    setDrafts((current) => ({ ...current, [section]: { ...current[section], [field]: value } }))
  }

  const cancelSection = (section) => {
    setSectionError(null)
    setEditingSections((current) => ({ ...current, [section]: false }))
    setDrafts((current) => ({ ...current, [section]: undefined }))
  }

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

  const saveSection = async (section, fields) => {
    try {
      const sectionDraft = drafts[section] ?? {}
      const nextPatch = Object.fromEntries(
        fields
          .filter((field) => {
            if (!Object.hasOwn(sectionDraft, field)) return false
            return JSON.stringify(sectionDraft[field]) !== JSON.stringify(counselor?.[field])
          })
          .map((field) => [field, sectionDraft[field]]),
      )
      if (Object.keys(nextPatch).length === 0) {
        setEditingSections((current) => ({ ...current, [section]: false }))
        return
      }
      await handleSaveProfile(nextPatch)
      setEditingSections((current) => ({ ...current, [section]: false }))
    } catch (error) {
      setSectionError(error?.message || 'Không lưu được hồ sơ.')
    }
  }

  /**
   * Lưu hồ sơ qua `PATCH /counselors/:id`.
   *
   * Trả Promise để form chỉ báo thành công khi server đã nhận; nếu không, người
   * dùng tưởng đã lưu trong khi thay đổi thực ra chưa được ghi.
   */
  const TABS = [
    { id: 'overview', label: 'Tổng quan' },
    { id: 'education', label: 'Bằng cấp & Chứng chỉ' },
    { id: 'modalities', label: 'Phương pháp' },
    { id: 'availability', label: 'Lịch khả dụng' },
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
      {sectionError && (
        <div
          role="alert"
          className="border-l border-rose-300 bg-rose-50 px-3 py-2 text-[13px] text-rose-700"
        >
          {sectionError}
        </div>
      )}
      {activeTab === 'overview' && (
        <OverviewTab
          counselor={counselor}
          editing={editingSections.overview}
          draft={drafts.overview}
          isSaving={isSaving}
          onEdit={() =>
            editingSections.overview ? cancelSection('overview') : toggleSection('overview')
          }
          onChange={(field, value) => updateDraft('overview', field, value)}
          onSave={() =>
            saveSection('overview', [
              'fullName',
              'email',
              'phone',
              'title',
              'bio',
              'approach',
              'languages',
              'location',
              'pricePerSession',
              'responseTime',
              'sessionFormats',
            ])
          }
        />
      )}
      {activeTab === 'education' && (
        <EducationTab
          counselor={counselor}
          editing={editingSections.education}
          draft={drafts.education}
          isSaving={isSaving}
          onEdit={() =>
            editingSections.education ? cancelSection('education') : toggleSection('education')
          }
          onChange={(field, value) => updateDraft('education', field, value)}
          onSave={() => saveSection('education', ['education', 'certifications'])}
        />
      )}
      {activeTab === 'modalities' && (
        <ModalitiesTab
          counselor={counselor}
          editing={editingSections.modalities}
          draft={drafts.modalities}
          isSaving={isSaving}
          onEdit={() =>
            editingSections.modalities ? cancelSection('modalities') : toggleSection('modalities')
          }
          onChange={(field, value) => updateDraft('modalities', field, value)}
          onSave={() =>
            saveSection('modalities', [
              'specialty',
              'treatmentModalities',
              'crisisCompetent',
              'maxSeverity',
            ])
          }
        />
      )}
      {activeTab === 'availability' && <AvailabilityTab counselor={counselor} userId={user?.id} />}
    </div>
  )
}

function OverviewTab({ counselor, editing, draft, isSaving, onEdit, onChange, onSave }) {
  if (!counselor)
    return (
      <p role="status" className="py-8 text-sm text-slate-500">
        Đang tải hồ sơ tham vấn viên...
      </p>
    )
  const value = (field) => draft?.[field] ?? counselor[field] ?? ''
  return (
    <div className="space-y-12">
      <div className="flex justify-end gap-2">
        {editing ? (
          <>
            <Button type="button" variant="outline" onClick={onEdit}>
              Huỷ
            </Button>
            <Button type="button" variant="brand" disabled={isSaving} onClick={onSave}>
              {isSaving ? 'Đang lưu...' : 'Lưu tổng quan'}
            </Button>
          </>
        ) : (
          <Button type="button" variant="outline" onClick={onEdit}>
            Chỉnh sửa tổng quan
          </Button>
        )}
      </div>
      {editing && (
        <div className="grid gap-4 md:grid-cols-2">
          {[
            ['fullName', 'Họ tên'],
            ['email', 'Email'],
            ['phone', 'Điện thoại'],
            ['title', 'Chức danh'],
            ['approach', 'Cách tiếp cận'],
            ['languages', 'Ngôn ngữ'],
            ['location', 'Nơi công tác'],
            ['pricePerSession', 'Phí mỗi buổi'],
            ['responseTime', 'Thời gian phản hồi'],
            ['sessionFormats', 'Hình thức buổi'],
          ].map(([field, label]) => (
            <label key={field} className="text-sm text-slate-600">
              {label}
              <Input
                value={Array.isArray(value(field)) ? value(field).join(', ') : value(field)}
                onChange={(event) =>
                  onChange(
                    field,
                    ['pricePerSession'].includes(field)
                      ? Number(event.target.value) || 0
                      : ['sessionFormats', 'languages'].includes(field)
                        ? event.target.value
                            .split(',')
                            .map((item) => item.trim())
                            .filter(Boolean)
                        : event.target.value,
                  )
                }
              />
            </label>
          ))}
          <label className="text-sm text-slate-600 md:col-span-2">
            Giới thiệu
            <textarea
              rows={4}
              value={value('bio')}
              onChange={(event) => onChange('bio', event.target.value)}
              className="block w-full border-b border-slate-300 bg-transparent py-2 text-[15px] focus:border-brand-600 focus:outline-none"
            />
          </label>
        </div>
      )}
      <EditorialSection eyebrow="Phương pháp." title="Cách tiếp cận trị liệu" animationDelay={120}>
        <p className="text-[15px] leading-relaxed text-slate-700">
          {counselor.approach || 'Chưa cập nhật cách tiếp cận.'}
        </p>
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
          <p className="text-[15px] text-slate-700">
            {Array.isArray(counselor.languages)
              ? counselor.languages.join(', ') || 'Chưa cập nhật ngôn ngữ.'
              : counselor.languages || 'Chưa cập nhật ngôn ngữ.'}
          </p>
        </EditorialSection>

        <EditorialSection eyebrow="Vị trí." title="Nơi công tác" animationDelay={240}>
          <p className="text-[15px] text-slate-700">{counselor.location}</p>
          <div className="mt-3 inline-flex items-center gap-1.5 text-[13px] text-slate-500">
            <Video className="h-3.5 w-3.5" />
            Hình thức: {counselor.sessionFormats?.join(', ') || 'Chưa cập nhật'}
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

function EducationTab({ counselor, editing, draft, isSaving, onEdit, onChange, onSave }) {
  if (!counselor)
    return (
      <p role="status" className="py-8 text-sm text-slate-500">
        Đang tải hồ sơ tham vấn viên...
      </p>
    )
  const education = draft?.education ?? counselor.education ?? []
  const certifications = draft?.certifications ?? counselor.certifications ?? []
  return (
    <div className="space-y-12">
      <div className="flex justify-end gap-2">
        {editing ? (
          <>
            <Button type="button" variant="outline" onClick={onEdit}>
              Huỷ
            </Button>
            <Button type="button" variant="brand" disabled={isSaving} onClick={onSave}>
              {isSaving ? 'Đang lưu...' : 'Lưu bằng cấp & chứng chỉ'}
            </Button>
          </>
        ) : (
          <Button type="button" variant="outline" onClick={onEdit}>
            Chỉnh sửa bằng cấp & chứng chỉ
          </Button>
        )}
      </div>
      {editing && (
        <div className="space-y-5">
          <div className="space-y-3">
            {education.map((entry, index) => (
              <div key={index} className="grid gap-3 md:grid-cols-[1fr_1fr_120px_auto]">
                {['degree', 'institution', 'year'].map((field) => (
                  <Input
                    key={field}
                    aria-label={`${field}-${index}`}
                    placeholder={
                      field === 'degree'
                        ? 'Bằng cấp'
                        : field === 'institution'
                          ? 'Cơ sở đào tạo'
                          : 'Năm'
                    }
                    value={entry[field] ?? ''}
                    onChange={(event) =>
                      onChange(
                        'education',
                        education.map((item, i) =>
                          i === index
                            ? {
                                ...item,
                                [field]:
                                  field === 'year'
                                    ? Number(event.target.value) || 1900
                                    : event.target.value,
                              }
                            : item,
                        ),
                      )
                    }
                  />
                ))}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    onChange(
                      'education',
                      education.filter((_, i) => i !== index),
                    )
                  }
                >
                  Xoá
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                onChange('education', [
                  ...education,
                  { degree: '', institution: '', year: new Date().getFullYear() },
                ])
              }
            >
              Thêm bằng cấp
            </Button>
          </div>
          <label className="block text-sm text-slate-600">
            Chứng chỉ (mỗi dòng một chứng chỉ)
            <textarea
              rows={4}
              value={certifications.join('\n')}
              onChange={(event) =>
                onChange(
                  'certifications',
                  event.target.value
                    .split('\n')
                    .map((item) => item.trim())
                    .filter(Boolean),
                )
              }
              className="block w-full border-b border-slate-300 bg-transparent py-2 text-[15px] focus:border-brand-600 focus:outline-none"
            />
          </label>
        </div>
      )}
      <EditorialSection eyebrow="Học vấn." title="Hành trình đào tạo" animationDelay={120}>
        {(counselor.education || []).length > 0 ? (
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
        ) : (
          <p className="py-3 text-sm text-slate-500">Chưa có thông tin bằng cấp.</p>
        )}
      </EditorialSection>

      <EditorialSection eyebrow="Chứng chỉ." title="Chứng chỉ hành nghề" animationDelay={180}>
        {(counselor.certifications || []).length > 0 ? (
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
        ) : (
          <p className="py-3 text-sm text-slate-500">Chưa có chứng chỉ được cập nhật.</p>
        )}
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

function ModalitiesTab({ counselor, editing, draft, isSaving, onEdit, onChange, onSave }) {
  if (!counselor)
    return (
      <p role="status" className="py-8 text-sm text-slate-500">
        Đang tải hồ sơ tham vấn viên...
      </p>
    )
  const specialties = draft?.specialty ?? counselor.specialty ?? []
  const modalities =
    draft?.treatmentModalities ?? counselor.treatmentModalities ?? counselor.modalities ?? []
  const parseList = (value) =>
    value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  return (
    <div className="space-y-6">
      <div className="flex justify-end gap-2">
        {editing ? (
          <>
            <Button type="button" variant="outline" onClick={onEdit}>
              Huỷ
            </Button>
            <Button type="button" variant="brand" disabled={isSaving} onClick={onSave}>
              {isSaving ? 'Đang lưu...' : 'Lưu phương pháp'}
            </Button>
          </>
        ) : (
          <Button type="button" variant="outline" onClick={onEdit}>
            Chỉnh sửa phương pháp
          </Button>
        )}
      </div>
      {editing && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="text-sm text-slate-600">
            <label htmlFor="therapist-specialties">Chuyên khoa</label>
            <Input
              id="therapist-specialties"
              value={specialties.join(', ')}
              onChange={(event) => onChange('specialty', parseList(event.target.value))}
            />
          </div>
          <div className="text-sm text-slate-600">
            <label htmlFor="therapist-modalities">Phương pháp đã đào tạo</label>
            <Input
              id="therapist-modalities"
              value={modalities.join(', ')}
              onChange={(event) => onChange('treatmentModalities', parseList(event.target.value))}
            />
          </div>
          <div className="text-sm text-slate-600">
            <label htmlFor="therapist-max-severity">Mức độ ca tối đa</label>
            <Input
              id="therapist-max-severity"
              value={draft?.maxSeverity ?? counselor.maxSeverity ?? ''}
              onChange={(event) => onChange('maxSeverity', event.target.value || null)}
            />
          </div>
          <label className="flex items-center gap-2 pt-6 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={draft?.crisisCompetent ?? counselor.crisisCompetent ?? false}
              onChange={(event) => onChange('crisisCompetent', event.target.checked)}
            />
            Được đào tạo xử lý khủng hoảng
          </label>
        </div>
      )}
      <EditorialSection
        eyebrow="Phương pháp."
        title="Phương pháp trị liệu đã đào tạo"
        animationDelay={120}
        className="border-b-0"
      >
        {modalities.length > 0 ? (
          <ol className="divide-y divide-slate-200">
            {modalities.map((modality, index) => (
              <li key={`${modality}-${index}`} className="py-4">
                <div className="flex items-baseline gap-3">
                  <Sparkles className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                  <span
                    className="text-[16px] font-medium text-slate-900"
                    style={{ fontFamily: 'var(--font-serif)' }}
                  >
                    {modality}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-slate-500">Chưa có phương pháp trị liệu được cập nhật.</p>
        )}
        <div className="mt-8 pt-5">
          <h3 className="text-sm font-medium text-slate-900">Chuyên khoa</h3>
          {specialties.length > 0 ? (
            <p className="mt-2 text-sm text-slate-700">{specialties.join(', ')}</p>
          ) : (
            <p className="mt-2 text-sm text-slate-500">Chưa có chuyên khoa được cập nhật.</p>
          )}
        </div>
        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
          <span>
            {counselor.crisisCompetent ? 'Có' : 'Chưa khai báo'} đào tạo xử lý khủng hoảng
          </span>
          {counselor.maxSeverity && <span>Mức độ ca tối đa: {counselor.maxSeverity}</span>}
        </div>
      </EditorialSection>
    </div>
  )
}

/* AvailabilityTab giữ thao tác thêm và xoá slot trực tiếp trên lịch. */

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
