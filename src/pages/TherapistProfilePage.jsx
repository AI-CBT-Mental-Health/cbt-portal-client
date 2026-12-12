import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  Award,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Pencil,
  Shield,
  Sparkles,
  Star,
  Users,
  Video,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'

import {
  parseCurrencyInput,
  sanitizeLegacyList,
  sanitizeLegacyText,
} from './therapistProfile.utils'
import { ModalitiesProfileFields, OverviewProfileFields } from './TherapistProfileFields'

import {
  Alert,
  Badge,
  Button,
  EditorialHero,
  EditorialSection,
  EditorialStat,
  EditorialTabBar,
  ConfirmDialog,
  FileUpload,
  Input,
  Label,
  Textarea,
  UserAvatar,
} from '@/components/ui'
import { notify } from '@/components/ui/notify'
import { getCurrentUser } from '@/data/mockAuth'
import {
  useAccountProfile,
  useUpdateAccountProfile,
} from '@/features/account/data/useAccountProfile'
import { AvatarStudioDialog } from '@/features/account/ui/AvatarStudioDialog'
import { IdentityEditor } from '@/features/account/ui/IdentityEditor'
import {
  useCounselors,
  useMyCounselorProfile,
  useUpdateCounselor,
} from '@/features/counselors/data/useCounselors'
import {
  SLOT_DURATION_MIN,
  WEEKDAY_LABELS,
  addSlot,
  describeSlot,
  moveSlot,
  normalizeAvailability,
  removeSlotById,
  slotId,
  slotsForWeek,
} from '@/features/counselors/domain/weeklyAvailability'
import {
  addWeeks,
  formatWeekRange,
  startOfWeek,
} from '@/features/schedule/domain/calendarUtils'
import { detectConflicts } from '@/features/schedule/domain/conflictDetector'
import { ScrollRegion } from '@/features/schedule/ui/ScrollRegion'
import { WeekView } from '@/features/schedule/ui/WeekView'
import { cn } from '@/lib/utils'

