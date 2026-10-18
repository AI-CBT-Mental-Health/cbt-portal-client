import { Check, Plus, Save, Trash2, X } from 'lucide-react'
import { useState } from 'react'

import { Badge, Button, Card, CardContent, Input, Label, Textarea } from '@/components/ui'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  BANK_EDITABLE_TYPES,
  STATUS_DRAFT,
  STATUS_PUBLISHED,
  createEmptyQuestion,
  normalizeQuestion,
  validateQuestion,
} from '@/features/questionBank/domain/questionBank'
import { TOPIC_GROUPS } from '@/features/quiz/domain/quizBankFilter'
import { cn } from '@/lib/utils'

/**
 * @file QuestionBankEditor — form nhập / sửa 1 câu hỏi trong kho.
 *
 * Dùng chung cho cả kho chung (admin) và kho cá nhân (thành viên). Khác biệt về
 * quyền được xử lý ở tầng data (`useSaveQuestion`), không nhúng ở đây — form
 * chỉ lo giao diện và bắt lỗi nhập liệu trước khi gửi.
 *
 * Dùng editor riêng thay vì tái dùng `QuestionEditor` của QuizBuilder vì form
 * này gọn hơn: chỉ 4 dạng đơn giản, không cần nhánh tới hotspot/memory/ordering
 * vốn không thuộc phạm vi quản lý kho.
 *
 * @param {object} props
 * @param {object} [props.question] - câu đang sửa, bỏ trống = tạo mới
 * @param {string[]} [props.existingIds] - id đang có, để sinh id không trùng
 * @param {string} props.scope
 * @param {string} props.createdBy
 * @param {function} props.onSave - (question) => Promise|void
 * @param {function} props.onCancel
 * @param {string} [props.submitLabel]
 */
