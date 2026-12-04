import {
  BookOpen,
  ClipboardList,
  Download,
  FileText,
  Heart,
  MoreVertical,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import { useState } from 'react'

import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  EditorialHero,
  EditorialSection,
} from '@/components/ui'
import { BulkSelectCheckbox } from '@/components/ui/bulk-select-checkbox'
import { notify } from '@/components/ui/notify'
import { BulkSelectBar } from '@/features/admin/ui/BulkSelectBar'
import { useBulkDelete } from '@/features/admin/ui/useBulkDelete'
import { withoutBookPages } from '@/features/curricula/domain/bookDisplay'
import {
  useBulkDeleteHandouts,
  useCreateHandout,
  useDeleteHandout,
  useHandouts,
  useUpdateHandout,
} from '@/features/handouts/data/useHandouts'
import { ConfirmAction } from '@/features/handouts/ui/ConfirmAction'
import { HandoutEditorModal } from '@/features/handouts/ui/HandoutEditorModal'
import { ListPagination } from '@/features/list-view/ui/ListPagination'
import { ScrollView } from '@/features/list-view/ui/ScrollView'
import { useGridColumns } from '@/shared/hooks/useGridColumns'

const CATEGORY_META = {
  foundation: { label: 'Foundation', icon: BookOpen, color: 'bg-brand-100 text-brand-700' },
  thought_record: {
    label: 'Thought Record',
    icon: ClipboardList,
    color: 'bg-purple-100 text-purple-700',
  },
  relaxation: { label: 'Relaxation', icon: Heart, color: 'bg-pink-100 text-pink-700' },
  behavioral: { label: 'Behavioral', icon: Sparkles, color: 'bg-emerald-100 text-emerald-700' },
  safety: { label: 'Safety', icon: Heart, color: 'bg-red-100 text-red-700' },
  psychoeducation: {
    label: 'Psychoeducation',
    icon: BookOpen,
    color: 'bg-amber-100 text-amber-700',
  },
  general: { label: 'Khác', icon: BookOpen, color: 'bg-slate-100 text-slate-700' },
}

/**
 * @file AdminLibraryPage — CRUD handout + quan ly danh muc.
 *
 * Admin la chu so huu thu vien handout: noi DUY NHAT tai lieu handout
 * (`scope='handout'`) duoc tai len. Them/sua/xoa qua 3 mutation
 * `useCreateHandout` / `useUpdateHandout` / `useDeleteHandout`. Modal
 * `HandoutEditorModal` chua form; `ConfirmAction` chan thao tac xoa.
 *
 * Note: Page nay render dang tile grid (KHONG dung `EditorialRow` vi moi
 * handout la 1 card co FileUpload kem theo, chieu cao khac nhau).
 */
