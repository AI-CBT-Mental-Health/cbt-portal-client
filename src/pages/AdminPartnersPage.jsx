import { Edit, ExternalLink, Loader2, Plus, Trash2 } from 'lucide-react'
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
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

const PARTNER_TYPES = [
  { value: 'government', label: 'Chính phủ' },
  { value: 'international', label: 'Quốc tế' },
  { value: 'academic', label: 'Học thuật' },
  { value: 'association', label: 'Hiệp hội' },
]

/**
 * @file AdminPartnersPage — editorial redesign (Phase 5B).
 *
 * Logo và tên đối tác hiển thị trong "TrustBadges".
 */
export function AdminPartnersPage() {
  const { useList, useCreate, useUpdate, useRemove, useBulkRemove } = useContentAdmin('partners')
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
    itemIds: items.map((p) => String(p.id)),
    itemLabel: 'đối tác',
  })

  const handleDelete = async (p) => {
    try {
      await deleteMut.mutateAsync({ id: p.id })
      notify.success('Đã xoá đối tác.')
    } catch (err) {
      notify.error(err?.message || 'Không xoá được đối tác.')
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
          em="đối tác"
          description="Logo và tên đối tác hiển thị ở dải logo chứng nhận trên trang chủ."
        />
        <Button
          type="button"
          onClick={() => setEditing('new')}
          variant="brand"
          className="rounded-full"
        >
          <Plus className="h-4 w-4" />
          Thêm đối tác
        </Button>
      </div>

      <EditorialSection
        title="Danh sách đối tác"
        meta={`${items.length} đối tác`}
        animationDelay={120}
      >
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy đối tác." />
        ) : items.length === 0 ? (
          <EditorialEmpty
            eyebrow="Mới."
            message="Chưa có đối tác nào. Bấm 'Thêm đối tác' để bắt đầu."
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
              itemLabel="đối tác"
            />
            <EditorialRowList stagger={140} increment={50} scroll="Danh sách đối tác">
              {items.map((p) => (
                <EditorialRow key={p.id}>
                  <div className="flex items-center gap-4">
                    <BulkSelectCheckbox
                      checked={bulk.isSelected(String(p.id))}
                      onCheckedChange={() => bulk.toggle(String(p.id))}
                      label={`Chọn đối tác: ${p.name}`}
                    />
                    <SmartImage
                      src={p.logo}
                      alt={p.name}
                      fallbackInitials={initials(p.name)}
                      w={80}
                      h={80}
                      crop="fill"
                      className="h-10 w-10 shrink-0 rounded object-contain bg-white"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px] font-medium text-slate-900">
                        {p.name}
                      </div>
                      <Badge variant="outline" className="mt-0.5 text-[11px]">
                        {PARTNER_TYPES.find((t) => t.value === p.type)?.label || p.type}
                      </Badge>
                    </div>
                    <div className="flex shrink-0 items-center gap-4">
                      {p.url && (
                        <a
                          href={p.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Mở website"
                          className="text-slate-400 transition hover:text-brand-700"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                      <Button
                        type="button"
                        onClick={() => setEditing(p)}
                        aria-label="Sửa"
                        variant="tinted"
                        size="sm"
                      >
                        <Edit className="h-3.5 w-3.5" />
                        Sửa
                      </Button>
                      <Button
                        type="button"
                        onClick={() => setPendingDelete(p)}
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
            <ListPagination
              pageSize={pageSize}
              onPageSizeChange={setPageSize}
              page={page}
              total={data?.total ?? 0}
              onPageChange={setPage}
              isFetching={isFetching}
            />
          </>
        )}
      </EditorialSection>

      {editing && (
        <PartnerModal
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
        title="Xoá đối tác"
        prompt={pendingDelete ? `Xoá đối tác "${pendingDelete.name}"?` : ''}
        hint="Logo và tên đối tác sẽ biến mất khỏi dải chứng nhận ở trang chủ. Thao tác này không thể hoàn tác."
        confirmLabel="Xoá đối tác"
        pendingLabel="Đang xoá…"
        pending={deleteMut.isPending}
        destructive
      />

      <ConfirmDialog
        open={bulk.confirmOpen}
        onCancel={() => bulk.setConfirmOpen(false)}
        onConfirm={bulk.confirmDelete}
        title={`Xoá ${bulk.count} đối tác`}
        prompt={`Xoá ${bulk.count} đối tác đã chọn?`}
        hint="Logo và tên đối tác sẽ biến mất khỏi dải chứng nhận ở trang chủ. Thao tác này không thể hoàn tác."
        confirmLabel={`Xoá ${bulk.count} đối tác`}
        pendingLabel="Đang xoá…"
        pending={bulk.isPending}
        destructive
      />
    </div>
  )
}

function PartnerModal({ initial, onClose, createMut, updateMut }) {
  const isNew = !initial
  const [form, setForm] = useState(() => ({
    name: initial?.name || '',
    logo: initial?.logo || '',
    imagePublicId: initial?.imagePublicId || '',
    imageName: initial?.imageName || '',
    imageSize: initial?.imageSize || 0,
    imageWidth: initial?.imageWidth || null,
    imageHeight: initial?.imageHeight || null,
    url: initial?.url || '',
    type: initial?.type || 'association',
  }))
  const update = (p) => setForm((f) => ({ ...f, ...p }))
  const busy = createMut.isPending || updateMut.isPending

  const handleImageUpload = (items) => {
    if (items.length > 0) {
      const it = items[0]
      update({
        logo: it.url,
        imagePublicId: it.publicId || '',
        imageName: it.name,
        imageSize: it.size,
        imageWidth: it.width,
        imageHeight: it.height,
      })
    } else {
      update({
        logo: '',
        imagePublicId: '',
        imageName: '',
        imageSize: 0,
        imageWidth: null,
        imageHeight: null,
      })
    }
  }
  const fileUploadValue = form.logo
    ? [
        {
          id: form.imagePublicId || 'existing',
          name: form.imageName || 'Logo',
          url: form.logo,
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
      notify.error('Vui lòng nhập tên đối tác.')
      return
    }
    const body = {
      ...form,
      logo: form.logo?.trim() || null,
      imagePublicId: form.imagePublicId?.trim() || null,
      url: form.url?.trim() || null,
    }
    try {
      if (isNew) await createMut.mutateAsync(body)
      else await updateMut.mutateAsync({ id: initial.id, ...body })
      notify.success(isNew ? 'Đã thêm đối tác.' : 'Đã cập nhật đối tác.')
      onClose()
    } catch (err) {
      notify.error(err?.message || 'Không lưu được đối tác.')
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isNew ? 'Thêm đối tác' : 'Sửa đối tác'}</DialogTitle>
          <DialogDescription>Logo, tên, loại và URL (nếu có).</DialogDescription>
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
            <Label htmlFor="t">Loại</Label>
            <Select value={form.type} onValueChange={(v) => update({ type: v })}>
              <SelectTrigger id="t">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PARTNER_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="u">Website</Label>
            <Input
              id="u"
              type="url"
              value={form.url}
              onChange={(e) => update({ url: e.target.value })}
              maxLength={500}
              placeholder="https://"
            />
          </div>
          <FileUpload
            scope="content"
            scopeId={initial?.id || 'new'}
            kind="image"
            label="Logo"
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
