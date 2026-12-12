/**
 * @file TherapistCoursesPage — kho chương trình điều trị cho tham vấn viên (2 tab).
 *
 * ## Vì sao khôi phục trang này
 *
 * Trước đây `/therapist/courses` bị redirect về chat (Phase 10) vì giao bài
 * chỉ làm được trong session chat. Nhưng bác sĩ vẫn cần:
 *   1. **Kho chung** — xem các curriculum mẫu do admin soạn và *sao chép* về
 *      kho riêng (read-only).
 *   2. **Kho của tôi** — tạo / sửa / xoá curriculum riêng để giao cho bệnh nhân.
 *
 * Phase E gộp 2 hệ kho (template + courses marketing) về 1 bảng
 * `treatment_curricula` với cột `scope` (`global` / `personal`), nên 2 tab ở
 * đây chỉ khác nhau ở filter `scope`.
 *
 * Pattern: Editorial (hero + tab bar + row list) — đồng bộ
 * `TherapistAssignmentsPage`.
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Clock, Copy, Layers, Pencil, Plus, Send, Target, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'

import { notify } from '@/components/ui/notify'
import { CourseEditorModal } from '@/components/curriculum/course-editor-modal'
import {
  Badge,
  Button,
  Input,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialScrollList,
  EditorialSection,
  EditorialTabBar,
} from '@/components/ui'
import { apiFetch } from '@/core/http/httpClient'
import { SendCurriculumDialog } from '@/features/chat/ui/SendCurriculumDialog'
import { useMyClients } from '@/features/clients/data/useMyClients'
import { CBT_CURRICULUM_TEMPLATES } from '@/features/curricula/data/cbtReferenceCatalog'
import { sampleCurriculum } from '@/features/curricula/data/sampleCurriculum'
import {
  fromCurriculumApi,
  useCloneCurriculum,
  useCreateCurriculum,
  useDeleteCurriculum,
  useGlobalCurricula,
  useMyCurricula,
  useUpdateCurriculum,
} from '@/features/curricula/data/useMyCurricula'
import { CourseIntroduction } from '@/features/curricula/ui/CourseIntroduction'
import { ConfirmAction } from '@/shared/components/ConfirmAction'
import { useAuthStore } from '@/stores/authStore'

const PAGE_TABS = [
  { id: 'global', label: 'Kho chung' },
  { id: 'personal', label: 'Kho của tôi' },
]

/** Mức độ hiển thị — cùng thang với `CK_client_profiles_sev`. */
const SEVERITY_LABEL = {
  minimal: 'Nhẹ tối thiểu',
  mild: 'Nhẹ',
  moderate: 'Trung bình',
  'moderately-severe': 'TB — Nặng',
  severe: 'Nặng',
}

/**
 * @returns {import('react').JSX.Element}
 */
export function TherapistCoursesPage(props) {
  const { id } = useParams()
  return id ? (
    <TherapistCourseDetailPage curriculumId={id} />
  ) : (
    <TherapistCourseLibrary {...props} />
  )
}