export function AdminLibraryPage() {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const { data, isFetching } = useHandouts(page, pageSize)
  const handouts = data?.handouts || []
  const categories = [...new Set(handouts.map((h) => h.category))]

  /**
   * Số cột HIỆU LỰC của grid handout — phải khớp với class grid bên dưới
   * (`md:grid-cols-2 lg:grid-cols-3`).
   *
   * `ScrollView` cần biết số cột để chia trang theo HÀNG (không cắt đôi 1
   * hàng) — nếu không, ranh giới trang rơi giữa hàng → 1 trang vẽ 3 card,
   * trang sau vẽ 2 card dở, và các trang dính sát nhau không có khoảng cách.
   */
  const gridColumns = useGridColumns({ sm: 1, md: 2, lg: 3 })

  const createMut = useCreateHandout()
  const updateMut = useUpdateHandout()
  const deleteMut = useDeleteHandout()

  // `editing` = null => dong modal; = { handout: object | null } => mo modal
  // (null handout = tao moi).
  const [editing, setEditing] = useState(null)
  // `confirmingId` = id handout dang can xac nhan xoa.
  const [confirmingId, setConfirmingId] = useState(null)

  const bulk = useBulkDelete({
    useBulkRemove: useBulkDeleteHandouts,
    itemIds: handouts.map((h) => String(h.id)),
    itemLabel: 'handout',
  })

  const openCreate = () => setEditing({ handout: null })
  const openEdit = (h) => setEditing({ handout: h })
  const closeEditor = () => setEditing(null)

  const handleDelete = async (h) => {
    try {
      await deleteMut.mutateAsync({ id: h.id })
      setConfirmingId(null)
      notify.success('Đã xoá handout khỏi thư viện.')
    } catch (err) {
      notify.error(err?.message || 'Không xoá được handout.')
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow="Tài nguyên"
        title="Thư viện"
        em="handouts"
        description={`${handouts.length} handouts từ Therapist Guide Appendix A.`}
      />

      <div className="ed-rise flex justify-end" style={{ animationDelay: '80ms' }}>
        <Button onClick={openCreate} size="sm">
          <Plus className="mr-1 h-4 w-4" /> Thêm handout
        </Button>
      </div>

      <EditorialSection title="Lưu ý" animationDelay={120}>
        <Alert variant="info">
          <p className="mb-1 font-semibold">Bạn là chủ sở hữu thư viện handout</p>
          <p>
            Tải bản PDF/Word mẫu lên ở đây để tham vấn viên tải về in cho bệnh nhân. Tham vấn viên
            không sửa được bản gốc — muốn tuỳ biến thì clone vào khoá của họ.
          </p>
        </Alert>
      </EditorialSection>

      <EditorialSection title="Danh mục" animationDelay={220}>
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => {
            const meta = CATEGORY_META[cat] || CATEGORY_META.general
            const Icon = meta.icon
            const count = handouts.filter((h) => h.category === cat).length
            return (
              <Badge key={cat} variant="brand" className="gap-1.5 px-3 py-1.5">
                <Icon className="h-3.5 w-3.5" />
                {meta.label}: {count}
              </Badge>
            )
          })}
        </div>
      </EditorialSection>

      <EditorialSection
        title="Danh sách handout"
        meta={`${handouts.length} tài liệu`}
        animationDelay={320}
      >
        <BulkSelectBar
          selectedCount={bulk.count}
          totalCount={handouts.length}
          allSelected={bulk.allSelected}
          someSelected={bulk.someSelected}
          onToggleAll={bulk.toggleAll}
          onClear={bulk.clear}
          onDelete={bulk.openConfirm}
          isDeleting={bulk.isPending}
          itemLabel="handout"
        />
        <ScrollView
          label="Danh sách handout"
          height="min(70vh, 760px)"
          items={handouts}
          columns={gridColumns}
          renderPage={(pageHandouts, _pageIndex, offset) => (
            <div className="grid auto-rows-fr items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
              {pageHandouts.map((h, i) => {
                const meta = CATEGORY_META[h.category] || CATEGORY_META.general
                const Icon = h.format === 'interactive' ? ClipboardList : FileText
                return (
                  <Card
                    key={h.id}
                    className="ed-rise relative flex flex-col gap-3 p-5"
                    style={{ animationDelay: `${340 + (offset + i) * 50}ms` }}
                  >
                    {/* Action menu: chen absolute goc phai tren, khong pha layout card */}
                    <div className="absolute right-2 top-2">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            aria-label={`Thao tác với ${h.title}`}
                          >
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => openEdit(h)}>
                            <Pencil className="mr-2 h-3.5 w-3.5" /> Sửa
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onSelect={() => setConfirmingId(h.id)}
                            className="text-rose-700 focus:text-rose-700"
                          >
                            <Trash2 className="mr-2 h-3.5 w-3.5" /> Xoá
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    {/*
                      Checkbox nằm TRONG flow ở mép trái card, KHÔNG overlay
                      absolute. Trước đây nó absolute ở `left-3 top-3` (12px) in
                      khi icon bắt đầu ở 20px (padding `p-5`) → chồng lấn 8px.

                      Cột checkbox `w-4` + `items-center` → checkbox luôn căn
                      giữa theo icon 40px, không lệch đầu hàng.
                    */}
                    <div className="flex items-center gap-3">
                      <BulkSelectCheckbox
                        checked={bulk.isSelected(String(h.id))}
                        onCheckedChange={() => bulk.toggle(String(h.id))}
                        label={`Chọn handout: ${h.title}`}
                      />
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.color}`}
                        aria-hidden="true"
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      {/*
                        `pr-8` chừa chỗ cho menu ⋮ absolute ở góc trên phải —
                        title không được tràn xuống dưới menu.
                      */}
                      <div className="min-w-0 flex-1 space-y-0.5 pr-8">
                        <CardTitle className="line-clamp-2 text-[14px] font-medium leading-snug text-slate-900">
                          {h.title}
                        </CardTitle>
                        <CardDescription className="text-[11px] text-slate-500">
                          {withoutBookPages(h.source)}
                        </CardDescription>
                      </div>
                    </div>

                    <CardContent className="flex-1 space-y-1 p-0">
                      <div className="flex flex-wrap gap-1">
                        <Badge variant="brand" className="text-[11px]">
                          {meta.label}
                        </Badge>
                        <Badge variant="info" className="text-[11px]">
                          {h.format || 'worksheet'}
                        </Badge>
                        {h.estimatedMinutes && (
                          <Badge variant="success" className="text-[11px]">
                            {h.estimatedMinutes}p
                          </Badge>
                        )}
                      </div>
                      {h.curricula?.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {h.curricula.slice(0, 2).map((c) => (
                            <Badge key={c} variant="brand" className="text-[11px]">
                              📚 {c}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </CardContent>

                    <CardFooter className="p-0">
                      {h.fileUrl ? (
                        <Button asChild variant="tinted" size="sm">
                          <a
                            href={h.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            download={h.fileName || undefined}
                            aria-label={`Tải xuống ${h.fileName || h.title}`}
                          >
                            <Download aria-hidden="true" /> Tải xuống
                          </a>
                        </Button>
                      ) : (
                        <Button
                          variant="tinted"
                          size="sm"
                          onClick={() => openEdit(h)}
                          title="Handout này chưa có tệp — bấm để tải tệp lên"
                        >
                          <Upload aria-hidden="true" /> Tải tệp lên
                        </Button>
                      )}
                    </CardFooter>
                  </Card>
                )
              })}
            </div>
          )}
        />
        <ListPagination
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          page={page}
          total={data?.total ?? handouts.length}
          onPageChange={setPage}
          isFetching={isFetching}
        />
      </EditorialSection>

      {editing && (
        <HandoutEditorModal
          initial={editing.handout}
          onClose={closeEditor}
          onSaved={closeEditor}
          createMut={createMut}
          updateMut={updateMut}
        />
      )}

      {confirmingId &&
        (() => {
          const target = handouts.find((h) => h.id === confirmingId)
          if (!target) return null
          return (
            <ConfirmAction
              open
              onCancel={() => setConfirmingId(null)}
              confirmLabel="Xoá khỏi thư viện"
              pendingLabel="Đang xoá…"
              title="Xoá handout"
              prompt={`Xoá handout "${target.title}" khỏi thư viện?`}
              hint="Bài tập đã giao cho bệnh nhân vẫn giữ nguyên — chỉ xoá mẫu trong thư viện."
              onConfirm={() => handleDelete(target)}
              pending={deleteMut.isPending}
              destructive
            />
          )
        })()}

      <ConfirmAction
        open={bulk.confirmOpen}
        onCancel={() => bulk.setConfirmOpen(false)}
        onConfirm={bulk.confirmDelete}
        confirmLabel={`Xoá ${bulk.count} handout`}
        pendingLabel="Đang xoá…"
        title={`Xoá ${bulk.count} handout`}
        prompt={`Xoá ${bulk.count} handout đã chọn khỏi thư viện?`}
        hint="Bài tập đã giao cho bệnh nhân vẫn giữ nguyên — chỉ xoá mẫu trong thư viện."
        pending={bulk.isPending}
        destructive
      />
    </div>
  )
}
