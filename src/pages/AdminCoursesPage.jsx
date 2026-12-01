import { BookOpen, Clock, Copy, Layers, Pencil, Plus, Sparkles, Target, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { useToastStore } from '@/app/providers/toastStore'
import { CourseEditorModal } from '@/components/curriculum/course-editor-modal'
import { Alert, Badge, Button, EditorialHero, EditorialSection } from '@/components/ui'
import { useCurricula } from '@/features/curricula/data/useCurricula'
import {
  useCloneCurriculum,
  useCreateCurriculum,
  useDeleteCurriculum,
  useUpdateCurriculum,
} from '@/features/curricula/data/useMyCurricula'
import { CourseIntroduction } from '@/features/curricula/ui/CourseIntroduction'
import { ListPagination } from '@/features/list-view/ui/ListPagination'
import { ScrollView } from '@/features/list-view/ui/ScrollView'
import { ConfirmAction } from '@/shared/components/ConfirmAction'
import { useGridColumns } from '@/shared/hooks/useGridColumns'

/**
 * @file AdminCoursesPage — quản lý curriculum mẫu (treatment_curricula table).
 *
 * Admin là chủ sở hữu thư viện mẫu:
 *  - Thêm curriculum mới (`POST /curricula`).
 *  - Sửa curriculum bất kỳ, kể cả curriculum seed (BE bypass author check
 *    cho admin — xem `treatment.routes.ts` PATCH/DELETE).
 *  - Nhân bản curriculum (dùng `useCloneCurriculum` — đã có sẵn).
 *  - Xoá curriculum (soft delete qua BE).
 *
 * Editorial pattern (Phase 5B): hero + section + tile grid KHÔNG dùng Card
 * interactive, KHÔNG dùng gradient bar — chỉ border + space-y. Action group
 * (Sửa / Nhân bản / Xoá) nằm cuối card dạng inline-link underline.
 *
 * Modal edit dùng `CourseEditorModal` (đã có sẵn, shared với
 * `TherapistCoursesPage`) — chỉ truyền `onSave` callback tương ứng
 * create/update. Modal tự xử lý draft + validation; chỉ gọi `onSave(patch)`
 * khi user bấm "Lưu thay đổi".
 *
 * Confirm xoá dùng `ConfirmAction` (inline amber pattern, không phải modal
 * portal) để đồng bộ với `QuestionBankPage`.
 */
export function AdminCoursesPage() {
  const push = useToastStore((s) => s.push)
  // Phase E — admin quản lý KHO CHUNG (scope='global'). Kho riêng của từng bác
  // sĩ không hiển thị ở đây; chương trình điều trị landing đọc qua endpoint `/courses`.
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const { data, isFetching } = useCurricula({ scope: 'global', page, limit: pageSize })
  const curricula = data?.curricula || []
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedCourse = curricula.find((course) => course.id === searchParams.get('courseId'))

  /**
   * Số cột HIỆU LỰC của grid curriculum — phải khớp với class grid bên dưới
   * (`sm:grid-cols-2 lg:grid-cols-3`).
   *
   * `ScrollView` cần biết số cột để chia trang theo HÀNG (không cắt đôi 1
   * hàng) — nếu không, ranh giới trang rơi giữa hàng → 1 trang vẽ 3 card,
   * trang sau vẽ 2 card dở, và các trang dính sát nhau không có khoảng cách.
   */
  const gridColumns = useGridColumns({ sm: 2, md: 2, lg: 3 })

  const createMutation = useCreateCurriculum()
  const updateMutation = useUpdateCurriculum()
  const deleteMutation = useDeleteCurriculum()
  const cloneMutation = useCloneCurriculum()

  /** Curriculum đang mở modal sửa (object gốc từ list). */
  const [editing, setEditing] = useState(null)
  /** Curriculum sẽ bị xoá (chờ user xác nhận qua `ConfirmAction`). */
  const [deletingId, setDeletingId] = useState(null)

  /**
   * `course` truyền vào `CourseEditorModal` cần có `sessionCount` để khởi tạo
   * số buổi mặc định khi tạo mới. Khi sửa, lấy từ curriculum gốc; khi tạo
   * mới dùng template rỗng (1 buổi trống).
   */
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
      populationSuitability: ['adults'],
      techniques: [],
      format: 'video',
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
        push('success', 'Đã tạo chương trình điều trị mới.')
      } else {
        await updateMutation.mutateAsync({ id: editing.id, patch })
        push('success', 'Đã lưu thay đổi chương trình điều trị.')
      }
      setEditing(null)
    } catch (err) {
      // Giữ modal mở — `CourseEditorModal` đã hiển thị lỗi qua prop `error`,
      // nhưng ta cũng đẩy toast để user có notification ngay cả khi đã đóng.
      push('error', err?.message || 'Không lưu được chương trình điều trị.')
      throw err
    }
  }

  const handleConfirmDelete = async () => {
    const id = deletingId
    if (!id) return
    setDeletingId(null)
    try {
      await deleteMutation.mutateAsync(id)
      push('success', 'Đã xoá chương trình điều trị.')
    } catch (err) {
      push('error', err?.message || 'Không xoá được chương trình điều trị.')
    }
  }

  const handleClone = async (source) => {
    try {
      await cloneMutation.mutateAsync(source)
      push('success', `Đã nhân bản "${source.title}".`)
    } catch (err) {
      push('error', err?.message || 'Không nhân bản được chương trình điều trị.')
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow="CMS"
        title="Quản lý"
        em="điều trị"
        description="Thư viện mẫu treatment outline — tham vấn viên sẽ clone về khoá của mình."
      />

      <EditorialSection title="Lưu ý dành cho chủ sở hữu" animationDelay={120}>
        <Alert variant="info">
          <p className="mb-1 font-semibold">Bạn là chủ sở hữu thư viện mẫu</p>
          <p>
            Chương trình điều trị bạn thêm / sửa / xoá ở đây hiển thị cho mọi tham vấn viên ở tab{' '}
            <strong>Thư viện mẫu</strong> (chế độ chỉ đọc). Khi tham vấn viên cần dùng trong phác đồ
            riêng, họ clone về khoá của mình — bản gốc của bạn không bị ảnh hưởng.
          </p>
        </Alert>
      </EditorialSection>

      <EditorialSection
        title="Chương trình điều trị mẫu"
        animationDelay={220}
        meta={
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-slate-400 tabular-nums">{curricula.length} bộ</span>
            <Button
              variant="brand"
              size="sm"
              onClick={handleOpenCreate}
              disabled={createMutation.isPending}
              data-testid="admin-courses-add"
            >
              <Plus aria-hidden="true" />
              Thêm chương trình điều trị mới
            </Button>
          </div>
        }
      >
        {selectedCourse && (
          <div className="mb-6 space-y-4">
            <h2 className="text-xl font-semibold">{selectedCourse.title}</h2>
            <CourseIntroduction
              curriculum={selectedCourse}
              sessions={selectedCourse.sessions || []}
            />
          </div>
        )}
        {curricula.length === 0 ? (
          <Alert variant="info">
            Chưa có curriculum nào. Bấm <strong>Thêm chương trình điều trị mới</strong> ở trên để
            bắt đầu.
          </Alert>
        ) : (
          <ScrollView
            label="Danh sách chương trình điều trị mẫu"
            height="min(70vh, 760px)"
            items={curricula}
            columns={gridColumns}
            renderPage={(pageCurricula, _pageIndex, offset) => (
              <div className="grid auto-rows-fr items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {pageCurricula.map((c, i) => (
                  <div
                    key={c.id}
                    className="ed-rise cbt-surface flex h-full min-w-0 flex-col gap-3 p-5"
                    style={{ animationDelay: `${240 + (offset + i) * 60}ms` }}
                  >
                    <div className="flex min-w-0 flex-wrap items-start gap-2">
                      <Badge variant="info" className="max-w-full truncate">
                        {c.shortTitle || c.title}
                      </Badge>
                    </div>

                    <div className="line-clamp-2 text-[18px] font-medium leading-tight text-slate-900">
                      <button
                        type="button"
                        className="text-left hover:text-brand-700"
                        onClick={() => setSearchParams({ courseId: c.id })}
                      >
                        {c.title}
                      </button>
                    </div>
                    <p className="line-clamp-3 text-[13px] leading-relaxed text-slate-500">
                      {c.summary}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {c.targetSpecialty?.slice(0, 3).map((s) => (
                        <Badge key={s} variant="brand" className="text-[11px]">
                          {s}
                        </Badge>
                      ))}
                    </div>

                    <div className="grid grid-cols-3 gap-2 border-t border-slate-200 pt-2 text-[11px]">
                      <div className="flex items-center gap-1">
                        <Layers className="h-3 w-3 text-slate-400" />
                        <span>
                          <strong className="text-slate-900">{c.sessionCount}</strong> buổi
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-slate-400" />
                        <span>
                          <strong className="text-slate-900">{c.sessionDurationMin}</strong>p/buổi
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Target className="h-3 w-3 text-slate-400" />
                        <span>
                          Max: <strong className="text-slate-900">{c.maxSeverity}</strong>
                        </span>
                      </div>
                    </div>

                    <div>
                      <p className="mb-1 text-[11px] font-bold text-slate-400">Techniques</p>
                      <div className="flex flex-wrap gap-1">
                        {c.techniques?.slice(0, 3).map((t) => (
                          <Badge key={t} variant="info" className="text-[11px]">
                            <Sparkles className="mr-1 inline h-3 w-3" />
                            {t}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 text-[11px] italic text-slate-400">
                      <BookOpen className="h-3 w-3" />
                      {c.source}
                    </div>

                    {/* Action group — inline-link underline pattern (giống
                    QuestionBankPage). Xoá dùng text-rose-700 cho cảnh báo. */}
                    <div className="mt-auto flex min-h-12 flex-wrap items-center gap-2 border-t border-slate-200 pt-3">
                      <Button
                        variant="tinted"
                        size="sm"
                        onClick={() => setEditing(c)}
                        disabled={updateMutation.isPending}
                      >
                        <Pencil aria-hidden="true" /> Sửa
                      </Button>
                      <Button
                        variant="tinted"
                        size="sm"
                        onClick={() => handleClone(c)}
                        disabled={cloneMutation.isPending}
                      >
                        <Copy aria-hidden="true" /> Nhân bản
                      </Button>
                      <Button
                        variant="destructive-tinted"
                        size="sm"
                        onClick={() => setDeletingId(c.id)}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 aria-hidden="true" /> Xoá
                      </Button>
                    </div>

                    {/* ConfirmAction hiển thị inline ngay dưới action group —
                    đồng bộ pattern với QuestionBankPage, không popup portal. */}
                    {deletingId === c.id && (
                      <ConfirmAction
                        open
                        onCancel={() => setDeletingId(null)}
                        confirmLabel="Xoá chương trình điều trị"
                        prompt={`Xoá "${c.title}" khỏi thư viện mẫu?`}
                        hint="Chương trình điều trị sẽ được xoá mềm — nếu đã có tham vấn viên sao chép về kho của họ, bản sao chép vẫn dùng được."
                        onConfirm={handleConfirmDelete}
                        destructive
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          />
        )}
        <ListPagination
          page={page}
          total={data?.total ?? 0}
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          onPageChange={setPage}
          isFetching={isFetching}
        />
      </EditorialSection>

      {/* Modal edit (cho cả tạo mới và sửa). Modal tự detect create vs
          update qua `editing.id === '__new__'` (chỉ phía admin). CourseEditorModal
          là controlled component — đóng khi user bấm Hủy / Lưu thành công. */}
      <CourseEditorModal
        open={!!editing}
        course={editing}
        onClose={() => setEditing(null)}
        onSave={handleSave}
      />
    </div>
  )
}
