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
  Textarea,
} from '@/components/ui'
import { BulkSelectCheckbox } from '@/components/ui/bulk-select-checkbox'
import { FileUpload } from '@/components/ui/file-upload'
import { notify } from '@/components/ui/notify'
import { BulkSelectBar } from '@/features/admin/ui/BulkSelectBar'
import { useBulkDelete } from '@/features/admin/ui/useBulkDelete'
import { useContentAdmin } from '@/features/content/data/useContentAdmin'
import { ListPagination } from '@/features/list-view/ui/ListPagination'

/**
 * @file AdminCoursesMarketingPage — quản lý chương trình điều trị **landing** (marketing).
 *
 * ## Vì sao tách khỏi `AdminCoursesPage`
 *
 * `AdminCoursesPage` quản lý **curriculum mẫu** (`treatment_curricula` với
 * `is_listing = 0`) — thư viện mà bác sĩ clone về khoá của mình.
 *
 * Trang này quản lý **chương trình điều trị landing** (`is_listing = 1`) — nội dung hiển
 * thị trên trang chủ qua `GET /courses`. Cùng bảng DB nhưng khác mục đích,
 * khác bộ field, khác quyền (chỉ admin/supervisor được ghi).
 *
 * ## Contract với BE
 *
 * Ghi qua `useContentAdmin('courses')` → `POST/PUT/DELETE /content-admin/courses`.
 * BE giữ **đúng tên field cũ** (`description`, `duration`, `sessions`,
 * `counselorId`) nên form bên dưới map thẳng, không cần tên lệch.
 */