function TherapistCourseLibrary({ embedded = false, clientId }) {
  const queryClient = useQueryClient()
  const [sendingCourse, setSendingCourse] = useState(null)
  // Đọc `?tab=personal` để link từ hồ sơ bệnh nhân mở đúng tab.
  const [searchParams, setSearchParams] = useSearchParams()
  // "Kho của tôi" là nơi bác sĩ thao tác hằng ngày (tạo/sửa/gửi chương trình)
  // nên mở mặc định; chỉ chuyển sang "Kho chung" khi URL yêu cầu rõ ràng.
  const [tab, setTabState] = useState(
    searchParams.get(embedded ? 'library' : 'tab') === 'global' ? 'global' : 'personal',
  )

  const [page, setPage] = useState(1)

  /** Đổi tab + đồng bộ query string để link chia sẻ giữ nguyên trạng thái. */
  const setTab = (next) => {
    setTabState(next)
    setPage(1)
    const params = new URLSearchParams(searchParams)
    params.set(embedded ? 'library' : 'tab', next)
    setSearchParams(params, { replace: true })
  }

  const filters = {
    search: searchParams.get('q') || '',
    severity: searchParams.get('severity') || 'all',
    length: searchParams.get('length') || 'all',
  }
  const { data: globalData, isLoading: loadingGlobal } = useGlobalCurricula(page, filters)
  const { data: mineData, isLoading: loadingMine } = useMyCurricula(page, filters)

  const createMutation = useCreateCurriculum()
  const updateMutation = useUpdateCurriculum()
  const deleteMutation = useDeleteCurriculum()
  const cloneMutation = useCloneCurriculum()

  /** Curriculum đang mở modal sửa (object gốc từ list). */
  const [editing, setEditing] = useState(null)
  /** Curriculum sẽ bị xoá (chờ user xác nhận qua `ConfirmAction`). */
  const [deletingId, setDeletingId] = useState(null)

  const globalCourses = globalData?.curricula || []
  const myCourses = mineData?.curricula || []
  const isGlobalTab = tab === 'global'
  const search = (searchParams.get('q') || '').trim().toLocaleLowerCase('vi')
  const severity = searchParams.get('severity') || 'all'
  const length = searchParams.get('length') || 'all'
  const updateFilter = (key, value) => {
    setPage(1)
    const params = new URLSearchParams(searchParams)
    if (value && value !== 'all') params.set(key, value)
    else params.delete(key)
    setSearchParams(params, { replace: true })
  }
  const severityOrder = Object.keys(SEVERITY_LABEL)
  const visible = (isGlobalTab ? globalCourses : myCourses).filter((course) => {
    const count = course.sessionCount || course.sessions?.length || 0
    const level = severityOrder.indexOf(severity)
    return (
      `${course.title} ${course.summary || ''}`.toLocaleLowerCase('vi').includes(search) &&
      (severity === 'all' ||
        (level >= severityOrder.indexOf(course.minSeverity) &&
          level <= severityOrder.indexOf(course.maxSeverity))) &&
      (length === 'all' || (length === 'short' ? count <= 6 : count > 6))
    )
  })
  const isLoading = isGlobalTab ? loadingGlobal : loadingMine

  /** Mở modal tạo mới — chỉ dùng ở tab "Kho của tôi". */
  const handleOpenCreate = () => {
    setEditing({
      id: '__new__',
      title: '',
      shortTitle: '',
      summary: '',
      sessionCount: 1,
      sessionDurationMin: 50,
      minSeverity: 'mild',
      maxSeverity: 'severe',
      targetSpecialty: [],
      sessions: [],
      source: null,
    })
  }

  const handleSave = async (patch) => {
    try {
      if (editing && editing.id === '__new__') {
        // Tạo mới — BE yêu cầu >=1 session, đảm bảo luôn có.
        const sessions =
          patch.sessions && patch.sessions.length > 0
            ? patch.sessions
            : [
                {
                  number: 1,
                  title: patch.title || 'Buổi 1',
                  durationMin: patch.sessionDurationMin ?? 50,
                  objectives: [],
                  agenda: [],
                },
              ]
        await createMutation.mutateAsync({ ...patch, sessions })
        notify.success('Đã tạo chương trình điều trị mới.')
      } else {
        await updateMutation.mutateAsync({ id: editing.id, patch })
        notify.success('Đã lưu thay đổi chương trình điều trị.')
      }
      await queryClient.invalidateQueries({ queryKey: ['curricula', 'mine'] })
      setEditing(null)
    } catch (err) {
      // Giữ modal mở — `CourseEditorModal` tự hiển thị lỗi qua prop `error`.
      notify.error(err?.message || 'Không lưu được chương trình điều trị.')
      throw err
    }
  }

  const handleConfirmDelete = async () => {
    const id = deletingId
    if (!id) return
    setDeletingId(null)
    try {
      await deleteMutation.mutateAsync(id)
      notify.success('Đã xoá chương trình điều trị.')
    } catch (err) {
      notify.error(err?.message || 'Không xoá được chương trình điều trị.')
    }
  }

  const handleClone = async (source) => {
    try {
      await cloneMutation.mutateAsync(source)
      notify.success(`Đã sao chép "${source.title}" về kho của tôi.`)
      // Chuyển sang tab kho riêng để user thấy kết quả ngay.
      setTab('personal')
    } catch (err) {
      notify.error(err?.message || 'Không sao chép được chương trình điều trị.')
    }
  }

  return (
    <section
      id={embedded ? 'program-library' : undefined}
      aria-label="Kho chương trình điều trị"
      className={
        embedded
          ? 'space-y-6 border-t border-slate-200 pt-8'
          : 'care-course-page mx-auto w-full max-w-6xl space-y-8 py-6 sm:py-8'
      }
    >
      {embedded ? (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Kho chương trình điều trị</h2>
            <p className="mt-1 text-sm text-slate-500">
              Chọn chương trình mẫu hoặc soạn kế hoạch điều trị để gửi cho thân chủ này.
            </p>
          </div>
          <Button
            variant="brand"
            onClick={() => {
              setTab('personal')
              handleOpenCreate()
            }}
            disabled={createMutation.isPending}
          >
            <Plus aria-hidden="true" /> Soạn chương trình mới
          </Button>
        </div>
      ) : (
        <EditorialHero
          className="max-w-none"
          title="Chương trình"
          em="điều trị"
          description="Sao chép từ kho chung hoặc tự soạn chương trình riêng để giao cho thân chủ."
          actions={
            <Button
              variant="brand"
              className="rounded-full"
              onClick={() => {
                setTab('personal')
                handleOpenCreate()
              }}
              disabled={createMutation.isPending}
            >
              <Plus aria-hidden="true" /> Soạn chương trình mới
            </Button>
          }
        />
      )}

      <EditorialTabBar
        tabs={PAGE_TABS.map((t) => ({
          id: t.id,
          label:
            t.id === 'global'
              ? `${t.label} (${globalCourses.length})`
              : `${t.label} (${myCourses.length})`,
        }))}
        active={tab}
        onChange={setTab}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_200px_180px_auto]">
        <Input
          aria-label="Tìm chương trình"
          placeholder="Tìm theo tên hoặc mô tả chương trình…"
          value={searchParams.get('q') || ''}
          onChange={(event) => updateFilter('q', event.target.value)}
        />
        <Select value={severity} onValueChange={(value) => updateFilter('severity', value)}>
          <SelectTrigger aria-label="Mức độ phù hợp">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Mọi mức độ</SelectItem>
            {Object.entries(SEVERITY_LABEL).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={length} onValueChange={(value) => updateFilter('length', value)}>
          <SelectTrigger aria-label="Số buổi">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Mọi số buổi</SelectItem>
            <SelectItem value="short">Tối đa 6 buổi</SelectItem>
            <SelectItem value="long">Trên 6 buổi</SelectItem>
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          disabled={!search && severity === 'all' && length === 'all'}
          onClick={() => {
            const params = new URLSearchParams(searchParams)
            for (const key of ['q', 'severity', 'length']) params.delete(key)
            setSearchParams(params, { replace: true })
          }}
        >
          Xoá bộ lọc
        </Button>
      </div>
      <p role="status" className="text-sm text-slate-500">
        {visible.length} chương trình phù hợp
      </p>

      <EditorialSection
        title={isGlobalTab ? 'Kho chung' : 'Kho của tôi'}
        description={
          isGlobalTab
            ? 'Chương trình mẫu theo chuẩn CBT. Sao chép về kho của tôi để sửa riêng.'
            : 'Chương trình bạn sở hữu: sửa, xoá, hoặc gửi cho thân chủ trong phiên chat.'
        }
        animationDelay={120}
        meta={
          !isGlobalTab ? (
            <Button
              variant="tinted"
              size="sm"
              onClick={handleOpenCreate}
              disabled={createMutation.isPending}
              data-testid="therapist-courses-add"
            >
              <Plus aria-hidden="true" />
              Soạn mới
            </Button>
          ) : null
        }
      >
        {isLoading ? (
          <EditorialEmpty eyebrow="Đang tải" message="Đang lấy danh sách chương trình điều trị." />
        ) : visible.length === 0 ? (
          <EditorialEmpty
            icon={Layers}
            eyebrow={
              search || severity !== 'all' || length !== 'all'
                ? 'Không có kết quả phù hợp'
                : isGlobalTab
                  ? 'Kho chung trống'
                  : 'Chưa có chương trình riêng'
            }
            message={
              isGlobalTab
                ? 'Kho chung hiện chưa có chương trình điều trị nào.'
                : 'Bạn chưa có chương trình điều trị riêng. Sao chép từ kho chung hoặc tự soạn mới.'
            }
            cta={
              isGlobalTab ? null : (
                <Button variant="tinted" size="sm" onClick={handleOpenCreate}>
                  <Plus aria-hidden="true" /> Soạn chương trình đầu tiên
                </Button>
              )
            }
          />
        ) : (
          <div className="care-program-library">
            <EditorialScrollList
              label="Danh sách chương trình"
              maxHeight="min(70vh, 640px)"
              stagger={0}
              increment={0}
            >
              {visible.map((c) => (
                <CurriculumRow
                  key={c.id}
                  curriculum={c}
                  readOnly={isGlobalTab}
                  isPending={cloneMutation.isPending}
                  onClone={() => handleClone(c)}
                  onEdit={() => setEditing(c)}
                  onSend={() => setSendingCourse(c)}
                  onRequestDelete={() => setDeletingId(c.id)}
                />
              ))}
            </EditorialScrollList>
            <div className="mt-4 flex items-center justify-end gap-3">
              <span className="text-sm text-slate-500">Trang {page}</span>
              <Button
                variant="outline"
                disabled={page <= 1 || loadingGlobal || loadingMine}
                onClick={() => setPage(page - 1)}
              >
                Trang trước
              </Button>
              <Button
                variant="outline"
                disabled={
                  !(tab === 'global' ? globalData?.hasMore : mineData?.hasMore) ||
                  loadingGlobal ||
                  loadingMine
                }
                onClick={() => setPage(page + 1)}
              >
                Trang sau
              </Button>
            </div>
          </div>
        )}
      </EditorialSection>

      <section
        aria-label="Chương trình mẫu minh họa"
        className="space-y-4 border-t border-slate-200 pt-6"
      >
        <h2 className="text-xl font-semibold">Mẫu hướng dẫn soạn chương trình</h2>
        <p className="text-sm text-slate-600">
          Xem cấu trúc 3 buổi, mục tiêu, hoạt động và kế hoạch mẫu. Tạo bản soạn riêng để điều chỉnh
          trước khi lưu hoặc gửi cho thân chủ.
        </p>
        <Button
          variant="outline"
          onClick={() => setEditing({ ...structuredClone(sampleCurriculum), id: '__new__' })}
        >
          Soạn từ mẫu minh họa
        </Button>
        <details className="rounded-xl border border-slate-200 bg-white p-5">
          <summary className="cursor-pointer font-semibold">
            Xem chương trình mẫu và chi tiết từng buổi
          </summary>
          <div className="mt-5">
            <CourseIntroduction
              curriculum={sampleCurriculum}
              sessions={sampleCurriculum.sessions}
            />
          </div>
        </details>
      </section>

      {/* Modal edit — dùng chung với trang admin. */}
      <SendCurriculumDialog
        key={sendingCourse?.id || 'closed'}
        course={sendingCourse}
        targetClientId={clientId}
        onClose={() => setSendingCourse(null)}
      />

      <CourseEditorModal
        open={!!editing}
        course={editing}
        onClose={() => setEditing(null)}
        onSave={handleSave}
      />

      {/* Confirm xoá — inline pattern, không popup portal. */}
      {deletingId && (
        <ConfirmAction
          open
          onCancel={() => setDeletingId(null)}
          confirmLabel="Xoá chương trình điều trị"
          prompt="Xoá chương trình điều trị khỏi kho của tôi?"
          hint="Chương trình điều trị sẽ được xoá mềm — bệnh nhân đã giao vẫn xem được."
          onConfirm={handleConfirmDelete}
          destructive
        />
      )}
    </section>
  )
}

