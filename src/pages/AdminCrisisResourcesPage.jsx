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
  EditorialRowList,
  EditorialSection,
  Input,
  Label,
  Switch,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@/components/ui'
import { BulkSelectCheckbox } from '@/components/ui/bulk-select-checkbox'
import { notify } from '@/components/ui/notify'
import { BulkSelectBar } from '@/features/admin/ui/BulkSelectBar'
import { useBulkDelete } from '@/features/admin/ui/useBulkDelete'
import { useContentAdmin } from '@/features/content/data/useContentAdmin'
import { ListPagination } from '@/features/list-view/ui/ListPagination'

const TYPE_OPTIONS = [
  { value: 'emergency', label: 'Cấp cứu' },
  { value: 'mental-health', label: 'Sức khỏe tâm thần' },
  { value: 'crisis', label: 'Khủng hoảng' },
  { value: 'support', label: 'Hỗ trợ' },
  { value: 'youth', label: 'Thanh thiếu niên' },
  { value: 'women', label: 'Phụ nữ' },
  { value: 'other', label: 'Khác' },
]

/**
 * @file AdminCrisisResourcesPage — editorial redesign (Phase 5B).
 *
 * Quản lý đường dây hỗ trợ hiển thị ở CrisisBanner + trang khủng hoảng.
 */
