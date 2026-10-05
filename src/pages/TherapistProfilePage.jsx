import {
  Award,
  Briefcase,
  Calendar,
  GraduationCap,
  Mail,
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
import { Badge, Button, Card, CardContent, FileUpload, Input, Label, SectionHeading } from '@/components/ui'
import { getCurrentUser } from '@/data/mockAuth'
import { useCounselors, useMyCounselorProfile, useUpdateCounselor } from '@/features/counselors/data/useCounselors'
import { useScheduleSessions } from '@/features/schedule/data/useSchedule'
import { addDays, startOfDay } from '@/features/schedule/domain/calendarUtils'

/**
 * @file TherapistProfilePage — therapist profile với 5 tabs clinical.
 * Tabs: Tổng quan | Bằng cấp & Chứng chỉ | Khóa học điều trị | Lịch khả dụng | Đánh giá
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
   *
   * @param {object} nextPatch
   * @returns {Promise<object>}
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
            // Xoá draft sau khi server đã xác nhận: giữ lại sẽ che dữ liệu mới
            // bằng giá trị cũ mỗi lần refetch.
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

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Cá nhân</h6>
        <h4>Hồ sơ <em>của tôi</em></h4>
        <p>Quản lý thông tin cá nhân, chuyên môn và hồ sơ công khai.</p>
      </div>

      {/* Hero card */}
      <Card variant="gradient-border">
        <div className="h-1.5 rounded-t-[var(--radius-card)] bg-eduwell" />
        <CardContent className="p-6">
          <div className="flex flex-col gap-6 sm:flex-row">
            <div className="cbt-avatar-ring mx-auto h-32 w-32 shrink-0 sm:mx-0">
              <div className="flex h-full w-full items-center justify-center rounded-full bg-eduwell text-3xl font-bold text-white">
                {counselor?.fullName?.charAt(0) ?? user?.fullName?.charAt(0) ?? 'T'}
              </div>
            </div>
            <div className="flex-1 space-y-3 text-center sm:text-left">
              <div>
                <h2 className="cbt-gradient-text text-2xl font-bold">
                  {counselor?.fullName ?? user?.fullName ?? 'Tham vấn viên'}
                </h2>
                <p className="mt-1 text-sm text-[var(--color-muted)]">
                  {counselor?.title ?? user?.title ?? 'Chuyên gia CBT'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <Badge variant="info">
                  <Star className="mr-1 inline h-3 w-3" />
                  {counselor?.rating ?? 0}/5
                </Badge>
                <Badge variant="success">
                  <Users className="mr-1 inline h-3 w-3" />
                  {counselor?.totalSessions ?? 0} buổi
                </Badge>
                <Badge variant="info">
                  <Briefcase className="mr-1 inline h-3 w-3" />
                  {counselor?.experience ?? 0}+ năm KN
                </Badge>
                {counselor?.crisisCompetent && (
                  <Badge variant="warning">
                    <Shield className="mr-1 inline h-3 w-3" />
                    Crisis Competent
                  </Badge>
                )}
              </div>
              <p className="text-sm leading-relaxed text-[var(--color-muted)]">{counselor?.bio}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto border-b border-[var(--color-border)]">
        {[
          { id: 'overview', label: 'Tổng quan', icon: UserIcon },
          { id: 'education', label: 'Bằng cấp & Chứng chỉ', icon: GraduationCap },
          { id: 'modalities', label: 'Phương pháp', icon: Sparkles },
          { id: 'availability', label: 'Lịch khả dụng', icon: Calendar },
          { id: 'edit', label: 'Chỉnh sửa', icon: Save },
        ].map((t) => {
          const Icon = t.icon
          const active = activeTab === t.id
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition ${
                active
                  ? 'border-brand-500 text-brand-700'
                  : 'border-transparent text-[var(--color-muted)] hover:text-brand-900'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          )
        })}
      </div>

      {/* Tab content */}
      {activeTab === 'overview' && <OverviewTab counselor={counselor} />}
      {activeTab === 'education' && <EducationTab counselor={counselor} />}
      {activeTab === 'modalities' && <ModalitiesTab counselor={counselor} />}
      {activeTab === 'availability' && (
        <AvailabilityTab counselor={counselor} userId={user?.id} />
      )}
      {activeTab === 'edit' && (
        <EditTab
          user={user}
          counselor={counselor}
          onSave={handleSaveProfile}
          isSaving={isSaving}
        />
      )}
    </div>
  )
}

