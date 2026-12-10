import { Edit, Loader2, Plus, Star, Trash2 } from 'lucide-react'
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
  EditorialRowList,
  EditorialSection,
  Input,
  Label,
  Textarea,
} from '@/components/ui'
import { BulkSelectCheckbox } from '@/components/ui/bulk-select-checkbox'
import { FileUpload } from '@/components/ui/file-upload'
import { notify } from '@/components/ui/notify'
import { initials } from '@/core/format/initials'
import { SmartImage } from '@/core/uploads/SmartImage'
import { BulkSelectBar } from '@/features/admin/ui/BulkSelectBar'
import { useBulkDelete } from '@/features/admin/ui/useBulkDelete'
import { useContentAdmin } from '@/features/content/data/useContentAdmin'
import { ListPagination } from '@/features/list-view/ui/ListPagination'

/**
 * @file AdminTestimonialsPage — editorial redesign (Phase 5B).
 *
 * CRUD lời chứng thực hiển thị trên landing.
 */
export function AdminTestimonialsPage() {
  const { useList, useCreate, useUpdate, useRemove, useBulkRemove } =
    useContentAdmin('testimonials')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const { data, isLoading, isFetching } = useList(page, pageSize)
  const items = data?.items ?? []
  const createMut = useCreate()
  const updateMut = useUpdate()
  const deleteMut = useRemove()
  const [editing, setEditing] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)

  const bulk = useBulkDelete({
    useBulkRemove,
    itemIds: items.map((t) => String(t.id)),
    itemLabel: 'cảm nhận',
  })

  const handleDelete = async (t) => {
    try {
      await deleteMut.mutateAsync({ id: t.id })
      notify.success('Đã xoá cảm nhận.')
    } catch (err) {
      notify.error(err?.message || 'Không xoá được cảm nhận.')
    } finally {
      setPendingDelete(null)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <EditorialHero
          eyebrow="CMS"
          title="Quản lý"
          em="cảm nhận"
          description="Lời chứng thực hiển thị trên landing."
        />
        <Button
          type="button"
          onClick={() => setEditing('new')}
          variant="brand"
          className="rounded-full"
        >
          <Plus className="h-4 w-4" />
          Thêm cảm nhận
        </Button>
      </div>

      <EditorialSection
        title="Danh sách cảm nhận"
        meta={`${items.length} cảm nhận`}
        animationDelay={120}
      >
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy cảm nhận." />
        ) : items.length === 0 ? (
          <EditorialEmpty
            eyebrow="Mới."
            message="Chưa có cảm nhận nào. Bấm 'Thêm cảm nhận' để bắt đầu."
          />
        ) : (
          <>
            <BulkSelectBar
              selectedCount={bulk.count}
              totalCount={items.length}
              allSelected={bulk.allSelected}
              someSelected={bulk.someSelected}
              onToggleAll={bulk.toggleAll}
              onClear={bulk.clear}
              onDelete={bulk.openConfirm}
              isDeleting={bulk.isPending}
              itemLabel="cảm nhận"
            />
            <EditorialRowList stagger={140} increment={50} scroll="Danh sách cảm nhận">
              {items.map((t) => (
                <EditorialRow key={t.id}>
                  <div className="flex items-center gap-4">
                    <BulkSelectCheckbox
                      checked={bulk.isSelected(String(t.id))}
                      onCheckedChange={() => bulk.toggle(String(t.id))}
                      label={`Chọn cảm nhận: ${t.name}`}
                    />
                    <SmartImage
                      src={t.avatar}
                      alt=""
                      fallbackInitials={initials(t.name)}
                      w={80}
                      h={80}
                      crop="fill"
                      className="h-10 w-10 shrink-0 rounded-full object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px] font-medium text-slate-900">
                        {t.name}
                      </div>
                      {t.role && <div className="text-[11px] text-slate-500">{t.role}</div>}
                      {t.content && (
                        <p className="mt-1 line-clamp-1 text-[12px] text-slate-500">
                          "{t.content}"
                        </p>
                      )}
                    </div>
                    <Badge variant="warning" className="shrink-0">
                      {Array.from({ length: t.rating ?? 5 }).map((_, i) => (
                        <Star key={i} className="h-3 w-3 fill-amber-400 text-amber-400" />
                      ))}
                    </Badge>
                    <div className="flex shrink-0 items-center gap-4">
                      <Button
                        type="button"
                        onClick={() => setEditing(t)}
                        aria-label="Sửa"
                        variant="tinted"
                        size="sm"
                      >
                        <Edit className="h-3.5 w-3.5" />
                        Sửa
                      </Button>
                      <Button
                        type="button"
                        onClick={() => setPendingDelete(t)}
                        aria-label="Xoá"
                        variant="destructive-tinted"
                        size="sm"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Xoá
                      </Button>
                    </div>
                  </div>
                </EditorialRow>
              ))}
            </EditorialRowList>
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
        <TestimonialModal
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
        title="Xoá cảm nhận"
        prompt={pendingDelete ? `Xoá cảm nhận của "${pendingDelete.name}"?` : ''}
        hint="Lời chứng thực sẽ biến mất khỏi trang chủ. Thao tác này không thể hoàn tác."
        confirmLabel="Xoá cảm nhận"
        pendingLabel="Đang xoá…"
        pending={deleteMut.isPending}
        destructive
      />

      <ConfirmDialog
        open={bulk.confirmOpen}
        onCancel={() => bulk.setConfirmOpen(false)}
        onConfirm={bulk.confirmDelete}
        title={`Xoá ${bulk.count} cảm nhận`}
        prompt={`Xoá ${bulk.count} cảm nhận đã chọn?`}
        hint="Lời chứng thực sẽ biến mất khỏi trang chủ. Thao tác này không thể hoàn tác."
        confirmLabel={`Xoá ${bulk.count} cảm nhận`}
        pendingLabel="Đang xoá…"
        pending={bulk.isPending}
        destructive
      />
    </div>
  )
}

