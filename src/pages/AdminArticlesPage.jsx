import { Edit, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'

import {
  Badge,
  Button,
  ConfirmDialog,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
} from '@/components/ui'
import { BulkSelectCheckbox } from '@/components/ui/bulk-select-checkbox'
import { notify } from '@/components/ui/notify'
import { initials } from '@/core/format/initials'
import { SmartImage } from '@/core/uploads/SmartImage'
import { BulkSelectBar } from '@/features/admin/ui/BulkSelectBar'
import { useBulkDelete } from '@/features/admin/ui/useBulkDelete'
import {
  useAllArticles,
  useBulkDeleteArticles,
  useCreateArticle,
  useDeleteArticle,
  useUpdateArticle,
} from '@/features/articles/data/useArticles'
import { ArticleEditorModal } from '@/features/articles/ui/ArticleEditorModal'
import { useCounselors } from '@/features/counselors/data/useCounselors'
import { ListPagination } from '@/features/list-view/ui/ListPagination'

/**
 * @file AdminArticlesPage — editorial redesign (Phase 5B).
 *
 * Trang CRUD bài viết — dùng cho admin/supervisor.
 *
 * Thay đổi:
 *  - cbt-section-heading + Plus button riêng → EditorialHero với CTA inline-link.
 *  - List trong Card với border rounded-lg + hover shadow → EditorialRowList divide-y.
 *  - Badge status pill → chip inline editorial.
 *  - Edit/Trash button variant="ghost" → underline inline-link (đồng bộ).
 *
 * Flow: list → click Sửa / Tạo → mở modal với form đầy đủ.
 */
export function AdminArticlesPage() {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const { data, isLoading, isFetching } = useAllArticles(page, pageSize)
  const articles = useMemo(() => data?.items ?? [], [data])
  const createMut = useCreateArticle()
  const updateMut = useUpdateArticle()
  const deleteMut = useDeleteArticle()

  const { data: counselorsData } = useCounselors()

  const [editing, setEditing] = useState(null) // null | 'new' | article
  const [pendingDelete, setPendingDelete] = useState(null)

  const bulk = useBulkDelete({
    useBulkRemove: useBulkDeleteArticles,
    itemIds: articles.map((a) => String(a.id)),
    itemLabel: 'bài viết',
  })

  const counselorAuthors = useMemo(
    () => [...new Set((counselorsData?.counselors || []).map((c) => c.fullName).filter(Boolean))],
    [counselorsData],
  )
  const knownAuthors = useMemo(
    () => [...new Set(articles.map((a) => a.author).filter(Boolean))],
    [articles],
  )
  // Slugs owned by other articles — the editor disables them to avoid collisions.
  const takenSlugs = useMemo(
    () => articles.filter((a) => a.slug && a.id !== editing?.id).map((a) => a.slug),
    [articles, editing],
  )

  const handleDelete = async (a) => {
    try {
      await deleteMut.mutateAsync({ id: a.id })
      notify.success('Đã xoá bài viết.')
    } catch (err) {
      notify.error(err?.message || 'Không xoá được bài viết.')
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
          em="bài viết"
          description="Tạo, sửa, xuất bản các bài viết trong thư viện."
        />
        <Button
          type="button"
          onClick={() => setEditing('new')}
          variant="brand"
          className="rounded-full"
        >
          <Plus className="h-4 w-4" />
          Tạo bài viết
        </Button>
      </div>

      <EditorialSection
        title="Danh sách bài viết"
        meta={`${articles.length} bài`}
        animationDelay={120}
      >
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy bài viết." />
        ) : articles.length === 0 ? (
          <EditorialEmpty
            eyebrow="Mới."
            message="Chưa có bài viết nào. Bấm 'Tạo bài viết' để thêm."
          />
        ) : (
          <>
            <BulkSelectBar
              selectedCount={bulk.count}
              totalCount={articles.length}
              allSelected={bulk.allSelected}
              someSelected={bulk.someSelected}
              onToggleAll={bulk.toggleAll}
              onClear={bulk.clear}
              onDelete={bulk.openConfirm}
              isDeleting={bulk.isPending}
              itemLabel="bài viết"
            />
            <EditorialRowList stagger={140} increment={50} scroll="Danh sách bài viết">
              {articles.map((a) => (
                <EditorialRow key={a.id}>
                  <div className="flex items-center gap-4">
                    <BulkSelectCheckbox
                      checked={bulk.isSelected(String(a.id))}
                      onCheckedChange={() => bulk.toggle(String(a.id))}
                      label={`Chọn bài viết: ${a.title}`}
                    />
                    <SmartImage
                      src={a.image}
                      alt=""
                      fallbackInitials={initials(a.title)}
                      w={100}
                      h={100}
                      crop="fill"
                      className="h-12 w-12 shrink-0 rounded-md object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px] font-medium text-slate-900">
                        {a.title}
                      </div>
                      <div className="mt-0.5 text-[12px] text-slate-500">
                        {a.author || '—'} · {a.category} · {a.readTime} phút
                      </div>
                    </div>
                    <Badge
                      variant={a.published ? 'success' : 'warning'}
                      className="shrink-0 text-[11px]"
                    >
                      {a.published ? 'Đã xuất bản' : 'Bản nháp'}
                    </Badge>
                    <div className="flex shrink-0 items-center gap-4">
                      <Button
                        type="button"
                        onClick={() => setEditing(a)}
                        aria-label="Sửa"
                        variant="tinted"
                        size="sm"
                      >
                        <Edit className="h-3.5 w-3.5" />
                        Sửa
                      </Button>
                      <Button
                        type="button"
                        onClick={() => setPendingDelete(a)}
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
        <ArticleEditorModal
          key={editing === 'new' ? 'new' : editing.id}
          initial={editing === 'new' ? null : editing}
          counselorAuthors={counselorAuthors}
          knownAuthors={knownAuthors}
          takenSlugs={takenSlugs}
          onClose={() => setEditing(null)}
          onSaved={() => setEditing(null)}
          createMut={createMut}
          updateMut={updateMut}
        />
      )}

      <ConfirmDialog
        open={!!pendingDelete}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => handleDelete(pendingDelete)}
        title="Xoá bài viết"
        prompt={pendingDelete ? `Xoá bài viết "${pendingDelete.title}"?` : ''}
        hint="Bài viết sẽ bị ẩn khỏi trang công khai và thư viện bài đọc. Thao tác này không thể hoàn tác."
        confirmLabel="Xoá bài viết"
        pendingLabel="Đang xoá…"
        pending={deleteMut.isPending}
        destructive
      />

      <ConfirmDialog
        open={bulk.confirmOpen}
        onCancel={() => bulk.setConfirmOpen(false)}
        onConfirm={bulk.confirmDelete}
        title={`Xoá ${bulk.count} bài viết`}
        prompt={`Xoá ${bulk.count} bài viết đã chọn?`}
        hint="Các bài viết này sẽ bị ẩn khỏi trang công khai và thư viện bài đọc. Thao tác này không thể hoàn tác."
        confirmLabel={`Xoá ${bulk.count} bài viết`}
        pendingLabel="Đang xoá…"
        pending={bulk.isPending}
        destructive
      />
    </div>
  )
}