export function AdminCrisisResourcesPage() {
  const { useList, useCreate, useUpdate, useRemove, useBulkRemove } =
    useContentAdmin('crisis-resources')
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
    itemIds: items.map((r) => String(r.id)),
    itemLabel: 'hotline',
  })

  const handleDelete = async (r) => {
    try {
      await deleteMut.mutateAsync({ id: r.id })
      notify.success('Đã xoá.')
    } catch (err) {
      notify.error(err?.message || 'Không xoá được.')
    } finally {
      setPendingDelete(null)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <EditorialHero
          eyebrow="CMS"
          title="Hotline"
          em="khẩn cấp"
          description="Đường dây hỗ trợ hiển thị ở CrisisBanner + trang khủng hoảng."
        />
        <Button
          type="button"
          onClick={() => setEditing('new')}
          variant="brand"
          className="rounded-full"
        >
          <Plus className="h-4 w-4" />
          Thêm đường dây
        </Button>
      </div>

      <EditorialSection
        title="Danh sách hotline"
        meta={`${items.length} đường dây`}
        animationDelay={120}
      >
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy hotline." />
        ) : items.length === 0 ? (
          <EditorialEmpty
            eyebrow="Mới."
            message="Chưa có hotline nào. Bấm 'Thêm đường dây' để bắt đầu."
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
              itemLabel="hotline"
            />
            <EditorialRowList stagger={140} increment={50} scroll="Danh sách hotline">
              {items.map((r) => (
                <EditorialRow key={r.id}>
                  <div className="flex items-center gap-4">
                    <BulkSelectCheckbox
                      checked={bulk.isSelected(String(r.id))}
                      onCheckedChange={() => bulk.toggle(String(r.id))}
                      label={`Chọn hotline: ${r.name}`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px] font-medium text-slate-900">
                        {r.name}
                      </div>
                      <div
                        className="mt-0.5 font-mono text-[13px] text-brand-700"
                        style={{ fontFamily: 'var(--font-mono, ui-monospace)' }}
                      >
                        {r.phone}
                      </div>
                      {r.description && (
                        <p className="mt-0.5 line-clamp-1 text-[12px] text-slate-500">
                          {r.description}
                        </p>
                      )}
                    </div>
                    <div className="hidden flex-wrap items-center gap-1 sm:flex">
                      <Badge variant="outline" className="text-[11px]">
                        {TYPE_OPTIONS.find((t) => t.value === r.type)?.label || r.type}
                      </Badge>
                      {r.region && (
                        <Badge variant="brand" className="text-[11px]">
                          {r.region}
                        </Badge>
                      )}
                      {r.availability && (
                        <Badge variant="success" className="text-[11px]">
                          {r.availability}
                        </Badge>
                      )}
                      {!r.published && (
                        <Badge variant="warning" className="text-[11px]">
                          Nháp
                        </Badge>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-4">
                      <Button
                        type="button"
                        onClick={() => setEditing(r)}
                        aria-label="Sửa"
                        variant="tinted"
                        size="sm"
                      >
                        <Edit className="h-3.5 w-3.5" />
                        Sửa
                      </Button>
                      <Button
                        type="button"
                        onClick={() => setPendingDelete(r)}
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
        <CrisisModal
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
        title="Xoá đường dây hỗ trợ"
        prompt={pendingDelete ? `Xoá đường dây "${pendingDelete.name}"?` : ''}
        hint="Số điện thoại sẽ biến mất khỏi CrisisBanner và trang khủng hoảng — người đang cần trợ giúp sẽ không thấy số này nữa."
        confirmLabel="Xoá đường dây"
        pendingLabel="Đang xoá…"
        pending={deleteMut.isPending}
        destructive
      />

      <ConfirmDialog
        open={bulk.confirmOpen}
        onCancel={() => bulk.setConfirmOpen(false)}
        onConfirm={bulk.confirmDelete}
        title={`Xoá ${bulk.count} đường dây hỗ trợ`}
        prompt={`Xoá ${bulk.count} đường dây hỗ trợ đã chọn?`}
        hint="Số điện thoại sẽ biến mất khỏi CrisisBanner và trang khủng hoảng — người đang cần trợ giúp sẽ không thấy số này nữa."
        confirmLabel={`Xoá ${bulk.count} đường dây`}
        pendingLabel="Đang xoá…"
        pending={bulk.isPending}
        destructive
      />
    </div>
  )
}

function CrisisModal({ initial, onClose, createMut, updateMut }) {
  const isNew = !initial
  const [form, setForm] = useState({
    name: initial?.name || '',
    phone: initial?.phone || '',
    availability: initial?.availability || '',
    region: initial?.region || '',
    type: initial?.type || 'mental-health',
    description: initial?.description || '',
    languages: Array.isArray(initial?.languages) ? initial.languages.join(', ') : '',
    published: initial?.published ?? true,
  })
  const update = (p) => setForm((f) => ({ ...f, ...p }))
  const busy = createMut.isPending || updateMut.isPending

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.phone.trim()) {
      notify.error('Tên và số điện thoại là bắt buộc.')
      return
    }
    const body = {
      ...form,
      availability: form.availability?.trim() || null,
      region: form.region?.trim() || null,
      description: form.description?.trim() || null,
      languages: form.languages
        ? form.languages
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : null,
    }
    try {
      if (isNew) await createMut.mutateAsync(body)
      else await updateMut.mutateAsync({ id: initial.id, ...body })
      notify.success(isNew ? 'Đã thêm hotline.' : 'Đã cập nhật.')
      onClose()
    } catch (err) {
      notify.error(err?.message || 'Không lưu được.')
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isNew ? 'Thêm hotline' : 'Sửa hotline'}</DialogTitle>
          <DialogDescription>Hiển thị trên CrisisBanner và trang khủng hoảng.</DialogDescription>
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
            <Label htmlFor="p" required>
              Số điện thoại
            </Label>
            <Input
              id="p"
              value={form.phone}
              onChange={(e) => update({ phone: e.target.value })}
              required
              maxLength={64}
              placeholder="115 hoặc 0984 xxx xxx"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="av">Thời gian</Label>
              <Input
                id="av"
                value={form.availability}
                onChange={(e) => update({ availability: e.target.value })}
                maxLength={100}
                placeholder="24/7"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rg">Khu vực</Label>
              <Input
                id="rg"
                value={form.region}
                onChange={(e) => update({ region: e.target.value })}
                maxLength={100}
                placeholder="Toàn quốc"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tp">Loại</Label>
            <Select value={form.type} onValueChange={(v) => update({ type: v })}>
              <SelectTrigger id="tp">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TYPE_OPTIONS.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lng">Ngôn ngữ (phân cách bằng dấu phẩy)</Label>
            <Input
              id="lng"
              value={form.languages}
              onChange={(e) => update({ languages: e.target.value })}
              placeholder="Tiếng Việt, English"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="d">Mô tả</Label>
            <Textarea
              id="d"
              rows={2}
              value={form.description}
              onChange={(e) => update({ description: e.target.value })}
              maxLength={2000}
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="crisis-published" className="text-sm font-normal">
              Đã xuất bản
            </Label>
            <Switch
              id="crisis-published"
              checked={form.published}
              onCheckedChange={(v) => update({ published: v })}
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
