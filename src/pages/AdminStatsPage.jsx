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
} from '@/components/ui'
import { BulkSelectCheckbox } from '@/components/ui/bulk-select-checkbox'
import { notify } from '@/components/ui/notify'
import { BulkSelectBar } from '@/features/admin/ui/BulkSelectBar'
import { useBulkDelete } from '@/features/admin/ui/useBulkDelete'
import { useContentAdmin } from '@/features/content/data/useContentAdmin'
import { ListPagination } from '@/features/list-view/ui/ListPagination'

/**
 * @file AdminStatsPage — editorial redesign (Phase 5B).
 *
 * CRUD các con số hiển thị ở "StatsRow" trên landing.
 */
export function AdminStatsPage() {
  const { useList, useCreate, useUpdate, useRemove, useBulkRemove } =
    useContentAdmin('platform-stats')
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
    itemIds: items.map((s) => String(s.id)),
    itemLabel: 'số liệu',
  })

  const handleDelete = async (s) => {
    try {
      await deleteMut.mutateAsync({ id: s.id })
      notify.success('Đã xoá số liệu.')
    } catch (err) {
      notify.error(err?.message || 'Không xoá được số liệu.')
    } finally {
      setPendingDelete(null)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <EditorialHero
          eyebrow="CMS"
          title="Số liệu"
          em="nền tảng"
          description="Các con số hiển thị ở 'StatsRow' trên landing."
        />
        <Button
          type="button"
          onClick={() => setEditing('new')}
          variant="brand"
          className="rounded-full"
        >
          <Plus className="h-4 w-4" />
          Thêm số liệu
        </Button>
      </div>

      <EditorialSection title="Danh sách số liệu" meta={`${items.length} mục`} animationDelay={120}>
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy số liệu." />
        ) : items.length === 0 ? (
          <EditorialEmpty
            eyebrow="Mới."
            message="Chưa có số liệu nào. Bấm 'Thêm số liệu' để bắt đầu."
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
              itemLabel="số liệu"
            />
            <EditorialRowList stagger={140} increment={50} scroll="Danh sách số liệu">
              {items.map((s) => (
                <EditorialRow key={s.id}>
                  <div className="flex items-center gap-4">
                    <BulkSelectCheckbox
                      checked={bulk.isSelected(String(s.id))}
                      onCheckedChange={() => bulk.toggle(String(s.id))}
                      label={`Chọn số liệu: ${s.label}`}
                    />
                    <Badge variant="brand" className="shrink-0">
                      {s.key}
                    </Badge>
                    <div className="min-w-0 flex-1">
                      <div className="text-[15px] font-medium text-slate-900">{s.label}</div>
                      <div className="mt-0.5 text-[12px] text-slate-500">
                        Value:{' '}
                        <strong className="text-brand-700">
                          {s.value}
                          {s.suffix || ''}
                        </strong>
                        {s.source && <> · Nguồn: {s.source}</>}
                        {s.icon && <> · Icon: {s.icon}</>}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-4">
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
        <StatModal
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
        title="Xoá số liệu"
        prompt={pendingDelete ? `Xoá số liệu "${pendingDelete.label}"?` : ''}
        hint="Con số này sẽ biến mất khỏi dải số liệu ở trang chủ. Thao tác này không thể hoàn tác."
        confirmLabel="Xoá số liệu"
        pendingLabel="Đang xoá…"
        pending={deleteMut.isPending}
        destructive
      />

      <ConfirmDialog
        open={bulk.confirmOpen}
        onCancel={() => bulk.setConfirmOpen(false)}
        onConfirm={bulk.confirmDelete}
        title={`Xoá ${bulk.count} số liệu`}
        prompt={`Xoá ${bulk.count} số liệu đã chọn?`}
        hint="Các con số này sẽ biến mất khỏi dải số liệu ở trang chủ. Thao tác này không thể hoàn tác."
        confirmLabel={`Xoá ${bulk.count} số liệu`}
        pendingLabel="Đang xoá…"
        pending={bulk.isPending}
        destructive
      />
    </div>
  )
}

function StatModal({ initial, onClose, createMut, updateMut }) {
  const isNew = !initial
  const [form, setForm] = useState({
    key: initial?.key || '',
    value: initial?.value ?? 0,
    suffix: initial?.suffix || '',
    label: initial?.label || '',
    source: initial?.source || '',
    icon: initial?.icon || '',
  })
  const update = (p) => setForm((f) => ({ ...f, ...p }))
  const busy = createMut.isPending || updateMut.isPending

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.key.trim() || !form.label.trim()) {
      notify.error('Key và Label là bắt buộc.')
      return
    }
    const body = {
      ...form,
      value: Number(form.value) || 0,
      suffix: form.suffix?.trim() || null,
      source: form.source?.trim() || null,
      icon: form.icon?.trim() || null,
    }
    try {
      if (isNew) await createMut.mutateAsync(body)
      else await updateMut.mutateAsync({ id: initial.id, ...body })
      notify.success(isNew ? 'Đã thêm số liệu.' : 'Đã cập nhật.')
      onClose()
    } catch (err) {
      notify.error(err?.message || 'Không lưu được.')
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isNew ? 'Thêm số liệu' : 'Sửa số liệu'}</DialogTitle>
          <DialogDescription>Key là mã định danh không dấu, dùng để tra cứu.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="k" required>
              Key (vd: therapists, sessions, satisfaction)
            </Label>
            <Input
              id="k"
              value={form.key}
              onChange={(e) => update({ key: e.target.value })}
              required
              maxLength={64}
              disabled={!isNew}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lbl" required>
              Label (vd: &quot;Tham vấn viên&quot;)
            </Label>
            <Input
              id="lbl"
              value={form.label}
              onChange={(e) => update({ label: e.target.value })}
              required
              maxLength={255}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="v">Giá trị</Label>
              <Input
                id="v"
                type="number"
                value={form.value}
                onChange={(e) => update({ value: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sf">Hậu tố (vd: %, +, K)</Label>
              <Input
                id="sf"
                value={form.suffix}
                onChange={(e) => update({ suffix: e.target.value })}
                maxLength={20}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="ic">Icon (lucide-react name)</Label>
              <Input
                id="ic"
                value={form.icon}
                onChange={(e) => update({ icon: e.target.value })}
                placeholder="Users, Heart, Award, ..."
                maxLength={100}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="sr">Nguồn (vd: "Theo khảo sát 2024")</Label>
              <Input
                id="sr"
                value={form.source}
                onChange={(e) => update({ source: e.target.value })}
                maxLength={255}
              />
            </div>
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
