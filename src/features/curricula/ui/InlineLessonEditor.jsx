/**
 * @file InlineLessonEditor — sửa nhanh 1 buổi đang diễn ra.
 *
 * Bác sĩ sửa buổi tại chỗ: đổi tên, thời lượng, mục tiêu, agenda, giáo án và
 * tài liệu. Buổi được gắn module CBT qua `SessionModuleSelect`.
 *
 * Bộ chọn nguồn chương trình/buổi (`CbtReferencePanel`) đã bị gỡ khỏi inline
 * editor: bác sĩ sửa buổi đang chạy không chép nội dung từ nguồn nữa.
 */
import { useState } from 'react'

import { SessionContentEditor } from './SessionContentEditor'

import { SessionModuleSelect } from '@/components/curriculum/session-module-select'
import { Button, Input, Textarea } from '@/components/ui'
import { updateSessionModules } from '@/features/curricula/domain/sessionModulePlan'

export function InlineLessonEditor({ lesson, onSave, onCancel, pending, error }) {
  const [draft, setDraft] = useState(lesson)
  const patch = (value) => setDraft((previous) => ({ ...previous, ...value }))
  return (
    <form
      className="cbt-surface space-y-5 p-5 sm:p-7"
      onSubmit={(event) => {
        event.preventDefault()
        onSave(draft)
      }}
    >
      <h3 className="text-lg font-semibold">Chỉnh sửa buổi {lesson.number}</h3>
      <p className="text-sm text-slate-500">
        Thay đổi áp dụng cho chương trình này và các khách hàng đang tham gia.
      </p>
      <fieldset disabled={pending} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
          <label htmlFor="inline-lesson-title" className="space-y-2 text-sm font-medium">
            Tên buổi{' '}
            <span className="text-rose-600" aria-hidden="true">
              *
            </span>
            <Input
              id="inline-lesson-title"
              required
              maxLength={300}
              value={draft.title}
              onChange={(event) => patch({ title: event.target.value })}
            />
          </label>
          <label htmlFor="inline-lesson-duration" className="space-y-2 text-sm font-medium">
            Thời lượng (phút){' '}
            <span className="text-rose-600" aria-hidden="true">
              *
            </span>
            <Input
              id="inline-lesson-duration"
              type="number"
              min={1}
              max={240}
              required
              value={draft.durationMin || 50}
              onChange={(event) => patch({ durationMin: Number(event.target.value) })}
            />
          </label>
        </div>
        <SessionModuleSelect
          value={draft.moduleIds || []}
          onChange={(moduleIds) => patch(updateSessionModules(draft, moduleIds))}
        />
        <label htmlFor="inline-lesson-objectives" className="block space-y-2 text-sm font-medium">
          Mục tiêu phiên điều trị
          <Textarea
            id="inline-lesson-objectives"
            rows={4}
            value={(draft.objectives || []).join('\n')}
            onChange={(event) => patch({ objectives: event.target.value.split('\n') })}
          />
          <span className="text-xs font-normal text-slate-500">Mỗi dòng là một mục tiêu.</span>
        </label>
        <label htmlFor="inline-lesson-agenda" className="block space-y-2 text-sm font-medium">
          Các hoạt động điều trị
          <Textarea
            id="inline-lesson-agenda"
            rows={5}
            value={(draft.agenda || [])
              .map((item) => (typeof item === 'string' ? item : item.item))
              .join('\n')}
            onChange={(event) => patch({ agenda: event.target.value.split('\n') })}
          />
          <span className="text-xs font-normal text-slate-500">Mỗi dòng là một hoạt động.</span>
        </label>
        <SessionContentEditor session={draft} onChange={patch} />
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="flex gap-3 border-t border-slate-100 pt-4">
        <Button type="submit" variant="brand" disabled={pending || !draft.title?.trim()}>
          {pending ? 'Đang lưu…' : 'Lưu buổi'}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Hủy chỉnh sửa
        </Button>
      </div>
    </form>
  )
}
