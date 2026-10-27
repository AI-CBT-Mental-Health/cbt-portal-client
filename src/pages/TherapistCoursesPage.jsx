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
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow="Kho."
        title="Chương trình"
        em="giảng dạy"
        description="Sao chép chương trình giảng dạy từ kho chung, hoặc tự soạn chương trình riêng để giao cho bệnh nhân."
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
        eyebrow={isGlobalTab ? 'Một.' : 'Hai.'}
        title={isGlobalTab ? 'Kho chung' : 'Kho của tôi'}
        description={
          isGlobalTab
            ? 'Chương trình giảng dạy mẫu do hệ thống soạn sẵn theo chuẩn CBT. Sao chép về kho của tôi để sửa riêng.'
            : 'Chương trình giảng dạy bạn sở hữu — sửa được, xoá được, giao cho bệnh nhân trong phiên chat.'
        }
        animationDelay={120}
        meta={
          !isGlobalTab ? (
            <button
              type="button"
              onClick={handleOpenCreate}
              disabled={createMutation.isPending}
              className="group inline-flex items-center gap-1.5 border-b-2 border-slate-900 pb-0.5 text-[13px] font-medium text-[var(--color-text)] transition hover:border-[var(--color-brand-600)] hover:text-[var(--color-brand-700)] disabled:opacity-50"
              data-testid="therapist-courses-add"
            >
              <Plus className="h-3.5 w-3.5" />
              Soạn chương trình mới
            </button>
          ) : null
        }
      >
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy danh sách chương trình giảng dạy." />
        ) : visible.length === 0 ? (
          <EditorialEmpty
            eyebrow={isGlobalTab ? 'Trống.' : 'Mới.'}
            message={
              isGlobalTab
                ? 'Kho chung hiện chưa có chương trình giảng dạy nào.'
                : 'Bạn chưa có chương trình giảng dạy riêng. Sao chép từ kho chung hoặc tự soạn mới.'
            }
            cta={
              isGlobalTab ? null : (
                <Button variant="brand" onClick={handleOpenCreate} className="gap-1.5">
                  <Plus className="h-4 w-4" /> Soạn chương trình đầu tiên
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
    <EditorialRow interactive>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span
              className="truncate text-[17px] font-medium text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {c.title}
            </span>
            {c.shortTitle && c.shortTitle !== c.title && (
              <Badge variant="info" className="text-[10px]">
                {c.shortTitle}
              </Badge>
            )}
          </div>

          {c.summary && (
            <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-slate-500">
              {c.summary}
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-slate-500">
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

        {/* Action group — inline-link underline pattern. */}
        <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
          {readOnly ? (
            <button
              type="button"
              onClick={onClone}
              disabled={isPending}
              className="group inline-flex items-center gap-1.5 border-b border-slate-900 pb-0.5 font-medium text-slate-900 transition hover:border-[var(--color-brand-600)] hover:text-[var(--color-brand-700)] disabled:opacity-50"
              data-testid={`clone-curriculum-${c.id}`}
            >
              <Copy className="h-3.5 w-3.5" /> Sao chép về kho của tôi
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onSend}
                disabled={isPending}
                className="group inline-flex items-center gap-1.5 border-b border-brand-700 pb-0.5 font-medium text-brand-800 transition hover:border-brand-600 hover:text-brand-700 disabled:opacity-50"
                aria-label={`Gửi ${c.title} vào chat`}
              >
                <Send className="h-3.5 w-3.5" /> Gửi vào chat
              </button>
              <button
                type="button"
                onClick={onEdit}
                disabled={isPending}
                className="group inline-flex items-center gap-1.5 border-b border-slate-900 pb-0.5 font-medium text-slate-900 transition hover:border-[var(--color-brand-600)] hover:text-[var(--color-brand-700)] disabled:opacity-50"
              >
                <Pencil className="h-3.5 w-3.5" /> Sửa
              </button>
              <button
                type="button"
                onClick={onRequestDelete}
                disabled={isPending}
                className="group inline-flex items-center gap-1.5 border-b border-rose-600 pb-0.5 font-medium text-rose-700 transition hover:border-rose-700 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Xoá
              </button>
            </>
          )}
        </div>
      </div>
    </EditorialRow>
  )
}