export function AdminCoursesMarketingPage() {
  const { useList, useCreate, useUpdate, useRemove, useBulkRemove } = useContentAdmin('courses')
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
    itemIds: items.map((c) => String(c.id)),
    itemLabel: 'chương trình',
  })

  const handleDelete = async (course) => {
    try {
      await deleteMut.mutateAsync({ id: course.id })
      notify.success('Đã xoá chương trình điều trị.')
    } catch (err) {
      notify.error(err?.message || 'Không xoá được chương trình điều trị.')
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
          em="chương trình điều trị landing"
          description="Chương trình trị liệu hiển thị trên trang chủ."
        />
        <Button
          type="button"
          onClick={() => setEditing('new')}
          variant="brand"
          className="rounded-full"
        >
          <Plus className="h-4 w-4" />
          Thêm chương trình điều trị
        </Button>
      </div>

      <EditorialSection
        title="Danh sách chương trình điều trị"
        meta={`${items.length} chương trình điều trị`}
        animationDelay={120}
      >
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy chương trình điều trị." />
        ) : items.length === 0 ? (
          <EditorialEmpty
            eyebrow="Mới."
            message="Chưa có chương trình điều trị nào. Bấm 'Thêm chương trình điều trị' để bắt đầu."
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
              itemLabel="chương trình"
            />
            <EditorialRowList stagger={140} increment={50} scroll="Danh sách chương trình điều trị">
              {items.map((c) => (
                <EditorialRow key={c.id}>
                  <div className="flex items-center gap-4">
                    <BulkSelectCheckbox
                      checked={bulk.isSelected(String(c.id))}
                      onCheckedChange={() => bulk.toggle(String(c.id))}
                      label={`Chọn chương trình: ${c.title}`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="truncate text-[15px] font-medium text-slate-900">
                          {c.title}
                        </div>
                        {c.featured && (
                          <Badge variant="warning" className="shrink-0">
                            Nổi bật
                          </Badge>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
                        {c.category && <span>{c.category}</span>}
                        {c.level && <span>{c.level}</span>}
                        {c.duration && <span>{c.duration}</span>}
                        {c.sessions != null && <span>{c.sessions} buổi</span>}
                      </div>
                    </div>
                    <div className="shrink-0 text-[13px] font-medium text-slate-900">
                      {c.price > 0 ? formatPrice(c.price) : 'Miễn phí'}
                    </div>
                    <div className="flex shrink-0 items-center gap-4">
                      <Button
                        type="button"
                        onClick={() => setEditing(c)}
                        aria-label="Sửa"
                        variant="tinted"
                        size="sm"
                      >
                        <Edit className="h-3.5 w-3.5" />
                        Sửa
                      </Button>
                      <Button
                        type="button"
                        onClick={() => setPendingDelete(c)}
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
        <CourseModal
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
        title="Xoá chương trình điều trị"
        prompt={pendingDelete ? `Xoá chương trình điều trị "${pendingDelete.title}"?` : ''}
        hint="Chương trình sẽ biến mất khỏi tab “Chương trình trị liệu” ở trang chủ. Thao tác này không thể hoàn tác."
        confirmLabel="Xoá chương trình"
        pendingLabel="Đang xoá…"
        pending={deleteMut.isPending}
        destructive
      />

      <ConfirmDialog
        open={bulk.confirmOpen}
        onCancel={() => bulk.setConfirmOpen(false)}
        onConfirm={bulk.confirmDelete}
        title={`Xoá ${bulk.count} chương trình`}
        prompt={`Xoá ${bulk.count} chương trình đã chọn?`}
        hint="Các chương trình này sẽ biến mất khỏi tab “Chương trình trị liệu” ở trang chủ. Thao tác này không thể hoàn tác."
        confirmLabel={`Xoá ${bulk.count} chương trình`}
        pendingLabel="Đang xoá…"
        pending={bulk.isPending}
        destructive
      />
    </div>
  )
}

/** Format giá theo chuẩn vi-VN (1.200.000đ). */
function formatPrice(value) {
  return `${Number(value || 0).toLocaleString('vi-VN')}đ`
}

/**
 * Modal tạo/sửa chương trình điều trị landing.
 *
 * `outcomes` nhập dạng text nhiều dòng → tách theo newline → gửi array (BE
 * serialize thành JSON string trong cột `ntext`). Ngược lại khi sửa, BE trả
 * `outcomes` dạng array → join lại bằng newline để prefill textarea.
 */
function CourseModal({ initial, onClose, createMut, updateMut }) {
  const isNew = !initial
  const [form, setForm] = useState({
    title: initial?.title || '',
    subtitle: initial?.subtitle || '',
    description: initial?.description || '',
    image: initial?.image || '',
    imagePublicId: initial?.imagePublicId || '',
    price: initial?.price ?? 0,
    priceLabel: initial?.priceLabel || '',
    originalPrice: initial?.originalPrice || '',
    category: initial?.category || '',
    level: initial?.level || '',
    duration: initial?.duration || '',
    sessions: initial?.sessions ?? '',
    outcomesText: Array.isArray(initial?.outcomes)
      ? initial.outcomes.join('\n')
      : initial?.outcomes || '',
    certificate: Boolean(initial?.certificate),
    featured: Boolean(initial?.featured),
    counselorId: initial?.counselorId || '',
  })
  const update = (p) => setForm((f) => ({ ...f, ...p }))
  const busy = createMut.isPending || updateMut.isPending

  const handleImageUpload = (items) => {
    if (items.length > 0) {
      const it = items[0]
      update({ image: it.url, imagePublicId: it.publicId || '' })
    } else {
      update({ image: '', imagePublicId: '' })
    }
  }

  const fileUploadValue = form.image
    ? [
        {
          id: form.imagePublicId || 'existing',
          name: 'Ảnh chương trình điều trị',
          url: form.image,
          publicId: form.imagePublicId,
          mime: 'image/*',
          size: 0,
        },
      ]
    : []

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) {
      notify.error('Vui lòng nhập tên chương trình điều trị.')
      return
    }
    const outcomes = form.outcomesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)

    const body = {
      title: form.title.trim(),
      subtitle: form.subtitle.trim() || null,
      description: form.description.trim() || null,
      image: form.image.trim() || null,
      imagePublicId: form.imagePublicId.trim() || null,
      price: Number(form.price) || 0,
      priceLabel: form.priceLabel.trim() || null,
      originalPrice: form.originalPrice.trim() || null,
      category: form.category.trim() || null,
      level: form.level.trim() || null,
      duration: form.duration.trim() || null,
      sessions: form.sessions === '' ? null : Number(form.sessions),
      outcomes,
      certificate: Boolean(form.certificate),
      featured: Boolean(form.featured),
      counselorId: form.counselorId.trim() || null,
    }

    try {
      if (isNew) await createMut.mutateAsync(body)
      else await updateMut.mutateAsync({ id: initial.id, ...body })
      notify.success(
        isNew ? 'Đã thêm chương trình điều trị.' : 'Đã cập nhật chương trình điều trị.',
      )
      onClose()
    } catch (err) {
      notify.error(err?.message || 'Không lưu được chương trình điều trị.')
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {isNew ? 'Thêm chương trình điều trị' : 'Sửa chương trình điều trị'}
          </DialogTitle>
          <DialogDescription>
            Nội dung hiển thị trên tab "Chương trình trị liệu" ở trang chủ.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="ct" required>
              Tên chương trình điều trị
            </Label>
            <Input
              id="ct"
              value={form.title}
              onChange={(e) => update({ title: e.target.value })}
              required
              maxLength={500}
              placeholder="VD: CBT Trầm cảm"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cs">Tiêu đề phụ</Label>
            <Input
              id="cs"
              value={form.subtitle}
              onChange={(e) => update({ subtitle: e.target.value })}
              maxLength={500}
              placeholder="VD: Chương trình 8 tuần"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cd">Mô tả</Label>
            <Textarea
              id="cd"
              rows={3}
              value={form.description}
              onChange={(e) => update({ description: e.target.value })}
              maxLength={4000}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cc">Chủ đề</Label>
              <Input
                id="cc"
                value={form.category}
                onChange={(e) => update({ category: e.target.value })}
                maxLength={100}
                placeholder="VD: Trầm cảm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cl">Trình độ</Label>
              <Input
                id="cl"
                value={form.level}
                onChange={(e) => update({ level: e.target.value })}
                maxLength={100}
                placeholder="VD: Cơ bản"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="cdu">Thời lượng</Label>
              <Input
                id="cdu"
                value={form.duration}
                onChange={(e) => update({ duration: e.target.value })}
                maxLength={100}
                placeholder="VD: 8 tuần"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cse">Số buổi</Label>
              <Input
                id="cse"
                type="number"
                min={0}
                max={9999}
                value={form.sessions}
                onChange={(e) => update({ sessions: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cp">Giá (VNĐ)</Label>
              <Input
                id="cp"
                type="number"
                min={0}
                value={form.price}
                onChange={(e) => update({ price: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cpl">Nhãn giá</Label>
              <Input
                id="cpl"
                value={form.priceLabel}
                onChange={(e) => update({ priceLabel: e.target.value })}
                maxLength={100}
                placeholder="VD: 1.200.000đ"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cop">Giá gốc</Label>
              <Input
                id="cop"
                value={form.originalPrice}
                onChange={(e) => update({ originalPrice: e.target.value })}
                maxLength={100}
                placeholder="VD: 1.500.000đ"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="co">Kết quả đạt được (mỗi dòng 1 mục)</Label>
            <Textarea
              id="co"
              rows={4}
              value={form.outcomesText}
              onChange={(e) => update({ outcomesText: e.target.value })}
              placeholder={'Hiểu và áp dụng CBT\nTheo dõi được tiến trình'}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ccn">Chuyên viên phụ trách (id)</Label>
            <Input
              id="ccn"
              value={form.counselorId}
              onChange={(e) => update({ counselorId: e.target.value })}
              maxLength={64}
            />
          </div>

          <FileUpload
            scope="courses"
            scopeId={initial?.id || 'new'}
            kind="image"
            label="Ảnh bìa"
            hint="Ảnh ngang, khuyến nghị 16:9."
            maxSizeMb={5}
            multiple={false}
            value={fileUploadValue}
            onChange={handleImageUpload}
          />

          <div className="flex flex-wrap gap-4 pt-1">
            <div className="inline-flex items-center gap-2">
              <Switch
                id="course-certificate"
                checked={form.certificate}
                onCheckedChange={(v) => update({ certificate: v })}
              />
              <Label
                htmlFor="course-certificate"
                className="text-[13px] font-normal text-slate-700"
              >
                Cấp chứng nhận
              </Label>
            </div>
            <div className="inline-flex items-center gap-2">
              <Switch
                id="course-featured"
                checked={form.featured}
                onCheckedChange={(v) => update({ featured: v })}
              />
              <Label htmlFor="course-featured" className="text-[13px] font-normal text-slate-700">
                Chương trình điều trị nổi bật
              </Label>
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
