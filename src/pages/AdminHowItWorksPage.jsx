import { Edit, Loader2, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'

import {
  Badge,
  Button,
  ConfirmDialog,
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
import { BulkSelectCheckbox } from '@/components/ui/bulk-select-checkbox'
import { notify } from '@/components/ui/notify'
import { BulkSelectBar } from '@/features/admin/ui/BulkSelectBar'
import { useBulkDelete } from '@/features/admin/ui/useBulkDelete'
import { useContentAdmin } from '@/features/content/data/useContentAdmin'
import { ListPagination } from '@/features/list-view/ui/ListPagination'
import { cn } from '@/lib/utils'

/**
 * @file AdminHowItWorksPage — editorial redesign (Phase 5B).
 *
 * CRUD các bước "Cách thức hoạt động" trên landing. Kéo thả để sắp xếp lại.
 */
export function AdminHowItWorksPage() {
  const { useList, useCreate, useUpdate, useRemove, useBulkRemove, useReorder } =
    useContentAdmin('how-it-works')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const { data, isLoading, isFetching } = useList(page, pageSize)
  const steps = data?.items ?? []
  const createMut = useCreate()
  const updateMut = useUpdate()
  const deleteMut = useRemove()
  const reorderMut = useReorder()
  const [editing, setEditing] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)

  const bulk = useBulkDelete({
    useBulkRemove,
    itemIds: steps.map((s) => String(s.id)),
    itemLabel: 'bước',
  })

  const handleDelete = async (s) => {
    try {
      await deleteMut.mutateAsync({ id: s.id })
      notify.success('Đã xoá bước.')
    } catch (err) {
      notify.error(err?.message || 'Không xoá được bước.')
    } finally {
      setPendingDelete(null)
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
        <Button
          type="button"
          onClick={() => setEditing('new')}
          variant="brand"
          className="rounded-full"
        >
          <Plus className="h-4 w-4" />
          Thêm bước
        </Button>
      </div>

      <EditorialSection title="Danh sách bước" meta={`${steps.length} bước`} animationDelay={120}>
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy các bước." />
        ) : steps.length === 0 ? (
          <EditorialEmpty eyebrow="Mới." message="Chưa có bước nào. Bấm 'Thêm bước' để bắt đầu." />
        ) : (
          <>
            <BulkSelectBar
              selectedCount={bulk.count}
              totalCount={steps.length}
              allSelected={bulk.allSelected}
              someSelected={bulk.someSelected}
              onToggleAll={bulk.toggleAll}
              onClear={bulk.clear}
              onDelete={bulk.openConfirm}
              isDeleting={bulk.isPending}
              itemLabel="bước"
            />
            <SortableList
              items={steps}
              keyOf={(s) => s.id}
              onReorder={handleReorder}
              onError={handleReorderError}
              renderItem={(s, { handle, isDragging }, index) => (
                <EditorialRow
                  className={cn('group', isDragging && 'border-brand-400 bg-brand-50/40')}
                >
                  <div className="flex items-center gap-4">
                    {handle}
                    <BulkSelectCheckbox
                      checked={bulk.isSelected(String(s.id))}
                      onCheckedChange={() => bulk.toggle(String(s.id))}
                      label={`Chọn bước: ${s.title}`}
                    />
                    <Badge variant="brand" className="shrink-0">
                      #{(page - 1) * 50 + index + 1}
                    </Badge>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px] font-medium text-slate-900">
                        {s.title}
                      </div>
                      {s.description && (
                        <p className="mt-0.5 line-clamp-2 text-[12px] text-slate-500">
                          {s.description}
                        </p>
                      )}
                    </div>
                    {s.icon && (
                      <Badge variant="outline" className="text-[11px]">
                        {s.icon}
                      </Badge>
                    )}
                    <Button
                      type="button"
                      onClick={() => setEditing(s)}
                      aria-label="Sửa"
                      variant="tinted"
                      size="sm"
                    >
                      <Edit className="h-3.5 w-3.5" />
                      Sửa
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setPendingDelete(s)}
                      aria-label="Xoá"
                      variant="destructive-tinted"
                      size="sm"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Xoá
                    </Button>
                  </div>
                </EditorialRow>
              )}
            />
          </>
        )}
        <ListPagination
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          page={page}
          total={data?.total ?? 0}
          onPageChange={setPage}
          isFetching={isFetching}
        />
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

      <ConfirmDialog
        open={!!pendingDelete}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => handleDelete(pendingDelete)}
        title="Xoá bước"
        prompt={pendingDelete ? `Xoá bước "${pendingDelete.title}"?` : ''}
        hint="Bước này sẽ biến mất khỏi mục “Cách thức hoạt động” ở trang chủ. Thao tác này không thể hoàn tác."
        confirmLabel="Xoá bước"
        pendingLabel="Đang xoá…"
        pending={deleteMut.isPending}
        destructive
      />

      <ConfirmDialog
        open={bulk.confirmOpen}
        onCancel={() => bulk.setConfirmOpen(false)}
        onConfirm={bulk.confirmDelete}
        title={`Xoá ${bulk.count} bước`}
        prompt={`Xoá ${bulk.count} bước đã chọn?`}
        hint="Các bước này sẽ biến mất khỏi mục “Cách thức hoạt động” ở trang chủ. Thao tác này không thể hoàn tác."
        confirmLabel={`Xoá ${bulk.count} bước`}
        pendingLabel="Đang xoá…"
        pending={bulk.isPending}
        destructive
      />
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
          <DialogDescription>
            Mỗi bước hiển thị theo thứ tự tăng dần. Sắp xếp lại bằng cách kéo thả trên danh sách.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="t" required>
              Tiêu đề
            </Label>
            <Input
              id="t"
              value={form.title}
              onChange={(e) => update({ title: e.target.value })}
              required
              maxLength={500}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="d">Mô tả</Label>
            <Textarea
              id="d"
              rows={3}
              value={form.description}
              onChange={(e) => update({ description: e.target.value })}
              maxLength={4000}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="i">Icon (lucide-react name)</Label>
            <Input
              id="i"
              value={form.icon}
              onChange={(e) => update({ icon: e.target.value })}
              placeholder="Heart, Users, ..."
              maxLength={100}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
              Huỷ
            </Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {isNew ? 'Thêm' : 'Lưu'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