function OverviewTab({ counselor }) {
  if (!counselor) return null
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardContent className="space-y-3 p-6">
          <SectionHeading eyebrow="Phương pháp" title="Cách tiếp cận trị liệu" />
          <p className="text-sm leading-relaxed">{counselor.approach}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {counselor.specialty?.map((s) => (
              <Badge key={s} variant="info">
                {s}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3 p-6">
          <SectionHeading eyebrow="Ngôn ngữ" title="Hỗ trợ đa ngôn ngữ" />
          <p className="text-sm">{counselor.languages}</p>
          <SectionHeading eyebrow="Vị trí" title="Nơi công tác" />
          <p className="text-sm">{counselor.location}</p>
          <div className="flex items-center gap-2 text-sm">
            <Video className="h-4 w-4 text-brand-600" />
            <span>Hình thức: {counselor.sessionFormats?.join(', ')}</span>
          </div>
        </CardContent>
      </Card>

      <Card className="md:col-span-2">
        <CardContent className="space-y-3 p-6">
          <SectionHeading eyebrow="Phí & Lịch" title="Thông tin đặt lịch" />
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg bg-brand-50 p-4">
              <div className="text-xs text-[var(--color-muted)]">Phí / buổi</div>
              <div className="text-2xl font-bold text-brand-700">
                {(counselor.pricePerSession || 0).toLocaleString('vi-VN')} ₫
              </div>
            </div>
            <div className="rounded-lg bg-amber-50 p-4">
              <div className="text-xs text-[var(--color-muted)]">Lịch tiếp theo</div>
              <div className="text-sm font-bold text-amber-700">
                {counselor.nextAvailable
                  ? new Date(counselor.nextAvailable).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
                  : 'Chưa có'}
              </div>
            </div>
            <div className="rounded-lg bg-emerald-50 p-4">
              <div className="text-xs text-[var(--color-muted)]">Phản hồi</div>
              <div className="text-sm font-bold text-emerald-700">{counselor.responseTime}</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function EducationTab({ counselor }) {
  if (!counselor) return null
  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-6">
          <SectionHeading eyebrow="Học vấn" title="Hành trình đào tạo" />
          <div className="mt-4 space-y-3">
            {(counselor.education || []).map((e, i) => (
              <div key={i} className="flex gap-3 border-l-2 border-brand-200 pl-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <div className="flex-1">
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

      <Card>
        <CardContent className="p-6">
          <SectionHeading eyebrow="Chứng chỉ" title="Chứng chỉ hành nghề" />
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {(counselor.certifications || []).map((c, i) => (
              <div key={i} className="flex items-start gap-2 rounded-lg border border-[var(--color-border)] p-3">
                <Award className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <span className="text-sm">{c}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Tải lên bằng cấp / chứng chỉ dạng ảnh, PDF hoặc Word. File nhị phân
          nằm ở IndexedDB, metadata khoá theo id tham vấn viên. */}
      <Card>
        <CardContent className="p-6">
          <SectionHeading
            eyebrow="Tài liệu"
            title="Minh chứng bằng cấp & chứng chỉ"
            description="Tải lên bản scan hoặc file gốc để hồ sơ được kiểm chứng đầy đủ."
          />
          <div className="mt-4">
            <FileUpload
              scope="profile"
              scopeId={counselor.id}
              label="Bằng cấp / Chứng chỉ"
              hint="Ảnh chụp, PDF hoặc file Word. Tối đa 50MB mỗi tệp."
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function ModalitiesTab({ counselor }) {
  if (!counselor) return null
  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-6">
          <SectionHeading eyebrow="Phương pháp" title="Phương pháp trị liệu đã đào tạo" />
          <div className="mt-4 flex flex-wrap gap-2">
            {(counselor.treatmentModalities || []).map((m) => (
              <Badge key={m} variant="info" className="px-3 py-1.5">
                {m}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <SectionHeading eyebrow="Đối tượng" title="Nhóm đối tượng phù hợp" />
          <div className="mt-4 flex flex-wrap gap-2">
            {(counselor.populationSuitability || []).map((p) => (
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
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg bg-amber-50 p-3 text-sm">
              <strong>Mức độ tối đa:</strong> {counselor.maxSeverity}
            </div>
            <div className="rounded-lg bg-emerald-50 p-3 text-sm">
              <strong>Khủng hoảng:</strong> {counselor.crisisCompetent ? 'Có thể xử lý' : 'Không'}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

/**
 * Tab Lịch khả dụng — lấy dữ liệu thật từ `/schedule/sessions`.
 *
 * BUG P0: trước đây bảng này dùng công thức `(s.charCodeAt(0) + i) % 3 !== 0`
 * nên "lịch rảnh" hoàn toàn bịa, không liên quan gì tới lịch thật. Ngoài ra nút
 * "Trống" không có onClick dù text hứa click được, và dòng "cập nhật realtime"
 * sai sự thật.
 *
 * Nay đọc `useScheduleSessions()` (đã ép `duration` từ `durationMin`) và chỉ
 * hiện "Trống" khi ô đó THẬT SỰ không có buổi hẹn nào của tham vấn viên.
 * BE đã lọc theo `counselorId` nên không cần so id ở đây — id đã thống nhất.
 */
function AvailabilityTab({ counselor, userId }) {
  const navigate = useNavigate()
  const { sessions } = useScheduleSessions(
    userId ? { counselorId: userId } : undefined,
  )

  const mySessions = useMemo(
    () => sessions.filter((s) => s.counselorId === userId || s.counselorId === counselor?.id),
    [sessions, userId, counselor],
  )

  const days = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
  const slots = ['09:00', '11:00', '14:00', '16:00']
  const today = startOfDay(new Date())

  /** Buổi hẹn có trùng đúng ngày + giờ không. */
  const isBusy = (dayOffset, hour) => {
    const target = addDays(today, dayOffset)
    return mySessions.some((s) => {
      if (s.status === 'cancelled') return false
      const d = new Date(s.scheduledAt)
      if (d.getDate() !== target.getDate() || d.getMonth() !== target.getMonth()) return false
      // Buổi sắp tới 50-240 phút tính từ giờ bắt đầu có thể chồng lên ô kế.
      const startH = d.getHours()
      const endH = startH + (s.duration || 50) / 60
      return hour >= startH && hour < endH
    })
  }

  return (
    <Card>
      <CardContent className="p-6">
        <SectionHeading
          eyebrow="Lịch"
          title="Lịch khả dụng tuần này"
          description="Các ô trống là khung giờ chưa có buổi hẹn nào trong lịch của bạn."
        />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-sm">
            <thead>
              <tr className="border-b">
                <th className="p-2 text-left text-xs text-[var(--color-muted)]">Giờ</th>
                {days.map((d, i) => (
                  <th key={i} className="p-2 text-center text-xs">
                    <div className="font-bold">{d}</div>
                    <div className="text-[var(--color-muted)]">{addDays(today, i).getDate()}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {slots.map((s) => {
                const hour = Number(s.split(':')[0])
                return (
                  <tr key={s} className="border-b">
                    <td className="p-2 font-mono text-xs">{s}</td>
                    {days.map((_, i) => {
                      const free = !isBusy(i, hour)
                      return (
                        <td key={i} className="p-2 text-center">
                          {free ? (
                            <button
                              type="button"
                              onClick={() => {
                                // Mở lịch đúng ngày đã chọn để tạo buổi mới.
                                const target = addDays(today, i)
                                const mm = String(target.getMonth() + 1).padStart(2, '0')
                                const dd = String(target.getDate()).padStart(2, '0')
                                navigate(`/therapist/schedule?date=${mm}/${dd}/${target.getFullYear()}`)
                              }}
                              className="rounded bg-emerald-50 px-2 py-1 text-xs text-emerald-700 hover:bg-emerald-100"
                            >
                              Trống
                            </button>
                          ) : (
                            <span className="text-xs text-[var(--color-muted)]">Đã có lịch</span>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-[var(--color-muted)]">
          Bấm vào ô &quot;Trống&quot; để sang trang Lịch tạo buổi học mới. Dữ liệu lấy trực tiếp
          từ lịch của bạn.
        </p>
      </CardContent>
    </Card>
  )
}

/**
 * @file Tab chỉnh sửa hồ sơ.
 *
 * BUG P0 ĐÃ SỬA: trước đây input dùng `defaultValue` (uncontrolled) và nút
 * "Lưu thay đổi" không có `onClick` → bấm không ăn, mọi thay đổi mất.
 * Nay dùng controlled state + form submit.
 *
 * LINT FIX (react-hooks/set-state-in-effect): trước đây có `useEffect` setForm
 * để đồng bộ khi `counselor` tải xong. Nay bỏ hẳn effect: `form` chỉ chứa
 * phần người dùng ĐÃ SỬA (draft), còn lại suy ra trong lúc render từ
 * `counselor`. Nhờ vậy:
 *  - không render kép khi dữ liệu tải xong,
 *  - không cần effect để "đồng bộ",
 *  - hành vi "không ghi đè thứ người dùng đang nhập" được giữ nguyên.
 *
 * @param {object} props
 * @param {object} props.user
 * @param {object} props.counselor
 * @param {function} props.onSave - (patch) => Promise
 * @param {boolean} [props.isSaving]
 */
function EditTab({ user, counselor, onSave, isSaving = false }) {
  /**
   * `specialty` ở FE lưu dạng MẢNG (["Trầm cảm","Lo âu","CBT"]) còn `User`
   * lưu dạng CHUỖI. Input cần chuỗi → luôn chuẩn hoá về string.
   * @param {*} value
   * @returns {string}
   */
  const toText = (value) => (Array.isArray(value) ? value.join(', ') : value || '')

  /** Chỉ chứa field người dùng đang sửa; chưa sửa thì để rỗng. */
  const [draft, setDraft] = useState({})

  /** Giá trị hiển thị trong ô input = draft nếu có, ngược lại lấy từ server. */
  const form = useMemo(
    () => ({
      fullName: draft.fullName ?? counselor?.fullName ?? user?.fullName ?? '',
      email: draft.email ?? counselor?.email ?? user?.email ?? '',
      specialty:
        draft.specialty ??
        toText(counselor?.specialty) ??
        toText(user?.specialty) ??
        'CBT, Trầm cảm, Lo âu',
    }),
    [draft, counselor, user],
  )

  const update = (patch) => setDraft((d) => ({ ...d, ...patch }))

  /**
   * Submit form → `PATCH /counselors/:id`.
   *
   * Chỉ xoá draft khi server đã nhận — nếu xoá sớm và request lỗi, người dùng
   * mất trắng những gì vừa gõ mà không có gì hiện lại.
   */
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.fullName.trim()) return
    await onSave?.({
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      specialty: toText(form.specialty)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    })
    setDraft({})
  }

  return (
    <Card>
      <CardContent className="p-6">
        <form className="space-y-4" onSubmit={handleSubmit}>
          <SectionHeading eyebrow="Chỉnh sửa" title="Thông tin cơ bản" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="fullName">Họ và tên</Label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
                <Input
                  id="fullName"
                  value={form.fullName}
                  onChange={(e) => update({ fullName: e.target.value })}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
                <Input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => update({ email: e.target.value })}
                  className="pl-10"
                />
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="specialty">Chuyên môn (phân tách bằng dấu phẩy)</Label>
            <div className="relative">
              <Briefcase className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
              <Input
                id="specialty"
                value={form.specialty}
                onChange={(e) => update({ specialty: e.target.value })}
                className="pl-10"
              />
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <Button type="submit" variant="brand" disabled={!form.fullName.trim() || isSaving}>
              <Save className="h-4 w-4" /> {isSaving ? 'Đang lưu…' : 'Lưu thay đổi'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}