import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export function ListPagination({
  page,
  total,
  pageSize = 50,
  onPageChange,
  onPageSizeChange,
  isFetching = false,
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const start = Math.max(1, Math.min(page - 2, pages - 4))
  const visible = [
    ...new Set([
      1,
      ...Array.from({ length: Math.min(5, pages) }, (_, index) => start + index),
      pages,
    ]),
  ]
    .filter((number) => number >= 1 && number <= pages)
    .sort((a, b) => a - b)
  const numbers = visible.flatMap((number, index) =>
    index > 0 && number - visible[index - 1] > 1 ? [`gap-${number}`, number] : [number],
  )
  return (
    <nav
      aria-label="Phân trang danh sách"
      className="mt-4 flex flex-wrap items-center justify-end gap-3 text-sm"
    >
      <span className="text-slate-500">
        Trang {page} / {pages} · {total.toLocaleString('vi-VN')} mục
      </span>
      {onPageSizeChange && (
        <Select
          value={String(pageSize)}
          disabled={isFetching}
          onValueChange={(value) => {
            onPageSizeChange(Number(value))
            onPageChange(1)
          }}
        >
          <SelectTrigger aria-label="Số mục mỗi trang" className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[20, 50, 100, 200].map((size) => (
              <SelectItem key={size} value={String(size)}>
                {size} mục / trang
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <Button variant="outline" disabled={page <= 1 || isFetching} onClick={() => onPageChange(1)}>
        Trang đầu
      </Button>
      {numbers.map((number) =>
        typeof number === 'string' ? (
          <span key={number} aria-hidden="true">
            …
          </span>
        ) : (
          <Button
            key={number}
            variant={number === page ? 'default' : 'outline'}
            aria-label={`Trang ${number}`}
            aria-current={number === page ? 'page' : undefined}
            disabled={isFetching}
            onClick={() => onPageChange(number)}
          >
            {number}
          </Button>
        ),
      )}
      <Button
        variant="outline"
        disabled={page >= pages || isFetching}
        onClick={() => onPageChange(pages)}
      >
        Trang cuối
      </Button>
      <Button
        variant="outline"
        disabled={page <= 1 || isFetching}
        onClick={() => onPageChange(page - 1)}
      >
        Trang trước
      </Button>
      <Button
        variant="outline"
        disabled={page >= pages || isFetching}
        onClick={() => onPageChange(page + 1)}
      >
        Trang sau
      </Button>
    </nav>
  )
}