function TherapistCourseDetailPage({ curriculumId }) {
  const user = useAuthStore((s) => s.user)
  const cache = useQueryClient()
  const [editing, setEditing] = useState(false)
  const [sending, setSending] = useState(false)
  const update = useUpdateCurriculum()
  const clone = useCloneCurriculum()
  const localTemplate = CBT_CURRICULUM_TEMPLATES.find((item) => item.id === curriculumId)
  const detail = useQuery({
    queryKey: ['curricula', curriculumId, 'detail'],
    queryFn: () => apiFetch(`curricula/${encodeURIComponent(curriculumId)}`),
    enabled: !localTemplate,
  })
  const { data, isLoading, error } = localTemplate
    ? { data: { curriculum: localTemplate }, isLoading: false, error: null }
    : detail
  if (isLoading)
    return (
      <p role="status" className="p-8">
        Đang tải chương trình…
      </p>
    )
  if (error || !data?.curriculum)
    return (
      <p role="alert" className="p-8">
        {error?.message || 'Không tìm thấy chương trình.'}
      </p>
    )
  const curriculum = fromCurriculumApi(data.curriculum)
  const canEdit = curriculum.scope !== 'global' && curriculum.authorCounselorId === user?.id
  return (
    <section className="mx-auto w-full max-w-6xl space-y-6 py-6 sm:py-8">
      <Link to="/therapist/courses" className="text-sm font-semibold text-brand-700">
        ← Kho chương trình điều trị
      </Link>
      <header className="cbt-surface flex flex-wrap items-start justify-between gap-4 p-6">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold">{curriculum.title}</h1>
          <p className="mt-2 text-slate-600">{curriculum.subtitle || curriculum.summary}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit ? (
            <>
              <Button variant="brand" onClick={() => setEditing(true)}>
                <Pencil size={16} />
                Chỉnh sửa chương trình
              </Button>
              <Button variant="outline" onClick={() => setSending(true)}>
                <Send size={16} />
                Gửi vào chat
              </Button>
            </>
          ) : (
            <Button
              disabled={clone.isPending}
              onClick={() =>
                clone.mutate(curriculum, {
                  onSuccess: () => notify.success('Đã sao chép chương trình về kho của tôi.'),
                  onError: (error) =>
                    notify.error(error.message || 'Không sao chép được chương trình.'),
                })
              }
            >
              {' '}
              <Copy size={16} />
              Sao chép về kho của tôi
            </Button>
          )}
        </div>
      </header>
      <CourseIntroduction curriculum={curriculum} sessions={curriculum.sessions || []} />
      {!localTemplate && <ProgramParticipants curriculumId={curriculumId} />}
      <CourseEditorModal
        open={editing}
        course={curriculum}
        onClose={() => setEditing(false)}
        onSave={async (patch) => {
          await update.mutateAsync({ id: curriculumId, patch })
          await cache.invalidateQueries({ queryKey: ['curricula', curriculumId] })
          await cache.invalidateQueries({ queryKey: ['learning'] })
          setEditing(false)
        }}
      />
      <SendCurriculumDialog
        course={sending ? curriculum : null}
        onClose={() => setSending(false)}
      />
    </section>
  )
}

