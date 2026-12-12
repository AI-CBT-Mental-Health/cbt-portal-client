import { AssignmentRubricEditor } from './AssignmentRubricEditor'

import { Checkbox, Input, Label, Textarea } from '@/components/ui'
import { DatePicker } from '@/components/ui/date-picker'
import { FileUpload } from '@/components/ui/file-upload'

/**
 * @file Phần "yêu cầu bài nộp" dùng chung cho lúc **giao bài** và lúc **sửa
 * chi tiết bài đã giao**.
 *
 * Hai trang phải hỏi tham vấn viên đúng bộ field như nhau — hạn nộp, cho phép
 * nộp trễ, tên bài, hướng dẫn, tài liệu, tiêu chí chấm. Để riêng từng trang
 * tự dựng lại form là mầm lỗi: thêm field ở trang giao bài mà quên trang sửa
 * thì tham vấn viên không chỉnh được trường đó nữa.
 *
 * Component **không** giữ state: giá trị nhận qua `value`, mọi thay đổi báo
 * lên qua `onChange(patch)` với patch chỉ chứa field vừa đổi — nhờ vậy trang
 * cha giữ được state riêng (composer giữ nhiều `useState`, trang sửa giữ một
 * object form) mà không phải đồng bộ hai chiều.
 *
 * @param {object} props
 * @param {{
 *   title: string,
 *   description: string,
 *   dueDate: string,
 *   allowLateSubmission: boolean,
 *   materials: Array<object>,
 *   rubric: Array<{id: string, label: string, maxScore: number}>,
 * }} props.value
 * @param {(patch: object) => void} props.onChange
 * @param {boolean} [props.disabled] — khoá toàn bộ khi đang lưu
 * @param {(busy: boolean) => void} [props.onMaterialsBusy]
 * @param {boolean} [props.rubricLocked] — bài đã có bài nộp → không đổi tiêu chí
 * @param {string} [props.rubricLockedHint]
 */
export function AssignmentRequirementsFields({
  value,
  onChange,
  disabled = false,
  onMaterialsBusy,
  rubricLocked = false,
  rubricLockedHint = 'Bài đã có bài nộp nên không đổi được tiêu chí chấm.',
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-4">
        <div className="text-sm font-medium">
          Hạn nộp (để trống nếu không giới hạn)
          <DatePicker
            value={value.dueDate}
            onChange={(next) => onChange({ dueDate: next })}
            label="Chọn hạn nộp"
          />
        </div>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <Checkbox
            checked={value.allowLateSubmission}
            disabled={disabled}
            onCheckedChange={(checked) => onChange({ allowLateSubmission: checked === true })}
          />{' '}
          Cho phép nộp trễ
        </label>
      </div>

      <div className="space-y-1">
        <div className="flex items-center gap-1">
          <Label htmlFor="assignment-title">Tên bài tập</Label>
          <span className="text-rose-600" aria-hidden="true">
            *
          </span>
        </div>
        <Input
          id="assignment-title"
          maxLength={500}
          required
          aria-required="true"
          value={value.title}
          disabled={disabled}
          onChange={(event) => onChange({ title: event.target.value })}
        />
      </div>

      <div className="space-y-1">
        <Label htmlFor="assignment-description">Hướng dẫn làm bài</Label>
        <Textarea
          id="assignment-description"
          maxLength={2000}
          className="min-h-24"
          value={value.description}
          disabled={disabled}
          onChange={(event) => onChange({ description: event.target.value })}
        />
      </div>

      <FileUpload
        scope="handouts"
        label="Tài liệu bài tập"
        hint="Word, PowerPoint, Excel, PDF, ảnh hoặc video; tối đa 20 tệp, 50 MB mỗi tệp."
        maxSizeMb={50}
        editableName
        value={value.materials}
        onBusy={onMaterialsBusy}
        onChange={(items) => onChange({ materials: items.slice(0, 20) })}
      />

      {rubricLocked ? (
        <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
          {rubricLockedHint}
        </p>
      ) : (
        <AssignmentRubricEditor value={value.rubric} onChange={(rubric) => onChange({ rubric })} />
      )}
    </div>
  )
}