export function QuestionBankEditor({
  question,
  existingIds = [],
  scope,
  createdBy,
  onSave,
  onCancel,
  submitLabel,
}) {
  const [draft, setDraft] = useState(() =>
    question
      ? { ...question }
      : createEmptyQuestion({ existingIds, scope, createdBy }),
  )
  const [errors, setErrors] = useState([])
  const [saving, setSaving] = useState(false)

  const patch = (changes) => setDraft((prev) => ({ ...prev, ...changes }))

  const changeType = (type) => {
    // Giữ id + metadata, thay phần nội dung theo dạng mới.
    const fresh = createEmptyQuestion({ existingIds: [draft.id], scope, createdBy })
    patch({
      ...fresh,
      id: draft.id,
      createdAt: draft.createdAt,
      prompt: draft.prompt,
      explanation: draft.explanation,
      topic: draft.topic,
      type,
    })
  }

  const setOptionText = (id, text) =>
    patch({ options: draft.options.map((o) => (o.id === id ? { ...o, text } : o)) })

  const toggleMultiCorrect = (id) => {
    const has = draft.correctOptionIds?.includes(id)
    patch({
      correctOptionIds: has
        ? draft.correctOptionIds.filter((x) => x !== id)
        : [...(draft.correctOptionIds || []), id],
    })
  }

  const addOption = () =>
    patch({
      options: [
        ...draft.options,
        { id: `${draft.id}-o${draft.options.length + 1}`, text: '' },
      ],
    })

  const removeOption = (id) => {
    if (draft.options.length <= 2) return
    const options = draft.options.filter((o) => o.id !== id)
    patch({
      options,
      correctOptionId: draft.correctOptionId === id ? options[0].id : draft.correctOptionId,
      correctOptionIds: draft.correctOptionIds?.filter((x) => x !== id),
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const result = validateQuestion(draft)
    if (!result.valid) {
      setErrors(result.errors)
      return
    }
    setErrors([])
    setSaving(true)
    try {
      await onSave(normalizeQuestion(draft))
    } finally {
      setSaving(false)
    }
  }

  const hasOptions = draft.type === 'mcq' || draft.type === 'multi'

  return (
    <Card className="border-brand-200">
      <CardContent className="p-4">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold">
              {question ? 'Sửa câu hỏi' : 'Thêm câu hỏi mới'}
              <span className="ml-2 font-mono text-[10px] text-[var(--color-muted)]">
                {draft.id}
              </span>
            </h4>
            <div className="flex gap-1.5">
              {/* Không đặt nút Xoá ở đây: xoá là hành động không thể hoàn tác
                  và cần bước xác nhận, nên nó nằm ở card danh sách (nơi có
                  `ConfirmAction`). Đặt ở đây sẽ tạo 2 đường xoá với 2 hành
                  vi xác nhận khác nhau — dễ xảy ra xoá nhầm. */}
              <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
                <X className="h-3.5 w-3.5" /> Đóng
              </Button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor={`${draft.id}-type`}>Dạng câu hỏi</Label>
              <Select
                id={`${draft.id}-type`}
                value={draft.type}
                onValueChange={changeType}
              >
                <SelectTrigger
                  id={`${draft.id}-type`}
                  className="cbt-input-pill h-9 w-full text-sm"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BANK_EDITABLE_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor={`${draft.id}-topic`}>Chủ đề CBT</Label>
              <Select
                id={`${draft.id}-topic`}
                value={draft.topic || 'other'}
                onValueChange={(v) => patch({ topic: v })}
              >
                <SelectTrigger
                  id={`${draft.id}-topic`}
                  className="cbt-input-pill h-9 w-full text-sm"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TOPIC_GROUPS.map((g) => (
                    <SelectItem key={g.id} value={g.id}>
                      {g.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {draft.type !== 'fillblank' && (
            <div className="space-y-1">
              <Label htmlFor={`${draft.id}-prompt`}>
                Nội dung câu hỏi <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id={`${draft.id}-prompt`}
                rows={2}
                value={draft.prompt ?? ''}
                onChange={(e) => patch({ prompt: e.target.value })}
                placeholder="VD: Suy nghĩ 'Nếu mình trượt kỳ thi, cuộc đời sẽ kết thúc' thuộc distortion nào?"
              />
            </div>
          )}

          {draft.type === 'truefalse' && (
            <div className="space-y-1">
              <Label>Đáp án đúng</Label>
              <div className="flex gap-2">
                {[
                  { value: true, label: 'Đúng' },
                  { value: false, label: 'Sai' },
                ].map((o) => (
                  <button
                    key={String(o.value)}
                    type="button"
                    onClick={() => patch({ correct: o.value })}
                    className={cn(
                      'flex-1 rounded-lg border px-3 py-2 text-sm font-semibold transition',
                      draft.correct === o.value
                        ? 'border-brand-500 bg-brand-50 text-brand-700'
                        : 'border-[var(--color-border)] hover:border-brand-300',
                    )}
                  >
                    {draft.correct === o.value && <Check className="mr-1 inline h-3.5 w-3.5" />}
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {hasOptions && (
            <div className="space-y-1.5">
              <Label>
                Đáp án <span className="text-red-500">*</span>
                {draft.type === 'mcq' && ' — chọn 1 làm đáp án đúng'}
                {draft.type === 'multi' && ' — tick nhiều đáp án đúng'}
              </Label>
              {draft.options.map((o, i) => {
                const isCorrect =
                  draft.type === 'mcq' ? draft.correctOptionId === o.id : draft.correctOptionIds?.includes(o.id)
                return (
                  <div key={o.id} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        draft.type === 'mcq' ? patch({ correctOptionId: o.id }) : toggleMultiCorrect(o.id)
                      }
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded border text-xs font-bold transition',
                        isCorrect
                          ? 'border-brand-500 bg-brand-500 text-white'
                          : 'border-[var(--color-border)] text-transparent hover:border-brand-400',
                      )}
                      aria-label={isCorrect ? 'Bỏ chọn đáp án đúng' : 'Chọn làm đáp án đúng'}
                    >
                      <Check className="h-3 w-3" />
                    </button>
                    <span className="w-5 shrink-0 text-xs font-semibold text-[var(--color-muted)]">
                      {String.fromCharCode(65 + i)}.
                    </span>
                    <Input
                      id={`${draft.id}-o${i + 1}`}
                      value={o.text ?? ''}
                      onChange={(e) => setOptionText(o.id, e.target.value)}
                      placeholder={`Đáp án ${String.fromCharCode(65 + i)}`}
                      aria-label={`Nội dung đáp án ${String.fromCharCode(65 + i)}`}
                      className="h-9 text-sm"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0 text-red-500"
                      disabled={draft.options.length <= 2}
                      onClick={() => removeOption(o.id)}
                      aria-label="Xoá đáp án này"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )
              })}
              <Button type="button" variant="outline" size="sm" onClick={addOption}>
                <Plus className="h-3.5 w-3.5" /> Thêm đáp án
              </Button>
            </div>
          )}

          {draft.type === 'fillblank' && (
            <div className="space-y-2">
              <div className="space-y-1">
                <Label htmlFor={`${draft.id}-text`}>
                  Đoạn văn có chỗ trống <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  id={`${draft.id}-text`}
                  rows={2}
                  value={draft.text}
                  onChange={(e) => patch({ text: e.target.value })}
                  placeholder="All-or-N___ Thinking là kiểu suy nghĩ..."
                />
                <p className="text-[11px] text-[var(--color-muted)]">
                  Dùng <code className="rounded bg-gray-100 px-1">___</code> để đánh dấu chỗ
                  trống. Mỗi chỗ trống nhập các đáp án đúng, cách nhau bằng dấu phẩy.
                </p>
              </div>
              <div className="space-y-1">
                <Label htmlFor={`${draft.id}-blanks`}>Đáp án đúng cho chỗ trống</Label>
                <Input
                  id={`${draft.id}-blanks`}
                  value={(draft.blanks?.[0]?.correctAnswers || []).join(', ')}
                  onChange={(e) =>
                    patch({
                      blanks: [
                        {
                          ...(draft.blanks?.[0] || { id: `${draft.id}-b1` }),
                          correctAnswers: e.target.value.split(',').map((s) => s.trim()),
                        },
                      ],
                    })
                  }
                  placeholder="suy nghĩ nhị nguyên, all-or-nothing"
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <Label htmlFor={`${draft.id}-explanation`}>Giải thích (hiện sau khi trả lời)</Label>
            <Textarea
              id={`${draft.id}-explanation`}
              rows={2}
              value={draft.explanation ?? ''}
              onChange={(e) => patch({ explanation: e.target.value })}
              placeholder="Giải thích ngắn giúp bệnh nhân hiểu vì sao đáp án đúng."
            />
          </div>

          {errors.length > 0 && (
            <ul className="space-y-0.5 rounded bg-red-50 px-3 py-2 text-xs text-red-700">
              {errors.map((err) => (
                <li key={err}>• {err}</li>
              ))}
            </ul>
          )}

          <div className="flex items-center justify-between gap-2 border-t pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="info" className="text-[10px]">
                {draft.points || 1} điểm
              </Badge>
              {scope === 'global' && (
                <Badge
                  variant={draft.status === STATUS_PUBLISHED ? 'success' : 'warning'}
                  className="text-[10px]"
                >
                  {draft.status === STATUS_PUBLISHED ? 'Đã xuất bản' : 'Bản nháp'}
                </Badge>
              )}
              {/* Ô tick này là cách nhanh nhất để admin cho câu ra khỏi nháp
                  mà không phải lưu xong lại mở form sửa lần nữa. Nội dung
                  câu kho chung nên có bước duyệt: bệnh nhân sẽ nhận câu này
                  trong bài tập, nên admin cần thời gian kiểm trước. */}
              {scope === 'global' && (
                <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-[var(--color-muted)]">
                  <input
                    type="checkbox"
                    checked={draft.status === STATUS_PUBLISHED}
                    onChange={(e) =>
                      patch({
                        status: e.target.checked ? STATUS_PUBLISHED : STATUS_DRAFT,
                      })
                    }
                    className="h-3.5 w-3.5"
                  />
                  Cho tham vấn viên dùng ngay
                </label>
              )}
            </div>
            <Button type="submit" variant="brand" size="sm" disabled={saving}>
              <Save className="h-3.5 w-3.5" /> {submitLabel || (question ? 'Lưu thay đổi' : 'Thêm vào kho')}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
