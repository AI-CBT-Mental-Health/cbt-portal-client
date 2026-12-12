import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { useDeleteExercise } from '../data/useExerciseMutations'
import { withoutBookPages } from '../domain/bookDisplay'

import { Button, ConfirmDialog } from '@/components/ui'
import { notify } from '@/components/ui/notify'

/**
 * @file AssignedExerciseActions — thao tác sửa / xoá bài tập đã giao.
 *
 * ## Vì sao "Sửa" là **đường dẫn**, không phải hộp thoại
 *
 * Đề bài của một bài CBT nằm phần lớn ở **bảng worksheet** và **tài liệu đính
 * kèm**, không phải ở tiêu đề. Hộp thoại cũ chỉ sửa được `title` /
 * `description` / `dueDate` → gõ sai một cột lúc giao là hết đường chữa (phải
 * xoá bài rồi giao lại, trong khi bệnh nhân đã nhận thông báo và có thể đã
 * làm dở). Vì vậy nút này điều hướng sang `AssignmentEditorPage` — trang đầy
 * đủ, có chỗ cho bảng nhiều cột, đúng như `AssignmentComposerPage` lúc giao.
 *
 * Xoá vẫn là hộp thoại xác nhận tại chỗ: hành động một bước, không cần ngữ
 * cảnh rộng.
 *
 * @param {object} props
 * @param {object} props.exercise — bài tập đã giao (`id`, `title`, `status`).
 * @param {string} [props.editHref] — link tới trang sửa chi tiết. Thiếu link thì
 *   ẩn nút sửa (chế độ chỉ xem của người không phải tham vấn viên phụ trách).
 */
export function AssignedExerciseActions({ exercise, editHref }) {
  const remove = useDeleteExercise()
  const [confirming, setConfirming] = useState(false)

  if (!exercise) return null

  async function confirmDelete() {
    try {
      await remove.mutateAsync({ id: exercise.id })
      notify.success('Đã xoá bài tập.')
      setConfirming(false)
    } catch (error) {
      notify.error(error.message)
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {editHref && (
        <Button variant="outline" size="sm" asChild>
          <Link
            to={editHref}
            aria-label={`Sửa chi tiết bài tập ${withoutBookPages(exercise.title)}`}
          >
            <Pencil size={16} aria-hidden="true" />
            Sửa bài tập
          </Link>
        </Button>
      )}
      <Button
        variant="destructive-tinted"
        size="sm"
        onClick={() => setConfirming(true)}
        disabled={remove.isPending}
      >
        <Trash2 size={16} aria-hidden="true" />
        Xoá bài tập
      </Button>

      <ConfirmDialog
        open={confirming}
        destructive
        pending={remove.isPending}
        title="Xoá bài tập"
        description={`Bài tập "${withoutBookPages(exercise.title)}" sẽ được gỡ khỏi danh sách đang giao và thân chủ sẽ nhận được thông báo. Lịch sử bài nộp vẫn được lưu.`}
        confirmLabel="Xác nhận xoá bài tập"
        pendingLabel="Đang xoá…"
        onCancel={() => setConfirming(false)}
        onConfirm={confirmDelete}
      ></ConfirmDialog>
    </div>
  )
}
