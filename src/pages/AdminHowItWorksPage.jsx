import { Edit, Loader2, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'

import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialSection,
  Input,
  Label,
  SortableList,
  Textarea,
} from '@/components/ui'
import { notify } from '@/components/ui/notify'
import { useContentAdmin } from '@/features/content/data/useContentAdmin'
import { cn } from '@/lib/utils'

/**
 * @file AdminHowItWorksPage — editorial redesign (Phase 5B).
 *
 * CRUD các bước "Cách thức hoạt động" trên landing. Kéo thả để sắp xếp lại.
 */
export function AdminHowItWorksPage() {
  const { useList, useCreate, useUpdate, useRemove, useReorder } = useContentAdmin('how-it-works')
  const { data: steps = [], isLoading } = useList()
  const createMut = useCreate()
  const updateMut = useUpdate()
  const deleteMut = useRemove()
  const reorderMut = useReorder()
  const [editing, setEditing] = useState(null)

  const handleDelete = async (s) => {
    if (!window.confirm(`Xoá bước "${s.title}"?`)) return
    try {
      await deleteMut.mutateAsync({ id: s.id })
      notify.success('Đã xoá bước.')
    } catch (err) {
      notify.error(err?.message || 'Không xoá được bước.')
    }
  }

  const handleReorder = async (next) => {
    const ids = next.map((s) => String(s.id))
    const result = await reorderMut.mutateAsync(ids)
    notify.success('Đã cập nhật thứ tự bước.')
    return result
  }

  const handleReorderError = (err) => {
    console.error('[AdminHowItWorksPage] reorder failed:', err)
    notify.error(err?.message || 'Không lưu được thứ tự.')
  }

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <EditorialHero
          eyebrow="CMS"
          title="Quản lý"
          em="Quy trình"
          description='Các bước trong "Cách thức hoạt động" trên landing. Kéo thả để sắp xếp lại.'
        />
        <button
          type="button"
          onClick={() => setEditing('new')}
          className="group inline-flex items-center gap-1.5 border-b border-slate-900 pb-0.5 text-[14px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
        >
          <Plus className="h-4 w-4" />
          Thêm bước
        </button>
      </div>

      <EditorialSection
        eyebrow="Một."
        title="Danh sách bước"
        meta={`${steps.length} bước`}
        animationDelay={120}
      >
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy các bước." />
        ) : steps.length === 0 ? (
          <EditorialEmpty
            eyebrow="Mới."
            message="Chưa có bước nào. Bấm 'Thêm bước' để bắt đầu."
          />
        ) : (
          <SortableList
            items={steps}
            keyOf={(s) => s.id}
            onReorder={handleReorder}
            onError={handleReorderError}
            renderItem={(s, { handle, isDragging }, index) => (
              <EditorialRow
                className={cn(
                  'group',
                  isDragging && 'border-brand-400 bg-brand-50/40',
                )}
              >
                <div className="flex items-center gap-4">
                  {handle}
                  <Badge variant="brand" className="shrink-0">#{index + 1}</Badge>
                  <div className="min-w-0 flex-1">
                    <div
                      className="truncate text-[15px] font-medium text-slate-900"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {s.title}
                    </div>
                    {s.description && (
                      <p className="mt-0.5 line-clamp-2 text-[12px] text-slate-500">
                        {s.description}
                      </p>
                    )}
                  </div>
                  {s.icon && <Badge variant="outline" className="text-[10px]">{s.icon}</Badge>}
                  <button
                    type="button"
                    onClick={() => setEditing(s)}
                    aria-label="Sửa"
                    className="group inline-flex items-center gap-1 border-b border-slate-900 pb-0.5 text-[13px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
                  >
                    <Edit className="h-3.5 w-3.5" />
                    Sửa
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(s)}
                    aria-label="Xoá"
                    className="group inline-flex items-center gap-1 border-b border-rose-300 pb-0.5 text-[13px] font-medium text-rose-600 transition hover:border-rose-600 hover:text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xoá
                  </button>
                </div>
              </EditorialRow>
            )}
          />
        )}
      </EditorialSection>

      {editing && (
        <StepModal
          key={editing === 'new' ? 'new' : editing.id}
          initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          createMut={createMut}
          updateMut={updateMut}
        />
      )}
    </div>
  )
}

function StepModal({ initial, onClose, createMut, updateMut }) {
  const isNew = !initial
  const [form, setForm] = useState({
    title: initial?.title || '',
    description: initial?.description || '',
    icon: initial?.icon || '',
  })
  const update = (p) => setForm((f) => ({ ...f, ...p }))
  const busy = createMut.isPending || updateMut.isPending

  const handleSubmit = async (e) => {
    e.preventDefault()
    const body = {
      ...form,
      description: form.description?.trim() || null,
      icon: form.icon?.trim() || null,
    }
    try {
      if (isNew) await createMut.mutateAsync(body)
      else await updateMut.mutateAsync({ id: initial.id, ...body })
      notify.success(isNew ? 'Đã thêm bước.' : 'Đã cập nhật bước.')
      onClose()
    } catch (err) {
      notify.error(err?.message || 'Không lưu được bước.')
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isNew ? 'Thêm bước' : 'Sửa bước'}</DialogTitle>
          <DialogDescription>Mỗi bước hiển thị theo thứ tự tăng dần. Sắp xếp lại bằng cách kéo thả trên danh sách.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="t">Tiêu đề *</Label>
            <Input id="t" value={form.title} onChange={(e) => update({ title: e.target.value })} required maxLength={500} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="d">Mô tả</Label>
            <Textarea id="d" rows={3} value={form.description} onChange={(e) => update({ description: e.target.value })} maxLength={4000} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="i">Icon (lucide-react name)</Label>
            <Input id="i" value={form.icon} onChange={(e) => update({ icon: e.target.value })} placeholder="Heart, Users, ..." maxLength={100} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Huỷ</Button>
            <Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{isNew ? 'Thêm' : 'Lưu'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}