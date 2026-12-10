import { Edit, Loader2, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'

import {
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
 * @file AdminFaqPage — editorial redesign (Phase 5B).
 *
 * CRUD FAQ hiển thị trên landing page. Kéo thả để sắp xếp lại thứ tự.
 */
export function AdminFaqPage() {
  const { useList, useCreate, useUpdate, useRemove, useBulkRemove, useReorder } =
    useContentAdmin('faq')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const { data, isLoading, isFetching } = useList(page, pageSize)
  const faqs = data?.items ?? []
  const createMut = useCreate()
  const updateMut = useUpdate()
  const deleteMut = useRemove()
  const reorderMut = useReorder()
  const [editing, setEditing] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)

  const bulk = useBulkDelete({
    useBulkRemove,
    itemIds: faqs.map((f) => String(f.id)),
    itemLabel: 'câu hỏi',
  })

  const handleDelete = async (f) => {
    try {
      await deleteMut.mutateAsync({ id: f.id })
      notify.success('Đã xoá FAQ.')
    } catch (err) {
      notify.error(err?.message || 'Không xoá được FAQ.')
    } finally {
      setPendingDelete(null)
    }
  }

  const handleReorder = async (next) => {
    // Lấy mảng id thuần để gửi lên BE. coerce sang string để tránh lỗi nếu
    // server trả về id là number.
    const ids = next.map((f) => String(f.id))
    // mutation sẽ throw nếu API lỗi → SortableList tự rollback + gọi onError.
    const result = await reorderMut.mutateAsync(ids)
    notify.success('Đã cập nhật thứ tự FAQ.')
    return result
  }

  const handleReorderError = (err) => {
    // Lỗi từ mutation hoặc do caller chủ động throw. notify ngay để user
    // biết rollback xảy ra vì lý do gì (404 endpoint, 500 DB, network, …).
    console.error('[AdminFaqPage] reorder failed:', err)
    notify.error(err?.message || 'Không lưu được thứ tự.')
  }

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <EditorialHero
          eyebrow="CMS"
          title="Quản lý"
          em="FAQ"
          description="Câu hỏi thường gặp hiển thị trên landing page. Kéo thả để sắp xếp lại thứ tự."
        />
        <Button
          type="button"
          onClick={() => setEditing('new')}
          variant="brand"
          className="rounded-full"
        >
          <Plus className="h-4 w-4" />
          Thêm câu hỏi
        </Button>
      </div>

      <EditorialSection title="Danh sách FAQ" meta={`${faqs.length} câu hỏi`} animationDelay={120}>
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy FAQ." />
        ) : faqs.length === 0 ? (
          <EditorialEmpty
            eyebrow="Mới."
            message="Chưa có FAQ nào. Bấm 'Thêm câu hỏi' để bắt đầu."
          />
        ) : (
          <>
            <BulkSelectBar
              selectedCount={bulk.count}
              totalCount={faqs.length}
              allSelected={bulk.allSelected}
              someSelected={bulk.someSelected}
              onToggleAll={bulk.toggleAll}
              onClear={bulk.clear}
              onDelete={bulk.openConfirm}
              isDeleting={bulk.isPending}
              itemLabel="câu hỏi"
            />
            <SortableList
              items={faqs}
              keyOf={(f) => f.id}
              onReorder={handleReorder}
              onError={handleReorderError}
              renderItem={(f, { handle, isDragging }) => (
                <EditorialRow
                  className={cn('group', isDragging && 'border-brand-400 bg-brand-50/40')}
                >
                  <div className="flex items-start gap-3">
                    {handle}
                    <BulkSelectCheckbox
                      checked={bulk.isSelected(String(f.id))}
                      onCheckedChange={() => bulk.toggle(String(f.id))}
                      label={`Chọn câu hỏi: ${f.question}`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[15px] font-medium text-slate-900">{f.question}</div>
                      <p className="mt-1 line-clamp-2 text-[12px] text-slate-500">{f.answer}</p>
                    </div>
                    <Button
                      type="button"
                      onClick={() => setEditing(f)}
                      aria-label="Sửa"
                      variant="tinted"
                      size="sm"
                    >
                      <Edit className="h-3.5 w-3.5" />
                      Sửa
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setPendingDelete(f)}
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
        <FaqModal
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
        title="Xoá FAQ"
        prompt={pendingDelete ? `Xoá câu hỏi "${pendingDelete.question}"?` : ''}
        hint="Câu hỏi sẽ bị gỡ khỏi landing page. Bạn có thể tạo lại sau nếu cần."
        confirmLabel="Xoá FAQ"
        pendingLabel="Đang xoá…"
        pending={deleteMut.isPending}
        destructive
      />

      <ConfirmDialog
        open={bulk.confirmOpen}
        onCancel={() => bulk.setConfirmOpen(false)}
        onConfirm={bulk.confirmDelete}
        title={`Xoá ${bulk.count} câu hỏi`}
        prompt={`Xoá ${bulk.count} câu hỏi đã chọn?`}
        hint="Các câu hỏi này sẽ bị gỡ khỏi landing page. Thao tác này không thể hoàn tác."
        confirmLabel={`Xoá ${bulk.count} câu hỏi`}
        pendingLabel="Đang xoá…"
        pending={bulk.isPending}
        destructive
      />
    </div>
  )
}

function FaqModal({ initial, onClose, createMut, updateMut }) {
  const isNew = !initial
  const [form, setForm] = useState({
    question: initial?.question || '',
    answer: initial?.answer || '',
  })

  const update = (p) => setForm((f) => ({ ...f, ...p }))
  const busy = createMut.isPending || updateMut.isPending

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (isNew) await createMut.mutateAsync(form)
      else await updateMut.mutateAsync({ id: initial.id, ...form })
      notify.success(isNew ? 'Đã thêm FAQ.' : 'Đã cập nhật FAQ.')
      onClose()
    } catch (err) {
      notify.error(err?.message || 'Không lưu được FAQ.')
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isNew ? 'Thêm FAQ' : 'Sửa FAQ'}</DialogTitle>
          <DialogDescription>Câu hỏi và câu trả lời hiển thị trên landing.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="q" required>
              Câu hỏi
            </Label>
            <Input
              id="q"
              value={form.question}
              onChange={(e) => update({ question: e.target.value })}
              required
              maxLength={500}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="a" required>
              Câu trả lời
            </Label>
            <Textarea
              id="a"
              rows={4}
              value={form.answer}
              onChange={(e) => update({ answer: e.target.value })}
              required
              maxLength={4000}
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
