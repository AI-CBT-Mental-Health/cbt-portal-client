import { useMemo, useState } from 'react'

import {
  HANDOUT_CATEGORIES,
  HANDOUT_PHASES,
  STATIC_HANDOUTS,
  filterHandouts,
} from '../data/staticHandouts'
import { useCreatePersonalHandoutCopy } from '../data/useHandouts'
import { layoutTables, toWorksheetLayout } from '../domain/handoutCatalog'

import { PersonalCopyEditor } from './PersonalCopyEditor'

import {
  Badge,
  Button,
  Card,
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
import { buildWorksheetSnapshot } from '@/features/curricula/domain/worksheetAssignment'
import { WorksheetForm } from '@/features/curricula/ui/WorksheetForm'
import { ScrollView } from '@/features/list-view/ui/ScrollView'

/** Snapshot limited to one table so each table renders its own form grid. */
function tableSnapshot(handout, table) {
  const columnIds = new Set(table.columns.map((column) => column.id))
  const fields = (handout.fields || []).filter((field) => columnIds.has(field.id))
  return buildWorksheetSnapshot({
    ...handout,
    fields,
    layout: { type: 'table', columns: table.columns, rows: table.rows },
  })
}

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
    const tables = layoutTables(preview.layout)
    const tableFieldIds = new Set(
      tables.flatMap((table) => table.columns.map((column) => column.id)),
    )
    const remainingSnapshot =
      tables.length === 0
        ? buildWorksheetSnapshot(preview)
        : buildWorksheetSnapshot({
            ...preview,
            fields: (preview.fields || []).filter((field) => !tableFieldIds.has(field.id)),
            layout: toWorksheetLayout(null),
          })
    const canCopy = preview.scope === 'global' && (preview.fields || []).length > 0

    return (
      <section aria-label="Xem thử worksheet" className="min-w-0 space-y-4">
        <Button variant="outline" onClick={closePreview}>
          Quay lại kho bài tập
        </Button>
        <h3 className="text-lg font-semibold">{preview.title}</h3>
        <p className="text-sm text-slate-600">{preview.description}</p>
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
          {preview.source && (
            <span className="text-slate-500" aria-label="Nguồn trích dẫn">
              Nguồn: {preview.source}
            </span>
          )}
        </div>

        {tables.map((table) => (
          <div key={table.id} className="min-w-0 space-y-2">
            {tables.length > 1 && <h4 className="text-sm font-semibold">{table.title}</h4>}
            <Table
              containerClassName="max-h-64 overflow-auto"
              aria-label={`Bảng xem trước: ${table.title || preview.title}`}
            >
              <TableHeader>
                <TableRow>
                  {table.rows.length > 0 && <TableHead className="w-40">Bước</TableHead>}
                  {table.columns.map((column) => (
                    <TableHead key={column.id}>{column.label}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {(table.rows.length ? table.rows : [{ id: 'response', label: '' }]).map((row) => (
                  <TableRow key={row.id}>
                    {table.rows.length > 0 && (
                      <TableHead
                        scope="row"
                        className="w-40 whitespace-normal align-top font-medium"
                      >
                        {row.label}
                      </TableHead>
                    )}
                    {table.columns.map((column) => (
                      <TableCell key={column.id} className="text-slate-400">
                        …
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ))}

        {tables.map((table) => {
          const snapshot = tableSnapshot(preview, table)
          if (!snapshot) return null
          return (
            <div key={`form-${table.id}`} className="space-y-2">
              {tables.length > 1 && (
                <h4 className="text-sm font-semibold">Điền thử: {table.title}</h4>
              )}
              <WorksheetForm
                snapshot={snapshot}
                answers={answers}
                onChange={(id, value) => setAnswers((current) => ({ ...current, [id]: value }))}
              />
            </div>
          )
        })}
        {remainingSnapshot && (
          <WorksheetForm
            snapshot={remainingSnapshot}
            answers={answers}
            onChange={(id, value) => setAnswers((current) => ({ ...current, [id]: value }))}
          />
        )}

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setAnswers({})}>
            Xóa nội dung thử
          </Button>
          {onSelect && (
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
              <div className="space-y-2 pr-1">
                {pageItems.map((item) => (
                  <Card
                    key={item.id}
                    className={`min-w-0 space-y-2 p-3 ${selectedId === item.id ? 'border-brand-600 bg-brand-50' : ''}`}
                  >
                    <Button
                      variant="ghost"
                      aria-pressed={selectedId === item.id}
                      className="h-auto w-full justify-start whitespace-normal px-0 py-0 text-left text-sm font-semibold text-slate-900 hover:bg-transparent"
                      onClick={() => onSelect?.(item)}
                    >
                      {item.title}
                    </Button>
                    <p className="text-xs text-slate-600">{item.description}</p>
                    {item.source && (
                      <p className="text-xs text-slate-500" aria-label="Nguồn trích dẫn">
                        Nguồn: {item.source}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline">
                        {HANDOUT_CATEGORIES[item.category] || item.category}
                      </Badge>
                      {item.phase && (
                        <Badge variant="outline">
                          {HANDOUT_PHASES[item.phase] || item.phase}
                        </Badge>
                      )}
                      <Badge variant={item.scope === 'personal' ? 'info' : 'brand'}>
                        {item.scope === 'personal' ? 'Bản cá nhân' : 'Mẫu dùng chung'}
                      </Badge>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setPreview(item)
                        setAnswers({})
                        copyMutation.reset()
                      }}
                      aria-label={`Xem trước / làm thử: ${item.title}`}
                    >
                      Xem trước / làm thử
                    </Button>
                  </Card>
                ))}
                {!pageItems.length && (
                  <p className="py-6 text-sm text-slate-500">
                    Không có bài tập phù hợp với bộ lọc hiện tại.
                  </p>
                )}
              </div>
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
