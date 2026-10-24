import { Edit, ExternalLink, Loader2, Plus, Trash2 } from 'lucide-react'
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
import { FileUpload } from '@/components/ui/file-upload'
import { notify } from '@/components/ui/notify'
import { initials } from '@/core/format/initials'
import { SmartImage } from '@/core/uploads/SmartImage'
import { useContentAdmin } from '@/features/content/data/useContentAdmin'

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
  const { useList, useCreate, useUpdate, useRemove } = useContentAdmin('partners')
  const { data: items = [], isLoading } = useList()
  const createMut = useCreate()
  const updateMut = useUpdate()
  const deleteMut = useRemove()
  const [editing, setEditing] = useState(null)

  const handleDelete = async (p) => {
    if (!window.confirm(`Xoá đối tác "${p.name}"?`)) return
    try {
      await deleteMut.mutateAsync({ id: p.id })
      notify.success('Đã xoá đối tác.')
    } catch (err) {
      notify.error(err?.message || 'Không xoá được đối tác.')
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
        <button
          type="button"
          onClick={() => setEditing('new')}
          className="group inline-flex items-center gap-1.5 border-b border-slate-900 pb-0.5 text-[14px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
        >
          <Plus className="h-4 w-4" />
          Thêm đối tác
        </button>
      </div>

      <EditorialSection
        eyebrow="Một."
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
          <EditorialRowList stagger={140} increment={50} scroll="Danh sách đối tác">
            {items.map((p) => (
              <EditorialRow key={p.id}>
                <div className="flex items-center gap-4">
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
                    <div
                      className="truncate text-[15px] font-medium text-slate-900"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {p.name}
                    </div>
                    <Badge variant="outline" className="mt-0.5 text-[10px]">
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
                    <button
                      type="button"
                      onClick={() => setEditing(p)}
                      aria-label="Sửa"
                      className="group inline-flex items-center gap-1 border-b border-slate-900 pb-0.5 text-[13px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
                    >
                      <Edit className="h-3.5 w-3.5" />
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p)}
                      aria-label="Xoá"
                      className="group inline-flex items-center gap-1 border-b border-rose-300 pb-0.5 text-[13px] font-medium text-rose-600 transition hover:border-rose-600 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Xoá
                    </button>
                  </div>
                </div>
              </EditorialRow>
            ))}
          </EditorialRowList>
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
    ? [{
        id: form.imagePublicId || 'existing',
        name: form.imageName || 'Logo',
        url: form.logo,
        publicId: form.imagePublicId,
        mime: 'image/*',
        size: form.imageSize || 0,
        width: form.imageWidth,
        height: form.imageHeight,
      }]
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
            <Label htmlFor="n">Tên *</Label>
            <Input id="n" value={form.name} onChange={(e) => update({ name: e.target.value })} required maxLength={255} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="t">Loại</Label>
            <Select value={form.type} onValueChange={(v) => update({ type: v })}>
              <SelectTrigger id="t">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PARTNER_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="u">Website</Label>
            <Input id="u" type="url" value={form.url} onChange={(e) => update({ url: e.target.value })} maxLength={500} placeholder="https://" />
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
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Huỷ</Button>
            <Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{isNew ? 'Thêm' : 'Lưu'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}