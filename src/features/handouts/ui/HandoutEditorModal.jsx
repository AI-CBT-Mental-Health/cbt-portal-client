import { Plus, Trash2, X } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FileUpload } from '@/components/ui/file-upload'
import { Input, Label, Textarea } from '@/components/ui/input'
import { notify } from '@/components/ui/notify'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const CATEGORY_OPTIONS = [
  { value: 'foundation', label: 'Foundation' },
  { value: 'thought_record', label: 'Thought Record' },
  { value: 'relaxation', label: 'Relaxation' },
  { value: 'behavioral', label: 'Behavioral' },
  { value: 'safety', label: 'Safety' },
  { value: 'psychoeducation', label: 'Psychoeducation' },
  { value: 'general', label: 'Khác' },
]

/**
 * Map the stored attachment columns to the item shape `FileUpload` expects.
 * Returns an empty list when the handout has no attachment.
 */
export function attachmentFromHandout(handout) {
  if (!handout?.fileUrl) return []
  return [
    {
      id: handout.filePublicId || handout.fileUrl,
      name: handout.fileName || 'Tài liệu đính kèm',
      url: handout.fileUrl,
      publicId: handout.filePublicId || undefined,
      mime: handout.fileMime || '',
      size: handout.fileSize ?? 0,
    },
  ]
}

/** Map the (single) uploaded item back to the API's flat file columns. */
export function attachmentToPayload(items) {
  const file = items[0]
  if (!file) {
    return { fileUrl: null, filePublicId: null, fileName: null, fileSize: null, fileMime: null }
  }
  return {
    fileUrl: file.url,
    filePublicId: file.publicId || null,
    fileName: file.name,
    fileSize: Number.isFinite(file.size) ? Math.round(file.size) : null,
    fileMime: file.mime || null,
  }
}

const FIELD_TYPES = [
  { value: 'text', label: 'Text ngắn' },
  { value: 'textarea', label: 'Đoạn văn' },
  { value: 'number', label: 'Số' },
  { value: 'date', label: 'Ngày' },
]

/**
 * @file HandoutEditorModal — form tạo/sửa 1 handout trong `/admin/library`.
 *
 * Tuong tu `ArticleModal` trong `AdminArticlesPage.jsx`: state form local,
 * validate client-side don gian (title + category), submit qua hook
 * mutation truyen tu page cha de khong can hooks o day (testability).
 *
 * @param {object} props
 * @param {object|null} props.initial - handout dang sua, null neu tao moi
 * @param {function} props.onClose - dong modal
 * @param {function} props.onSaved - () => void, goi sau khi luu thanh cong
 * @param {{mutateAsync: Function, isPending: boolean}} props.createMut
 * @param {{mutateAsync: Function, isPending: boolean}} props.updateMut
 */