function ProgramParticipants({ curriculumId }) {
  const {
    clients = [],
    isLoading: clientsLoading,
    isError: clientsError,
  } = useMyClients({ limit: 500 })
  const { data, isLoading, isError } = useQuery({
    queryKey: ['curricula', curriculumId, 'participants'],
    queryFn: () => apiFetch(`curricula/${encodeURIComponent(curriculumId)}`),
  })
  const assignedIds = new Set(clients.map((client) => client.id))
  const participants = (data?.enrollments || []).filter(
    (item) => item.status === 'active' && assignedIds.has(item.clientId),
  )
  return (
    <section
      id="participants"
      aria-label="Thân chủ tham gia"
      className="cbt-surface scroll-mt-6 space-y-4 p-6"
    >
      <h2 className="text-xl font-semibold">
        {data?.curriculum?.title || 'Chương trình điều trị'}
      </h2>
      <h3 className="font-medium text-slate-600">Thân chủ đang tham gia</h3>
      {isLoading || clientsLoading ? (
        <p role="status">Đang tải thân chủ…</p>
      ) : isError || clientsError ? (
        <p role="alert">Không tải được danh sách thân chủ.</p>
      ) : participants.length === 0 ? (
        <p className="text-sm text-slate-500">
          Chưa có thân chủ bạn phụ trách đang tham gia chương trình này.
        </p>
      ) : (
        <ul className="divide-y divide-slate-200">
          {participants.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <Link
                className="font-medium text-brand-700 hover:underline"
                to={`/therapist/clients/${encodeURIComponent(item.clientId)}/courses/${encodeURIComponent(curriculumId)}`}
              >
                {item.clientName || 'Thân chủ'}
              </Link>
              <span className="text-sm text-slate-500">Tiến độ {item.progress || 0}%</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/**
 * 1 dòng curriculum trong list.
 *
 * @param {object} props
 * @param {object} props.curriculum
 * @param {boolean} props.readOnly - true ở kho chung → chỉ nút "Sao chép".
 */
function CurriculumRow({
  curriculum: c,
  readOnly,
  isPending,
  onClone,
  onEdit,
  onSend,
  onRequestDelete,
}) {
  return (
    <EditorialRow className="relative flex h-full min-w-0 flex-col">
      <div
        className="mb-4 flex aspect-[2/1] items-end rounded-md border border-slate-200 bg-brand-50 p-5"
        aria-hidden="true"
      >
        <Layers className="h-10 w-10 text-brand-700" />
      </div>
      <div className="flex flex-1 flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Link
              to={`/therapist/courses/${encodeURIComponent(c.id)}`}
              className="text-[15px] font-semibold text-slate-900 hover:text-brand-700 hover:underline after:absolute after:inset-0 after:content-['']"
            >
              {c.title}
            </Link>
            {c.shortTitle && c.shortTitle !== c.title && (
              <Badge variant="info" className="text-[11px]">
                {c.shortTitle}
              </Badge>
            )}
          </div>

          {c.summary && (
            <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-slate-500">
              {c.summary}
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Layers className="h-3 w-3" />
              {c.sessionCount ?? c.sessions?.length ?? 0} buổi
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {c.sessionDurationMin ?? 50} phút/buổi
            </span>
            <span className="inline-flex items-center gap-1">
              <Target className="h-3 w-3" />
              {SEVERITY_LABEL[c.maxSeverity] || c.maxSeverity || '—'}
            </span>
          </div>
        </div>

        <div className="relative z-10 flex shrink-0 flex-wrap items-center gap-2">
          {readOnly ? (
            <Button
              variant="tinted"
              size="sm"
              onClick={onClone}
              disabled={isPending}
              data-testid={`clone-curriculum-${c.id}`}
            >
              <Copy aria-hidden="true" /> Sao chép về kho của tôi
            </Button>
          ) : (
            <>
              <Button
                variant="tinted"
                size="sm"
                onClick={onSend}
                disabled={isPending}
                aria-label={`Gửi ${c.title} vào chat`}
              >
                <Send aria-hidden="true" /> Gửi vào chat
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={onEdit}
                disabled={isPending}
                aria-label={`Sửa ${c.title}`}
                className="rounded-full text-slate-600"
              >
                <Pencil aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={onRequestDelete}
                disabled={isPending}
                aria-label={`Xoá ${c.title}`}
                className="rounded-full text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </>
          )}
        </div>
      </div>
    </EditorialRow>
  )
}
