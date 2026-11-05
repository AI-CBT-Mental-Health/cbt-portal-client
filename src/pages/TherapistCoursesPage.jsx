/**
 * @file TherapistCoursesPage — kho chương trình giảng dạy cho tham vấn viên (2 tab).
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
import { Clock, Copy, Layers, Pencil, Plus, Send, Target, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'

import { useToastStore } from '@/app/providers/toastStore'
import { CourseEditorModal } from '@/components/curriculum/course-editor-modal'
import {
  Badge,
  Button,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialTabBar,
} from '@/components/ui'
import {
  useCloneCurriculum,
  useCreateCurriculum,
  useDeleteCurriculum,
  useGlobalCurricula,
  useMyCurricula,
  useUpdateCurriculum,
} from '@/features/curricula/data/useMyCurricula'
import { ConfirmAction } from '@/features/questionBank/ui/ConfirmAction'
import { SendCurriculumDialog } from '@/features/chat/ui/SendCurriculumDialog'

const PAGE_TABS = [
  { id: 'global', label: 'Kho chung' },
  { id: 'personal', label: 'Kho của tôi' },
]

/** Mức PHQ-9 hiển thị — cùng thang với `CK_client_profiles_sev`. */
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
export function TherapistCoursesPage() {
  const push = useToastStore((s) => s.push)
  const queryClient = useQueryClient()
  const [sendingCourse, setSendingCourse] = useState(null)
  // Đọc `?tab=personal` để link từ hồ sơ bệnh nhân mở đúng tab.
  const [searchParams, setSearchParams] = useSearchParams()
  const [tab, setTabState] = useState(
    searchParams.get('tab') === 'personal' ? 'personal' : 'global',
  )

  /** Đổi tab + đồng bộ query string để link chia sẻ giữ nguyên trạng thái. */
  const setTab = (next) => {
    setTabState(next)
    setSearchParams(next === 'personal' ? { tab: 'personal' } : {}, { replace: true })
  }

  const { data: globalData, isLoading: loadingGlobal } = useGlobalCurricula()
  const { data: mineData, isLoading: loadingMine } = useMyCurricula()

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
  const visible = isGlobalTab ? globalCourses : myCourses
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
        push('success', 'Đã tạo chương trình giảng dạy mới.')
      } else {
        await updateMutation.mutateAsync({ id: editing.id, patch })
        push('success', 'Đã lưu thay đổi chương trình giảng dạy.')
      }
      await queryClient.invalidateQueries({ queryKey: ['curricula', 'mine'] })
      setEditing(null)
    } catch (err) {
      // Giữ modal mở — `CourseEditorModal` tự hiển thị lỗi qua prop `error`.
      push('error', err?.message || 'Không lưu được chương trình giảng dạy.')
      throw err
    }
  }

  const handleConfirmDelete = async () => {
    const id = deletingId
    if (!id) return
    setDeletingId(null)
    try {
      await deleteMutation.mutateAsync(id)
      push('success', 'Đã xoá chương trình giảng dạy.')
    } catch (err) {
      push('error', err?.message || 'Không xoá được chương trình giảng dạy.')
    }
  }

  const handleClone = async (source) => {
    try {
      await cloneMutation.mutateAsync(source)
      push('success', `Đã sao chép "${source.title}" về kho của tôi.`)
      // Chuyển sang tab kho riêng để user thấy kết quả ngay.
      setTab('personal')
    } catch (err) {
      push('error', err?.message || 'Không sao chép được chương trình giảng dạy.')
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 py-6 sm:py-8">
      <EditorialHero
        className="max-w-none"
        title="Chương trình"
        em="giảng dạy"
        description="Sao chép từ kho chung hoặc tự soạn chương trình riêng để giao cho khách hàng."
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

      <EditorialSection
        title={isGlobalTab ? 'Kho chung' : 'Kho của tôi'}
        description={
          isGlobalTab
            ? 'Chương trình mẫu theo chuẩn CBT. Sao chép về kho của tôi để sửa riêng.'
            : 'Chương trình bạn sở hữu: sửa, xoá, hoặc gửi cho khách hàng trong phiên chat.'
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
          <EditorialEmpty eyebrow="Đang tải" message="Đang lấy danh sách chương trình giảng dạy." />
        ) : visible.length === 0 ? (
          <EditorialEmpty
            icon={Layers}
            eyebrow={isGlobalTab ? 'Kho chung trống' : 'Chưa có chương trình riêng'}
            message={
              isGlobalTab
                ? 'Kho chung hiện chưa có chương trình giảng dạy nào.'
                : 'Bạn chưa có chương trình giảng dạy riêng. Sao chép từ kho chung hoặc tự soạn mới.'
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
          <EditorialRowList stagger={200} increment={50} scroll="Danh sách chương trình">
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
          </EditorialRowList>
        )}
      </EditorialSection>

      {/* Modal edit — dùng chung với trang admin. */}
      <SendCurriculumDialog course={sendingCourse} onClose={() => setSendingCourse(null)} />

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
          confirmLabel="Xoá chương trình giảng dạy"
          prompt="Xoá chương trình giảng dạy khỏi kho của tôi?"
          hint="Chương trình giảng dạy sẽ được xoá mềm — bệnh nhân đã giao vẫn xem được."
          onConfirm={handleConfirmDelete}
          destructive
        />
      )}
    </div>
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
    <EditorialRow>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="truncate text-[15px] font-semibold text-slate-900">{c.title}</span>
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

        <div className="flex shrink-0 flex-wrap items-center gap-2">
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