export function HandoutEditorModal({
  initial,
  onClose,
  onSaved,
  createMut,
  updateMut,
}) {
  const isNew = !initial
  const [form, setForm] = useState(() => ({
    title: initial?.title || '',
    category: initial?.category || 'foundation',
    duration: initial?.duration || '',
    source: initial?.source || '',
    description: initial?.description || '',
    attachments: attachmentFromHandout(initial),
    fields: Array.isArray(initial?.fields) && initial.fields.length > 0
      ? initial.fields
      : [
          { key: 'response1', label: '', type: 'text', required: true },
        ],
  }))
  const [error, setError] = useState('')

  const update = (patch) => setForm((f) => ({ ...f, ...patch }))
  const updateField = (idx, patch) =>
    update({
      fields: form.fields.map((f, i) => (i === idx ? { ...f, ...patch } : f)),
    })
  const addField = () =>
    update({
      fields: [
        ...form.fields,
        { key: `field${form.fields.length + 1}`, label: '', type: 'text', required: true },
      ],
    })
  const removeField = (idx) => {
    if (form.fields.length <= 1) return
    update({ fields: form.fields.filter((_, i) => i !== idx) })
  }

  const busy = createMut.isPending || updateMut.isPending

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.title.trim()) {
      setError('Tiêu đề không được để trống.')
      return
    }
    // Auto-fill empty labels to avoid backend validation error
    const fields = form.fields.map((f, i) => ({
      key: f.key?.trim() || `field${i + 1}`,
      label: f.label?.trim() || `Câu hỏi ${i + 1}`,
      type: f.type || 'text',
      required: f.required !== false,
      placeholder: f.placeholder?.trim() || undefined,
    }))
    const body = {
      title: form.title.trim(),
      category: form.category,
      duration: form.duration.trim() || null,
      source: form.source.trim() || null,
      description: form.description.trim() || null,
      fields,
      ...attachmentToPayload(form.attachments),
    }
    try {
      if (isNew) {
        await createMut.mutateAsync(body)
        notify.success('Đã thêm handout vào thư viện.')
      } else {
        await updateMut.mutateAsync({ id: initial.id, ...body })
        notify.success('Đã cập nhật handout.')
      }
      onSaved?.()
    } catch (err) {
      setError(err?.message || 'Không lưu được handout.')
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isNew ? 'Thêm handout mới' : `Sửa "${initial.title}"`}</DialogTitle>
          <DialogDescription>
            Thư viện handout dùng chung — tham vấn viên tải về in cho bệnh nhân.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="handout-title">Tiêu đề *</Label>
            <Input
              id="handout-title"
              value={form.title}
              onChange={(e) => update({ title: e.target.value })}
              placeholder="VD: ABC Functional Analysis"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="handout-category">Danh mục</Label>
              <Select
                value={form.category}
                onValueChange={(value) => update({ category: value })}
              >
                <SelectTrigger id="handout-category">
                  <SelectValue placeholder="Chọn danh mục" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORY_OPTIONS.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="handout-duration">Thời lượng</Label>
              <Input
                id="handout-duration"
                value={form.duration}
                onChange={(e) => update({ duration: e.target.value })}
                placeholder="VD: 15-20 phút"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="handout-source">Nguồn</Label>
            <Input
              id="handout-source"
              value={form.source}
              onChange={(e) => update({ source: e.target.value })}
              placeholder="VD: Provider Guide p.148"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="handout-desc">Mô tả</Label>
            <Textarea
              id="handout-desc"
              value={form.description}
              onChange={(e) => update({ description: e.target.value })}
              rows={2}
              placeholder="Tóm tắt ngắn về handout này"
            />
          </div>

          <FileUpload
            label="Tệp handout (PDF / Word / Excel)"
            hint="Bản in cho bệnh nhân: PDF, Word, Excel hoặc PowerPoint. Tối đa 50MB."
            scope="handouts"
            kind="file"
            multiple={false}
            editableName
            value={form.attachments}
            // Single attachment: a new upload replaces the previous one.
            onChange={(items) => update({ attachments: items.slice(-1) })}
          />

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <Label className="text-[12px]">
                Câu hỏi trong handout ({form.fields.length})
              </Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={addField}
                className="h-7 text-[11px]"
              >
                <Plus className="mr-1 h-3 w-3" /> Thêm field
              </Button>
            </div>
            <div className="space-y-2 rounded border border-slate-200 bg-slate-50 p-2">
              {form.fields.map((f, i) => (
                <div key={i} className="space-y-1.5 rounded border border-slate-200 bg-white p-2">
                  <div className="flex items-center gap-2">
                    <Input
                      value={f.key}
                      onChange={(e) => updateField(i, { key: e.target.value })}
                      placeholder="key (vd: antecedent)"
                      className="h-8 w-[140px] shrink-0 text-[12px]"
                    />
                    <Input
                      value={f.label}
                      onChange={(e) => updateField(i, { label: e.target.value })}
                      placeholder="Nhãn hiển thị"
                      className="h-8 min-w-0 flex-1 text-[12px]"
                    />
                    <Select
                      value={f.type}
                      onValueChange={(value) => updateField(i, { type: value })}
                    >
                      <SelectTrigger
                        aria-label={`Loại field ${i + 1}`}
                        className="h-8 w-[120px] shrink-0 text-[12px]"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {FIELD_TYPES.map((t) => (
                          <SelectItem key={t.value} value={t.value}>
                            {t.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeField(i)}
                      disabled={form.fields.length <= 1}
                      className="h-7 w-7 shrink-0"
                      aria-label="Xoá field"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {error && (
            <p className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] text-rose-700">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
              <X className="mr-1 h-3.5 w-3.5" /> Huỷ
            </Button>
            <Button type="submit" disabled={busy}>
              {isNew ? 'Thêm vào thư viện' : 'Lưu thay đổi'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
