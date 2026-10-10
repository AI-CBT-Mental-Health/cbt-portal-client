import { Edit, ExternalLink, Loader2, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'

import {
  Badge,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
} from '@/components/ui'
import { FileUpload } from '@/components/ui/file-upload'
import { SmartImage } from '@/core/uploads/SmartImage'
import { initials } from '@/core/format/initials'
import { notify } from '@/components/ui/notify'
import { useContentAdmin } from '@/features/content/data/useContentAdmin'

const PARTNER_TYPES = [
  { value: 'government', label: 'Chính phủ' },
  { value: 'international', label: 'Quốc tế' },
  { value: 'academic', label: 'Học thuật' },
  { value: 'association', label: 'Hiệp hội' },
]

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
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="cbt-section-heading flex-1" data-divider="true">
          <h6>CMS</h6>
          <h4>Quản lý <em>đối tác</em></h4>
          <p>Logo và tên đối tác hiển thị trong "TrustBadges".</p>
        </div>
        <Button onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4" /> Thêm đối tác
        </Button>
      </div>

      <Card>
        <CardContent className="p-6">
          {isLoading ? (
            <p className="flex items-center gap-2 text-sm text-[var(--color-muted)]">
              <Loader2 className="h-4 w-4 animate-spin" /> Đang tải...
            </p>
          ) : items.length === 0 ? (
            <p className="text-center text-sm text-[var(--color-muted)]">Chưa có đối tác nào.</p>
          ) : (
            <div className="cbt-stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((p) => (
                <div
                  key={p.id}
                  className="group flex items-center gap-3 rounded-lg border border-[var(--color-border)] p-3 transition-all hover:border-brand-300 hover:shadow-sm"
                >
                  <SmartImage
                    src={p.logo}
                    alt={p.name}
                    fallbackInitials={initials(p.name)}
                    w={80}
                    h={80}
                    crop="fill"
                    className="h-12 w-12 shrink-0 rounded object-contain bg-white"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-semibold">{p.name}</h3>
                    <Badge variant="outline" className="mt-1 text-[10px]">
                      {PARTNER_TYPES.find((t) => t.value === p.type)?.label || p.type}
                    </Badge>
                  </div>
                  {p.url && (
                    <a href={p.url} target="_blank" rel="noopener noreferrer" className="text-brand-600 hover:text-brand-700">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                  <Button variant="ghost" size="icon" onClick={() => setEditing(p)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(p)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {editing && (
        <PartnerModal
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
  const [form, setForm] = useState({
    name: initial?.name || '',
    logo: initial?.logo || '',
    imagePublicId: initial?.imagePublicId || '',
    url: initial?.url || '',
    type: initial?.type || 'association',
  })
  useEffect(() => {
    if (initial) {
      setForm({
        name: initial.name || '',
        logo: initial.logo || '',
        imagePublicId: initial.imagePublicId || '',
        url: initial.url || '',
        type: initial.type || 'association',
      })
    }
  }, [initial?.id])
  const update = (p) => setForm((f) => ({ ...f, ...p }))
  const busy = createMut.isPending || updateMut.isPending

  const handleImageUpload = (items) => {
    if (items.length > 0) {
      const it = items[0]
      update({ logo: it.url, imagePublicId: it.publicId || '' })
    } else {
      update({ logo: '', imagePublicId: '' })
    }
  }
  const fileUploadValue = form.logo
    ? [{ id: form.imagePublicId || 'existing', name: 'Logo', url: form.logo, publicId: form.imagePublicId, mime: 'image/*', size: 0 }]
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
            <select
              id="t"
              value={form.type}
              onChange={(e) => update({ type: e.target.value })}
              className="flex h-10 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm"
            >
              {PARTNER_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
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
            hint="Ảnh vuông hoặc ngang, nền trong suốt nếu có thể."
            maxSizeMb={5}
            multiple={false}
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
