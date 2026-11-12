import { Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'

/**
 * @file BulkSelectBar — thanh công cụ chọn nhiều + xoá hàng loạt.
 *
 * Hiển thị trên đầu danh sách, luôn thấy (không sticky) để tránh rối layout
 * với các trang có `ScrollView` cuộn ngang.
 *
 * ## VÌ SAO DÙNG `.cbt-surface` THAY VÌ `bg-slate-50`
 *
 * Danh sách bên dưới (`EditorialRowList` / `SortableList`) đều là `.cbt-surface`
 * — nền trắng + hairline ring. Nếu bar dùng nền xám nhạt không có ranh giới,
 * nó trông như bị "dính" vào khối trắng ngay bên dưới. Dùng chung token
 * `.cbt-surface` cho cả hai → hai khối cùng hệ vật liệu, tách bạch bằng
 * khoảng thở (`mb-4`) thay vì bằng độ tương phản màu nền.
 *
 * @example
 *   <BulkSelectBar
 *     selectedCount={count}
 *     totalCount={items.length}
 *     allSelected={allSelected}
 *     someSelected={someSelected}
 *     onToggleAll={toggleAll}
 *     onClear={clear}
 *     onDelete={handleBulkDelete}
 *     itemLabel="bài viết"
 *   />
 */
export function BulkSelectBar({
  selectedCount,
  totalCount,
  allSelected,
  someSelected,
  onToggleAll,
  onClear,
  onDelete,
  itemLabel = 'mục',
  isDeleting = false,
  className,
}) {
  return (
    <div
      className={cn(
        'cbt-surface mb-4 flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3',
        className,
      )}
    >
      <div className="flex cursor-pointer items-center gap-2.5 text-[13px] font-medium text-slate-800">
        <Checkbox
          id="bulk-select-all"
          checked={allSelected}
          indeterminate={someSelected}
          onCheckedChange={onToggleAll}
          aria-label="Chọn tất cả"
        />
        <label htmlFor="bulk-select-all">Chọn tất cả</label>
      </div>

      <span className="text-[13px] tracking-[0.01em] tabular-nums text-slate-500">
        Đã chọn {selectedCount} / {totalCount} {itemLabel}
      </span>

      <div className="ml-auto flex items-center gap-2">
        {selectedCount > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-full"
            onClick={onClear}
          >
            Bỏ chọn
          </Button>
        )}
        <Button
          type="button"
          variant="destructive"
          size="sm"
          className="rounded-full"
          disabled={selectedCount === 0 || isDeleting}
          onClick={onDelete}
        >
          <Trash2 aria-hidden="true" />
          {isDeleting ? 'Đang xoá…' : `Xoá ${selectedCount} ${itemLabel}`}
        </Button>
      </div>
    </div>
  )
}
