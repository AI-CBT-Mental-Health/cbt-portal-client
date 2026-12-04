import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { useToastStore } from '@/app/providers/toastStore'
import { Button, ConfirmDialog, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Input, Label, Textarea } from '@/components/ui'
import { DatePicker } from '@/components/ui/date-picker'

import { useDeleteExercise, useUpdateExercise } from '../data/useExerciseMutations'

/**
 * @file AssignedExerciseActions — thao tác sửa / xoá bài tập mà tham vấn viên
 * đã giao cho bệnh nhân.
 *
 * ## Vì sao tách component riêng
 *
 * `LearningWorkspace` là file lớn (nhiều chức năng: nội dung buổi, phòng
 * phiên, đặt lịch, giao bài, chấm điểm). Thao tác sửa/xoá bài giao là một
 * đơn vị UI độc lập với vòng đời riêng (mở/đóng 2 hộp thoại, 2 mutation,
 * 2 trạng thái pending) → tách ra giữ file gốc dễ đọc và test được.
 *
 * ## Chỉ cho sửa 3 trường
 *
 * `title` / `description` / `dueDate` — đúng những gì tham vấn viên cần chỉnh
 * sau khi giao. **Không** sửa `materials` / `worksheetSnapshot`: ảnh chụp
 * worksheet là provenance của bài đang chạy, đổi nó sẽ làm bài nộp cũ
 * không còn khớp schema mà bệnh nhân đang điền.
 *
 * @param {object} props
 * @param {object} props.exercise - bài tập đã giao (`id`, `title`, `description`, `dueDate`, `status`).
 */

/** Trạng thái bài tập đã chấm — không cho xoá vì đã có điểm và phản hồi. */
const GRADED_STATUSES = new Set(['submitted', 'graded'])

/** @type {{title: string, description: string, dueDate: string}} */
const EMPTY_FORM = { title: '', description: '', dueDate: '' }

export function AssignedExerciseActions({ exercise }) {
  const push = useToastStore((s) => s.push)
  const update = useUpdateExercise()
  const remove = useDeleteExercise()
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)

  /**
   * Nạp form **tại thời điểm mở hộp thoại**, không dùng `useEffect`.
   *
   * Vì sao không dùng effect: `exercise` là object prop — mỗi lần parent
   * render lại là một identity mới. Effect phụ thuộc `exercise` sẽ nạp lại
   * form giữa lúc người dùng đang gõ (query `['learning']` refetch mỗi 15s
   * cũng render lại parent) → mất tiến độ nhập. Nạp trong handler là cách
   * duy nhất chắc chắn không ghi đè dữ liệu đang nhập.
   *
   * @param {object} source
   */
  function openEditor(source) {
    setForm({
      title: source?.title ?? '',
      description: source?.description ?? '',
      dueDate: source?.dueDate ?? '',
    })
    setEditing(true)
  }

  if (!exercise) return null

  const graded = GRADED_STATUSES.has(exercise.status)
  const titleMissing = form.title.trim() === ''

  async function save() {
    if (titleMissing) return
    try {
      await update.mutateAsync({ id: exercise.id, ...form })
      push('success', 'Đã cập nhật bài tập.')
      setEditing(false)
    } catch (error) {
      push('danger', error.message)
    }
  }

  async function confirmDelete() {
    try {
      await remove.mutateAsync({ id: exercise.id })
      push('success', 'Đã xoá bài tập.')
      setConfirming(false)
    } catch (error) {
      push('danger', error.message)
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={() => openEditor(exercise)}
        disabled={update.isPending || remove.isPending}
      >
        <Pencil size={16} />
        Sửa bài tập
      </Button>
      <Button
        variant="destructive-tinted"
        size="sm"
        onClick={() => setConfirming(true)}
        disabled={graded || remove.isPending}
        aria-describedby={graded ? 'assigned-exercise-delete-hint' : undefined}
      >
        <Trash2 size={16} />
        Xoá bài tập
      </Button>
      {graded && (
        <p
          id="assigned-exercise-delete-hint"
          role="status"
          className="w-full text-xs text-slate-500"
        >
          Bài tập đã được nộp hoặc chấm nên không thể xoá.
        </p>
      )}

      <Dialog open={editing} onOpenChange={(open) => !update.isPending && setEditing(open)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Sửa bài tập</DialogTitle>
            <DialogDescription>
              Cập nhật tiêu đề, hướng dẫn và hạn nộp. Bệnh nhân sẽ nhận được thông
              báo về thay đổi này.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="exercise-title">Tiêu đề bài tập</Label>
              <Input
                id="exercise-title"
                value={form.title}
                maxLength={500}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                disabled={update.isPending}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="exercise-description">Hướng dẫn cho bệnh nhân</Label>
              <Textarea
                id="exercise-description"
                value={form.description}
                maxLength={2000}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, description: event.target.value }))
                }
                disabled={update.isPending}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="exercise-due-date">Hạn nộp</Label>
              <DatePicker
                id="exercise-due-date"
                value={form.dueDate}
                onChange={(next) => setForm((prev) => ({ ...prev, dueDate: next }))}
                label="Chọn hạn nộp"
              />
            </div>

            {update.isError && (
              <p role="alert" className="text-sm text-red-700">
                {update.error.message}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button variant="ghost" size="sm" onClick={() => setEditing(false)} disabled={update.isPending}>
              Huỷ
            </Button>
            <Button
              variant="brand"
              size="sm"
              onClick={save}
              disabled={update.isPending || titleMissing}
            >
              {update.isPending ? 'Đang lưu…' : 'Lưu thay đổi'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirming}
        destructive
        pending={remove.isPending}
        title="Xoá bài tập"
        description={`Bài tập "${exercise.title}" sẽ bị xoá và bệnh nhân sẽ nhận được thông báo. Hành động này không thể hoàn tác.`}
        confirmLabel="Xác nhận xoá bài tập"
        pendingLabel="Đang xoá…"
        onCancel={() => setConfirming(false)}
        onConfirm={confirmDelete}
      >
        {remove.isError && (
          <p role="alert" className="text-sm text-red-700">
            {remove.error.message}
          </p>
        )}
      </ConfirmDialog>
    </div>
  )
}