const STAT_BADGE = 'border-0 bg-slate-900/[0.05] text-slate-700'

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
  const { data: accountProfile } = useAccountProfile()
  const updateAccountProfile = useUpdateAccountProfile()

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
    () =>
      baseCounselor
        ? {
            ...baseCounselor,
            nickname: accountProfile?.nickname ?? null,
            avatar: accountProfile?.avatar ?? baseCounselor.avatar ?? null,
            ...patch,
          }
        : null,
    [baseCounselor, accountProfile?.nickname, accountProfile?.avatar, patch],
  )

  const [activeTab, setActiveTab] = useState('overview')
  const [editingSections, setEditingSections] = useState({})
  const [drafts, setDrafts] = useState({})
  const [avatarOpen, setAvatarOpen] = useState(false)
  /** Chỉ dùng cho lỗi kiểm tra tại chỗ (biệt danh quá ngắn) — lỗi mạng đi qua toast. */
  const [fieldError, setFieldError] = useState(null)

  const toggleSection = (section) => {
    setFieldError(null)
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
    setFieldError(null)
    setEditingSections((current) => ({ ...current, [section]: false }))
    setDrafts((current) => ({ ...current, [section]: undefined }))
  }

  /**
   * Lưu hồ sơ qua `PATCH /counselors/:id`.
   *
   * Trả Promise để form chỉ báo thành công khi server đã nhận; nếu không, người
   * dùng tưởng đã lưu trong khi thay đổi thực ra chưa được ghi.
   *
   * Lỗi KHÔNG được báo ở đây: `saveSection` bắt lỗi và báo một lần duy nhất,
   * tránh hai toast trùng nhau cho cùng một lần thất bại.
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
            notify.success('Đã lưu thay đổi hồ sơ.')
            resolve(updated)
          },
          onError: (err) => reject(err),
        },
      )
    })

  /**
   * Lưu danh sách tệp minh chứng ngay khi người dùng thêm/xoá.
   *
   * Tách khỏi `saveSection` vì đây không phải văn bản cần bấm "Lưu": tệp đã
   * nằm trên Cloudinary, chỉ cần ghi metadata. Bấm "Lưu" thêm một lần nữa
   * chỉ làm người dùng tưởng tệp chưa được lưu.
   */
  const saveCredentialDocuments = (next) => {
    if (!user?.id) return
    saveProfile(
      { id: user.id, patch: { credentialDocuments: next } },
      {
        onSuccess: () => notify.success('Đã lưu tài liệu minh chứng.'),
        onError: (err) => notify.error(err?.message || 'Không lưu được tài liệu minh chứng.'),
      },
    )
  }

  const saveWeeklyAvailability = (next) => {
    if (!user?.id) return
    saveProfile(
      { id: user.id, patch: { weeklyAvailability: next } },
      {
        onSuccess: () => notify.success('Đã lưu lịch khả dụng.'),
        onError: (err) => notify.error(err?.message || 'Không lưu được lịch khả dụng.'),
      },
    )
  }

  const saveSection = async (section, fields) => {
    try {
      const sectionDraft = drafts[section] ?? {}
      // `nickname` nằm trên `users` và chỉ `PATCH /account/profile` sửa được
      // (route hồ sơ tham vấn viên dùng schema `.strict()` khác nhau).
      const wantsNickname = fields.includes('nickname')
      const nicknameValue =
        typeof sectionDraft.nickname === 'string' ? sectionDraft.nickname.trim() : ''
      const nextPatch = Object.fromEntries(
        fields
          .filter((field) => field !== 'nickname' && Object.hasOwn(sectionDraft, field))
          .map((field) => {
            const rawValue = sectionDraft[field]
            const normalizedValue =
              field === 'pricePerSession'
                ? parseCurrencyInput(rawValue)
                : field === 'education'
                  ? rawValue
                  : Array.isArray(rawValue)
                    ? sanitizeLegacyList(rawValue)
                    : [
                          'responseTime',
                          'title',
                          'fullName',
                          'email',
                          'phone',
                          'location',
                          'approach',
                          'bio',
                        ].includes(field)
                      ? sanitizeLegacyText(rawValue).trim()
                      : rawValue
            return [field, { rawValue, normalizedValue }]
          })
          .filter(
            ([field, { rawValue, normalizedValue }]) =>
              JSON.stringify(rawValue) !== JSON.stringify(counselor?.[field]) ||
              JSON.stringify(rawValue) !== JSON.stringify(normalizedValue),
          )
          .map(([field, { normalizedValue }]) => [field, normalizedValue]),
      )
      if (wantsNickname) {
        const currentNickname = accountProfile?.nickname ?? null
        if (nicknameValue !== (currentNickname ?? '')) {
          // `nickname` là bắt buộc (NOT NULL ở DB) — không cho gửi rỗng.
          if (nicknameValue.length < 2) {
            setFieldError('Biệt danh tối thiểu 2 ký tự.')
            return
          }
          await updateAccountProfile.mutateAsync({ nickname: nicknameValue })
        }
      }
      if (Object.keys(nextPatch).length === 0) {
        setEditingSections((current) => ({ ...current, [section]: false }))
        return
      }
      await handleSaveProfile(nextPatch)
      setEditingSections((current) => ({ ...current, [section]: false }))
    } catch (error) {
      // Mỗi lần thất bại chỉ báo đúng một toast: `handleSaveProfile` reject
      // mà không tự báo, nên không có nguy cơ báo trùng.
      notify.error(error?.message || 'Không lưu được hồ sơ.')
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
    <div className="mx-auto w-full max-w-5xl space-y-8 py-6 sm:py-8">
      <IdentityEditor />
      <EditorialHero
        className="max-w-none"
        title="Hồ sơ"
        em="của tôi"
        description="Đây là cách khách hàng nhìn thấy bạn khi chọn tham vấn viên."
      />

      {/* Protagonist: the public identity card clients see. */}
      <section className="cbt-surface ed-rise p-6 sm:p-8" style={{ animationDelay: '80ms' }}>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="group relative mx-auto shrink-0 sm:mx-0">
            <UserAvatar
              src={counselor?.avatar ?? accountProfile?.avatar ?? null}
              name={counselor?.fullName ?? user?.fullName ?? ''}
              size={96}
              fallbackClassName="text-4xl"
            />
            {/* Nút đổi ảnh phủ lên avatar: hero chỉ có MỘT điểm vào duy nhất
                (bấm vào chính ảnh), tránh thêm hàng nút dưới tên. Nhãn nằm ở
                `aria-label` + `title` thay vì `Tooltip`: app không bọc
                `TooltipProvider` ở gốc nên tooltip sẽ ném lỗi khi render. */}
            <Button
              type="button"
              variant="brand"
              size="icon"
              aria-label="Đổi ảnh đại diện"
              title="Đổi ảnh đại diện"
              onClick={() => setAvatarOpen(true)}
              className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full shadow-md ring-2 ring-white"
            >
              <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="min-w-0 flex-1 space-y-3 text-center sm:text-left">
            <div>
              <h2 className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-slate-900">
                {counselor?.fullName ?? user?.fullName ?? 'Tham vấn viên'}
              </h2>
              <p className="mt-1 text-[15px] text-slate-500">
                {counselor?.title ?? user?.title ?? 'Chuyên gia CBT'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <Badge variant="outline" className={STAT_BADGE}>
                <Star className="h-3 w-3 text-amber-500" aria-hidden="true" />
                <span className="tabular-nums">{counselor?.rating ?? 0}</span>/5
              </Badge>
              <Badge variant="outline" className={STAT_BADGE}>
                <Users className="h-3 w-3" aria-hidden="true" />
                <span className="tabular-nums">{counselor?.totalSessions ?? 0}</span> buổi
              </Badge>
              <Badge variant="outline" className={STAT_BADGE}>
                <Briefcase className="h-3 w-3" aria-hidden="true" />
                <span className="tabular-nums">{counselor?.experience ?? 0}</span>+ năm KN
              </Badge>
              {counselor?.crisisCompetent && (
                <Badge variant="danger">
                  <Shield className="h-3 w-3" aria-hidden="true" />
                  Xử lý khủng hoảng
                </Badge>
              )}
            </div>
            {counselor?.bio && (
              <p className="text-[15px] leading-relaxed text-slate-700">{counselor.bio}</p>
            )}
          </div>
        </div>
      </section>

      <AvatarStudioDialog
        open={avatarOpen}
        onOpenChange={setAvatarOpen}
        value={counselor?.avatar ?? accountProfile?.avatar ?? null}
        name={counselor?.fullName ?? user?.fullName ?? ''}
        onSave={async (spec) => {
          try {
            await updateAccountProfile.mutateAsync({ avatar: spec })
            notify.success('Đã cập nhật ảnh đại diện.')
          } catch (error) {
            notify.error(error?.message || 'Không lưu được ảnh đại diện.')
            throw error
          }
        }}
      />

      <EditorialTabBar tabs={TABS} active={activeTab} onChange={setActiveTab} />

      {fieldError && (
        <Alert variant="error" role="alert" className="rounded-xl">
          {fieldError}
        </Alert>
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
              'nickname',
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
          onSaveDocuments={saveCredentialDocuments}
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
      {activeTab === 'availability' && (
        <AvailabilityTab
          counselor={counselor}
          isSaving={isSaving}
          onSaveAvailability={saveWeeklyAvailability}
        />
      )}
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
  return (
    <div className="space-y-12">
      <div className="flex justify-end gap-2">
        {editing ? (
          <>
            <Button type="button" variant="tinted" onClick={onEdit}>
              Huỷ
            </Button>
            <Button type="button" variant="brand" disabled={isSaving} onClick={onSave}>
              {isSaving ? 'Đang lưu...' : 'Lưu tổng quan'}
            </Button>
          </>
        ) : (
          <Button type="button" variant="tinted" onClick={onEdit}>
            Chỉnh sửa tổng quan
          </Button>
        )}
      </div>
      {editing && <OverviewProfileFields counselor={counselor} draft={draft} onChange={onChange} />}
      <EditorialSection eyebrow="Phương pháp." title="Cách tiếp cận trị liệu" animationDelay={120}>
        <p className="text-[15px] leading-relaxed text-slate-700">
          {counselor.approach || 'Chưa cập nhật cách tiếp cận.'}
        </p>
        <div className="mt-4 flex flex-wrap gap-x-3 gap-y-2 text-[12px] text-slate-500">
          {(counselor.specialty || []).map((s) => (
            <span
              key={s}
              className="rounded-full bg-brand-600/10 px-2.5 py-0.5 font-medium text-brand-700"
            >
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
            Hình thức: {sanitizeLegacyList(counselor.sessionFormats).join(', ') || 'Chưa cập nhật'}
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
          <EditorialStat
            value={sanitizeLegacyText(counselor.responseTime).trim() || '—'}
            caption="Phản hồi"
          />
        </div>
      </EditorialSection>
    </div>
  )
}

function EducationTab({ counselor, editing, draft, isSaving, onEdit, onChange, onSave, onSaveDocuments }) {
  if (!counselor)
    return (
      <p role="status" className="py-8 text-sm text-slate-500">
        Đang tải hồ sơ tham vấn viên...
      </p>
    )
  const education = draft?.education ?? counselor.education ?? []
  const certifications = draft?.certifications ?? counselor.certifications ?? []
  /**
   * Tài liệu minh chứng: state cục bộ để dropzone hiện ngay tệp vừa tải lên,
   * rồi PATCH hồ sơ để lần sau mở trang vẫn còn. Trước đây `FileUpload` được
   * render không có `value` lẫn `onChange` nên tệp upload xong bị bỏ ngay —
   * người dùng thấy "không có gì xảy ra".
   */
  const [documents, setDocuments] = useState(() => counselor.credentialDocuments ?? [])
  const [documentsSyncedFrom, setDocumentsSyncedFrom] = useState(counselor.credentialDocuments)
  if (documentsSyncedFrom !== counselor.credentialDocuments) {
    // Server vừa trả bản mới (sau khi lưu) — đồng bộ lại để không hiển thị cũ.
    setDocumentsSyncedFrom(counselor.credentialDocuments)
    setDocuments(counselor.credentialDocuments ?? [])
  }
  const changeDocuments = (next) => {
    setDocuments(next)
    onSaveDocuments?.(next)
  }
  return (
    <div className="space-y-12">
      <div className="flex justify-end gap-2">
        {editing ? (
          <>
            <Button type="button" variant="tinted" onClick={onEdit}>
              Huỷ
            </Button>
            <Button type="button" variant="brand" disabled={isSaving} onClick={onSave}>
              {isSaving ? 'Đang lưu...' : 'Lưu bằng cấp & chứng chỉ'}
            </Button>
          </>
        ) : (
          <Button type="button" variant="tinted" onClick={onEdit}>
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
                  variant="destructive-tinted"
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
              variant="tinted"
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
          <div className="space-y-1.5">
            <Label htmlFor="therapist-certifications" className="text-[13px] text-slate-600">
              Chứng chỉ (mỗi dòng một chứng chỉ)
            </Label>
            <Textarea
              id="therapist-certifications"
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
            />
          </div>
        </div>
      )}
      <EditorialSection eyebrow="Học vấn." title="Hành trình đào tạo" animationDelay={120}>
        {(counselor.education || []).length > 0 ? (
          <ol className="divide-y divide-slate-900/[0.06]">
            {(counselor.education || []).map((e, i) => (
              <li key={i} className="py-4">
                <div className="flex items-baseline gap-3">
                  <GraduationCap className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                  <div className="flex-1">
                    <div className="text-[16px] font-medium text-slate-900">{e.degree}</div>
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
          <ol className="divide-y divide-slate-900/[0.06]">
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
          value={documents}
          onChange={changeDocuments}
          editableName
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
  const specialties = Array.isArray(counselor.specialty) ? counselor.specialty : []
  const modalities = Array.isArray(counselor.treatmentModalities)
    ? counselor.treatmentModalities
    : Array.isArray(counselor.modalities)
      ? counselor.modalities
      : []
  return (
    <div className="space-y-6">
      <div className="flex justify-end gap-2">
        {editing ? (
          <>
            <Button type="button" variant="tinted" onClick={onEdit}>
              Huỷ
            </Button>
            <Button type="button" variant="brand" disabled={isSaving} onClick={onSave}>
              {isSaving ? 'Đang lưu...' : 'Lưu phương pháp'}
            </Button>
          </>
        ) : (
          <Button type="button" variant="tinted" onClick={onEdit}>
            Chỉnh sửa phương pháp
          </Button>
        )}
      </div>
      {editing && (
        <ModalitiesProfileFields counselor={counselor} draft={draft} onChange={onChange} />
      )}
      <EditorialSection
        eyebrow="Phương pháp."
        title="Phương pháp trị liệu đã đào tạo"
        animationDelay={120}
        className="border-b-0"
      >
        {modalities.length > 0 ? (
          <ol className="divide-y divide-slate-900/[0.06]">
            {modalities.map((modality, index) => (
              <li key={`${modality}-${index}`} className="py-4">
                <div className="flex items-baseline gap-3">
                  <Sparkles className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                  <span className="text-[16px] font-medium text-slate-900">{modality}</span>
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

/**
 * Tab "Lịch khả dụng" — mẫu giờ mở hằng tuần.
 *
 * TÁI DÙNG LỊCH CỦA TRANG LỊCH HẸN: grid tuần là `WeekView` + `ScrollRegion`
 * (cùng component `/therapist/schedule` render), nên cách đọc ô trống, kéo
 * thả và hiển thị block y hệt nơi đặt lịch hẹn. Trước đây tab này tự dựng
 * lưới 7×5 nút — nhìn khác hẳn lịch thật, không kéo thả được, và mỗi ô chỉ
 * lưu được đúng 1 giờ cố định trong ngày.
 *
 * DỮ LIỆU LÀ MẪU TUẦN, KHÔNG PHẢI BUỔI HẸN: mỗi lần thay đổi lưu vào
 * `counselor_profiles.weekly_availability` (mảng `{weekday, startMinute,
 * durationMin}`), rồi `slotsForWeek()` trải mẫu đó ra đúng tuần đang xem để
 * `WeekView` vẽ được. Nhờ vậy "Thứ 3 09:00" là một khai báo, áp cho mọi tuần,
 * thay vì phải tạo buổi lẻ cho từng ngày.
 */
function AvailabilityTab({ counselor, onSaveAvailability, isSaving }) {
  const [weekAnchor, setWeekAnchor] = useState(() => startOfWeek(new Date()))
  const [slots, setSlots] = useState(() =>
    normalizeAvailability(counselor?.weeklyAvailability),
  )
  const [syncedFrom, setSyncedFrom] = useState(counselor?.weeklyAvailability)
  const [pendingRemove, setPendingRemove] = useState(null)

  if (syncedFrom !== counselor?.weeklyAvailability) {
    // Server trả bản mới sau khi lưu — đồng bộ lại để không hiển thị dữ liệu cũ.
    setSyncedFrom(counselor?.weeklyAvailability)
    setSlots(normalizeAvailability(counselor?.weeklyAvailability))
  }

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))
  const weekSessions = useMemo(() => slotsForWeek(slots, weekAnchor), [slots, weekAnchor])
  const conflicts = useMemo(() => detectConflicts(weekSessions), [weekSessions])

  const commit = (next) => {
    if (JSON.stringify(next) === JSON.stringify(slots)) return
    setSlots(next)
    onSaveAvailability?.(next)
  }

  /** Bấm ô trống → mở slot 09:00/10:00… tại đúng thứ và giờ đã bấm. */
  const handleEmptySlotClick = (day, hour) => {
    commit(addSlot(slots, new Date(day).getDay(), hour, SLOT_DURATION_MIN))
  }

  /** Bấm vào slot đã mở → hỏi xác nhận rồi xoá (không xoá ngay khi bấm nhầm). */
  const handleSessionClick = (session) => setPendingRemove(session.id)

  /** Kéo slot sang ô khác → đổi thứ/giờ. */
  const handleDragEnd = (event) => {
    const { active, over } = event
    const overData = over?.data?.current
    if (!overData?.day || overData?.hour == null) return
    commit(moveSlot(slots, active.id, new Date(overData.day).getDay(), overData.hour))
  }

  const label = formatWeekRange(weekAnchor)

  return (
    <EditorialSection
      eyebrow="Lịch."
      title="Lịch khả dụng"
      description="Đây là mẫu giờ mở hằng tuần: bấm ô trống để mở giờ, kéo để đổi giờ, bấm vào giờ đã mở để xoá. Mẫu này áp dụng cho mọi tuần."
      animationDelay={120}
      className="border-b-0"
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Tuần trước"
              className="rounded-full text-slate-700 hover:bg-slate-900/[0.05]"
              onClick={() => setWeekAnchor((current) => addWeeks(current, -1))}
            >
              <ChevronLeft aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="tinted"
              size="sm"
              onClick={() => setWeekAnchor(startOfWeek(new Date()))}
            >
              Tuần này
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Tuần sau"
              className="rounded-full text-slate-700 hover:bg-slate-900/[0.05]"
              onClick={() => setWeekAnchor((current) => addWeeks(current, 1))}
            >
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
          <p className="text-[13px] font-medium text-slate-600 tabular-nums">
            {label} · {slots.length} giờ mở mỗi tuần
          </p>
        </div>

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <ScrollRegion
            maxHeight="max-h-[32rem]"
            ariaLabel="Lịch khả dụng hằng tuần"
            hideScrollbar={false}
            className="cbt-surface"
          >
            <WeekView
              date={weekAnchor}
              sessions={weekSessions}
              conflicts={conflicts}
              onSessionClick={handleSessionClick}
              onEmptySlotClick={handleEmptySlotClick}
              emptySlotAriaLabel={(day, hour) =>
                `Mở giờ ${String(hour).padStart(2, '0')}:00 ${WEEKDAY_LABELS[new Date(day).getDay()]}`
              }
            />
          </ScrollRegion>
        </DndContext>

        {slots.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5" aria-label="Các giờ mở hằng tuần">
            {slots.map((slot) => (
              <li key={slotId(slot)}>
                <Badge variant="brand" className="gap-1 text-[11px]">
                  {describeSlot(slot)}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Xoá ${describeSlot(slot)}`}
                    disabled={isSaving}
                    onClick={() => commit(removeSlotById(slots, slotId(slot)))}
                    className="ml-0.5 h-4 w-4 rounded-sm p-0 text-white hover:bg-white/25"
                  >
                    <X aria-hidden="true" className="h-3 w-3" />
                  </Button>
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">
            Chưa có giờ mở nào. Bấm vào ô trống trên lịch để thêm.
          </p>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingRemove)}
        title="Xoá giờ mở này?"
        description={
          pendingRemove
            ? `${describeSlot(
                slots.find((slot) => slotId(slot) === pendingRemove) ?? {
                  weekday: 0,
                  startMinute: 0,
                },
              )} sẽ không còn mở cho khách đặt lịch.`
            : ''
        }
        confirmLabel="Xoá giờ mở"
        destructive
        pending={isSaving}
        onCancel={() => setPendingRemove(null)}
        onConfirm={() => {
          commit(removeSlotById(slots, pendingRemove))
          setPendingRemove(null)
        }}
      />
    </EditorialSection>
  )
}

