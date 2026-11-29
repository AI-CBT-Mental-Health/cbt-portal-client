/**
 * @file SessionContentEditor — giáo án + tài liệu đính kèm của một buổi học.
 *
 * Tái dùng 2 thành phần đã có thay vì tự viết:
 *  - `RichTextEditor` (TipTap) của module bài viết — soạn giáo án trực tiếp.
 *  - `FileUpload` (Cloudinary qua `/uploads/file`) — ảnh, PDF, Word, Excel,
 *    PowerPoint, video.
 *
 * Controlled: mọi thay đổi đi qua `onChange(patch)` của `SessionEditCard`.
 */
import { BookOpenText, Paperclip } from 'lucide-react'
import { useMemo } from 'react'

import { Button, Textarea } from '@/components/ui'
import { FileUpload } from '@/components/ui/file-upload'
import { RichTextEditor } from '@/features/articles/ui/editor/RichTextEditor'

/** Giới hạn chữ hiển thị; BE chặn HTML ở `MAX_LESSON_PLAN_LENGTH` (200k ký tự). */
const LESSON_PLAN_MAX_CHARS = 50_000
/** Khớp `MAX_MATERIALS_PER_SESSION` ở BE. */
const MAX_MATERIALS = 20
/** Khớp `MAX_FILE_BYTES` của `uploadService.ts` (ảnh còn chặt hơn: 10MB). */
const MAX_FILE_MB = 50

/**
 * @param {object} props
 * @param {{ number: number, lessonPlan?: string, materials?: object[] }} props.session
 * @param {(patch: object) => void} props.onChange
 */
export function SessionContentEditor({ session, onChange }) {
  const materials = useMemo(
    () => (session.materials || []).map((m) => ({ ...m, id: m.id || m.publicId || m.url })),
    [session.materials],
  )
  const editorId = `lesson-plan-${session.number}`
  const isFull = materials.length >= MAX_MATERIALS

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label
          htmlFor={editorId}
          className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-muted)]"
        >
          <BookOpenText className="h-3.5 w-3.5" aria-hidden="true" />
          Kế hoạch can thiệp / tài liệu học cho bệnh nhân
        </label>
        <p className="text-[11px] text-[var(--color-muted)]">
          Bệnh nhân đọc nội dung này khi học và khi ôn lại buổi.
        </p>
        <RichTextEditor
          id={editorId}
          value={session.lessonPlan || ''}
          onChange={(html) => onChange({ lessonPlan: html })}
          placeholder="Soạn nội dung bài học: khái niệm chính, ví dụ, câu hỏi tự kiểm tra…"
          maxLength={LESSON_PLAN_MAX_CHARS}
          ariaLabel={`Kế hoạch can thiệp buổi ${session.number}`}
        />
      </div>

      <div className="space-y-1.5">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-muted)]">
          <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
          Tài liệu hỗ trợ ({materials.length}/{MAX_MATERIALS})
        </p>
        {/* `scopeId` cố tình không truyền: FileUpload dùng nó làm publicId → mọi file sẽ trùng id. */}
        <FileUpload
          scope="handouts"
          maxSizeMb={MAX_FILE_MB}
          label={`Tài liệu buổi ${session.number}`}
          hint={
            isFull
              ? `Đã đủ ${MAX_MATERIALS} tệp — xoá bớt để thêm mới.`
              : `Ảnh (≤10MB), video, PDF, Word, Excel, PowerPoint (≤${MAX_FILE_MB}MB mỗi tệp).`
          }
          editableName
          value={materials}
          onChange={(items) => onChange({ materials: items.slice(0, MAX_MATERIALS) })}
        />
        {materials.map((material, index) => (
          <div key={material.id} className="space-y-2 rounded-lg border p-3">
            <p className="text-sm font-medium">
              {index + 1}. {material.name}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                type="button"
                disabled={index === 0}
                className="cbt-action"
                onClick={() =>
                  onChange({
                    materials: materials.map((m, i) =>
                      i === index - 1 ? material : i === index ? materials[index - 1] : m,
                    ),
                  })
                }
              >
                Đưa lên
              </Button>
              <Button
                variant="outline"
                type="button"
                disabled={index === materials.length - 1}
                className="cbt-action"
                onClick={() =>
                  onChange({
                    materials: materials.map((m, i) =>
                      i === index + 1 ? material : i === index ? materials[index + 1] : m,
                    ),
                  })
                }
              >
                Đưa xuống
              </Button>
            </div>
            <label
              htmlFor={`material-instructions-${session.number}-${index}`}
              className="block text-sm"
            >
              Hướng dẫn học liệu
              <Textarea
                id={`material-instructions-${session.number}-${index}`}
                maxLength={2000}
                className="mt-1 w-full rounded border p-2"
                value={material.instructions || ''}
                onChange={(event) =>
                  onChange({
                    materials: materials.map((m) =>
                      m.id === material.id ? { ...m, instructions: event.target.value } : m,
                    ),
                  })
                }
              />
            </label>
          </div>
        ))}
      </div>
    </div>
  )
}
