import { useMemo, useState } from 'react'

import {
  HANDOUT_CATEGORIES,
  HANDOUT_PHASES,
  STATIC_HANDOUTS,
  filterHandouts,
} from '../data/staticHandouts'
import { useCreatePersonalHandoutCopy } from '../data/useHandouts'
import { normalizeCatalogHandout } from '../domain/handoutCatalog'

import { PersonalCopyEditor } from './PersonalCopyEditor'

import {
  Badge,
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { withoutBookPages } from '@/features/curricula/domain/bookDisplay'
import { buildWorksheetSnapshot } from '@/features/curricula/domain/worksheetAssignment'
import { WorksheetForm } from '@/features/curricula/ui/WorksheetForm'
import { ScrollView } from '@/features/list-view/ui/ScrollView'

/**
 * Worksheet catalog list + preview.
 *
 * The list is rendered through `ScrollView` (bounded, keyboard-focusable region)
 * instead of a raw `overflow-y-auto` div. Preview shows the worksheet tables,
 * the citation and the scope, and only uses shared UI primitives.
 *
 * `isLoading` / `error` / `onRetry` let an API-backed caller (see
 * `useHandouts`) surface an explicit state instead of silently rendering an
 * empty catalog.
 */
export function WorksheetLibrary({
  items = STATIC_HANDOUTS,
  selectedId,
  onSelect,
  isLoading = false,
  error = null,
  onRetry,
}) {
  const [filters, setFilters] = useState({ query: '', category: '', source: '', phase: '' })
  const [preview, setPreview] = useState(null)
  const [answers, setAnswers] = useState({})
  const [editorOpen, setEditorOpen] = useState(false)
  const copyMutation = useCreatePersonalHandoutCopy()

  const visible = useMemo(
    () =>
      filterHandouts(items, {
        ...filters,
        category: filters.category === 'all' ? '' : filters.category,
        phase: filters.phase === 'all' ? '' : filters.phase,
      }),
    [items, filters],
  )
  const change = (key, value) => setFilters((current) => ({ ...current, [key]: value }))

  const closePreview = () => {
    setPreview(null)
    setAnswers({})
    setEditorOpen(false)
    copyMutation.reset()
  }

  if (preview) {
    const snapshot = buildWorksheetSnapshot(preview)
    const canCopy = preview.scope === 'global' && (preview.fields || []).length > 0
    // Bản cá nhân từ DB có thể còn số trang in trong tiêu đề/mô tả/nguồn —
    // chuẩn hoá khi hiển thị để kho bài tập không lộ số trang sách.
    const previewTitle = withoutBookPages(preview.title)
    const previewDescription = withoutBookPages(preview.description)
    const previewSource = withoutBookPages(preview.source)

    return (
      <section aria-label="Xem thử worksheet" className="min-w-0 space-y-4">
        <Button variant="outline" onClick={closePreview}>
          Quay lại kho bài tập
        </Button>
        <h3 className="text-lg font-semibold">{previewTitle}</h3>
        {previewDescription && <p className="text-sm text-slate-600">{previewDescription}</p>}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant={preview.scope === 'personal' ? 'info' : 'brand'}>
            {preview.scope === 'personal' ? 'Bản cá nhân' : 'Mẫu dùng chung'}
          </Badge>
          {preview.category && (
            <Badge variant="outline">
              {HANDOUT_CATEGORIES[preview.category] || preview.category}
            </Badge>
          )}
          {preview.phase && (
            <Badge variant="outline">{HANDOUT_PHASES[preview.phase] || preview.phase}</Badge>
          )}
          {previewSource && (
            <span className="text-slate-500" aria-label="Nguồn trích dẫn">
              Nguồn: {previewSource}
            </span>
          )}
        </div>

        {snapshot?.layout ? (
          <WorksheetForm
            snapshot={snapshot}
            answers={answers}
            onChange={(id, value) => setAnswers((current) => ({ ...current, [id]: value }))}
          />
        ) : (
          <p role="alert">Mẫu này chưa có cấu trúc bảng hợp lệ. Vui lòng chọn mẫu từ giáo trình.</p>
        )}

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setAnswers({})}>
            Xóa nội dung thử
          </Button>
          {onSelect && snapshot?.layout && (
            <Button
              onClick={() => {
                onSelect(preview)
                closePreview()
              }}
            >
              Sử dụng bài tập này
            </Button>
          )}
          {canCopy && (
            <Button
              variant="outline"
              disabled={copyMutation.isPending}
              onClick={() => {
                copyMutation.reset()
                setEditorOpen(true)
              }}
            >
              Lưu bản sao cá nhân
            </Button>
          )}
        </div>

        {canCopy && editorOpen && (
          <PersonalCopyEditor
            key={preview.id}
            handout={preview}
            open={editorOpen}
            onOpenChange={(open) => {
              setEditorOpen(open)
              if (!open) copyMutation.reset()
            }}
            isPending={copyMutation.isPending}
            error={copyMutation.error}
            isSuccess={copyMutation.isSuccess}
            onSubmit={(copy) => copyMutation.mutate(copy)}
          />
        )}
      </section>
    )
  }

  return (
    <section aria-label="Kho bài tập CBT" className="min-w-0 space-y-3">
      <Input
        aria-label="Tìm bài tập"
        placeholder="Tìm tên bài tập hoặc kỹ năng…"
        value={filters.query}
        onChange={(event) => change('query', event.target.value)}
      />
      <div className="grid gap-2 sm:grid-cols-2">
        <Filter
          label="Nhóm kỹ năng"
          value={filters.category}
          onChange={(value) => change('category', value)}
          options={HANDOUT_CATEGORIES}
        />
        <Filter
          label="Giai đoạn trị liệu"
          value={filters.phase}
          onChange={(value) => change('phase', value)}
          options={HANDOUT_PHASES}
        />
      </div>

      {error ? (
        <div role="alert" className="space-y-2 rounded-md border border-rose-200 bg-rose-50 p-3">
          <p className="text-sm text-rose-800">Không tải được kho bài tập. Vui lòng thử lại.</p>
          {onRetry && (
            <Button size="sm" variant="outline" onClick={onRetry}>
              Thử lại
            </Button>
          )}
        </div>
      ) : isLoading ? (
        <p role="status" className="text-sm text-slate-500">
          Đang tải kho bài tập…
        </p>
      ) : (
        <>
          <p role="status" className="text-xs text-slate-500">
            {visible.length} bài tập phù hợp
          </p>
          <ScrollView
            label="Danh sách worksheet"
            height="min(60vh, 36rem)"
            items={visible}
            renderPage={(pageItems) => (
              <Table aria-label="Danh sách worksheet dạng bảng">
                <TableHeader>
                  <TableRow>
                    <TableHead>Bài tập</TableHead>
                    <TableHead>Nhóm kỹ năng</TableHead>
                    <TableHead>Giai đoạn</TableHead>
                    <TableHead>Nguồn</TableHead>
                    <TableHead>Phạm vi</TableHead>
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageItems.map((item) => (
                    <TableRow
                      key={item.id}
                      data-state={selectedId === item.id ? 'selected' : undefined}
                      className={selectedId === item.id ? 'bg-brand-50' : undefined}
                    >
                      <TableCell className="min-w-56 align-top">
                        <Button
                          variant="ghost"
                          aria-pressed={selectedId === item.id}
                          className="h-auto w-full justify-start whitespace-normal px-0 py-0 text-left text-sm font-semibold text-slate-900 hover:bg-transparent"
                          onClick={() => {
                            setPreview(normalizeCatalogHandout(item))
                            setAnswers({})
                            copyMutation.reset()
                          }}
                        >
                          {withoutBookPages(item.title)}
                        </Button>
                        {item.description && (
                          <p className="mt-1 text-xs font-normal text-slate-600">
                            {withoutBookPages(item.description)}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="align-top">
                        <Badge variant="outline">
                          {HANDOUT_CATEGORIES[item.category] || item.category}
                        </Badge>
                      </TableCell>
                      <TableCell className="align-top">
                        {item.phase ? (
                          <Badge variant="outline">
                            {HANDOUT_PHASES[item.phase] || item.phase}
                          </Badge>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </TableCell>
                      <TableCell className="min-w-48 align-top text-xs text-slate-500">
                        {item.source ? (
                          <span aria-label="Nguồn trích dẫn">
                            Nguồn: {withoutBookPages(item.source)}
                          </span>
                        ) : (
                          <span className="text-slate-400">Chưa ghi nguồn</span>
                        )}
                      </TableCell>
                      <TableCell className="align-top">
                        <Badge variant={item.scope === 'personal' ? 'info' : 'brand'}>
                          {item.scope === 'personal' ? 'Bản cá nhân' : 'Mẫu dùng chung'}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right align-top">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setPreview(normalizeCatalogHandout(item))
                            setAnswers({})
                            copyMutation.reset()
                          }}
                          aria-label={`Xem trước / làm thử: ${withoutBookPages(item.title)}`}
                        >
                          Xem trước / làm thử
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {!pageItems.length && (
                    <TableRow>
                      <TableCell colSpan={6} className="py-6 text-center text-sm text-slate-500">
                        Không có bài tập phù hợp với bộ lọc hiện tại.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          />
        </>
      )}
    </section>
  )
}

function Filter({ label, value, onChange, options }) {
  return (
    <label className="min-w-0 space-y-1 text-xs font-medium text-slate-600">
      {label}
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label}>
          <SelectValue placeholder="Tất cả" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Tất cả</SelectItem>
          {Object.entries(options).map(([key, text]) => (
            <SelectItem key={key} value={key}>
              {text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  )
}