function TestimonialModal({ initial, onClose, createMut, updateMut }) {
  const isNew = !initial
  const [form, setForm] = useState({
    name: initial?.name || '',
    role: initial?.role || '',
    content: initial?.content || '',
    rating: initial?.rating ?? 5,
    avatar: initial?.avatar || '',
    imagePublicId: initial?.imagePublicId || '',
    imageName: initial?.imageName || '',
    imageSize: initial?.imageSize || 0,
    imageWidth: initial?.imageWidth || null,
    imageHeight: initial?.imageHeight || null,
  })
  const update = (p) => setForm((f) => ({ ...f, ...p }))
  const busy = createMut.isPending || updateMut.isPending

  const handleImageUpload = (items) => {
    if (items.length > 0) {
      const it = items[0]
      update({
        avatar: it.url,
        imagePublicId: it.publicId || '',
        imageName: it.name,
        imageSize: it.size,
        imageWidth: it.width,
        imageHeight: it.height,
      })
    } else {
      update({
        avatar: '',
        imagePublicId: '',
        imageName: '',
        imageSize: 0,
        imageWidth: null,
        imageHeight: null,
      })
    }
  }
  const fileUploadValue = form.avatar
    ? [
        {
          id: form.imagePublicId || 'existing',
          name: form.imageName || 'Avatar',
          url: form.avatar,
          publicId: form.imagePublicId,
          mime: 'image/*',
          size: form.imageSize || 0,
          width: form.imageWidth,
          height: form.imageHeight,
        },
      ]
    : []

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) {
      notify.error('Vui lòng nhập tên.')
      return
    }
    const body = {
      ...form,
      rating: Number(form.rating) || 5,
      role: form.role?.trim() || null,
      content: form.content?.trim() || null,
      avatar: form.avatar?.trim() || null,
      imagePublicId: form.imagePublicId?.trim() || null,
    }
    try {
      if (isNew) await createMut.mutateAsync(body)
      else await updateMut.mutateAsync({ id: initial.id, ...body })
      notify.success(isNew ? 'Đã thêm cảm nhận.' : 'Đã cập nhật cảm nhận.')
      onClose()
    } catch (err) {
      notify.error(err?.message || 'Không lưu được cảm nhận.')
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isNew ? 'Thêm cảm nhận' : 'Sửa cảm nhận'}</DialogTitle>
          <DialogDescription>Tên, nội dung và đánh giá 1-5 sao.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="n" required>
              Tên
            </Label>
            <Input
              id="n"
              value={form.name}
              onChange={(e) => update({ name: e.target.value })}
              required
              maxLength={255}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="r">Vai trò / Chức danh</Label>
            <Input
              id="r"
              value={form.role}
              onChange={(e) => update({ role: e.target.value })}
              maxLength={255}
              placeholder="VD: Bệnh nhân trầm cảm"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="c">Nội dung</Label>
            <Textarea
              id="c"
              rows={3}
              value={form.content}
              onChange={(e) => update({ content: e.target.value })}
              maxLength={4000}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rt">Đánh giá (1-5)</Label>
            <Input
              id="rt"
              type="number"
              min={1}
              max={5}
              value={form.rating}
              onChange={(e) => update({ rating: e.target.value })}
            />
          </div>
          <FileUpload
            scope="avatars"
            scopeId={initial?.id || 'new'}
            kind="image"
            label="Avatar"
            hint="Ảnh vuông 1:1. Hỗ trợ kéo thả để cắt."
            maxSizeMb={5}
            multiple={false}
            cropAspect={1}
            value={fileUploadValue}
            onChange={handleImageUpload}
          />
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
