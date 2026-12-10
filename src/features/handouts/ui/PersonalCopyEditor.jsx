import { useState } from 'react'

import { layoutTables } from '../domain/handoutCatalog'

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Textarea,
} from '@/components/ui'


/**
 * @file Personal copy editor for a catalog worksheet.
 *
 * The counselor can rename the copy, adjust its description and tweak the
 * table structure (column labels, add/remove rows) before the copy is POSTed
 * to `/handout-catalog`. Field ids never change, so the layout keeps pointing
 * at fields that exist in `handout.fields`.
 */

function draftFrom(handout) {
  const tables = layoutTables(handout?.layout).map((table) => ({
    id: table.id,
    title: table.title,
    columns: table.columns.map(({ id, label }) => ({ id, label })),
    rows: table.rows.map((row) => ({ id: row.id, label: row.label })),
  }))
  return {
    title: handout?.title ?? '',
    description: handout?.description ?? '',
    tables,
    fields: (handout?.fields ?? []).map((field) => ({ ...field })),
  }
}

/** Modern table layout referencing the existing field ids (cells follow columns). */
function buildLayout(tables) {
  if (!tables.length) return null
  return {
    type: 'table',
    tables: tables.map((table) => ({
      id: table.id,
      title: table.title,
      columns: table.columns.map(({ id, label }) => ({ id, label })),
      rows: table.rows.map((row) => ({
        id: row.id,
        label: row.label,
        cells: table.columns.map((column) => column.id),
      })),
    })),
  }
}

export function PersonalCopyEditor({
  handout,
  open,
  onOpenChange,
  onSubmit,
  isPending = false,
  error = null,
  isSuccess = false,
}) {
  // Mounted only while the dialog is open (caller keys it by handout id), so
  // the initial draft is always the handout being edited.
  const [draft, setDraft] = useState(() => draftFrom(handout))

  const updateTable = (tableIndex, updater) =>
    setDraft((current) => ({
      ...current,
      tables: current.tables.map((table, index) =>
        index === tableIndex ? updater(table) : table,
      ),
    }))

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!handout) return
    const columnLabels = new Map()
    for (const table of draft.tables) {
      for (const column of table.columns) columnLabels.set(column.id, column.label)
    }
    const fields = draft.fields.map((field) =>
      columnLabels.has(field.id) ? { ...field, label: columnLabels.get(field.id) } : field,
    )
    onSubmit({
      ...handout,
      title: draft.title.trim(),
      description: draft.description.trim(),
      fields,
      layout: buildLayout(draft.tables) ?? handout.layout ?? null,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Sửa bản sao cá nhân</DialogTitle>
          <DialogDescription>
            Điều chỉnh tiêu đề, mô tả và cấu trúc bảng trước khi lưu vào thư viện cá nhân.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1.5">
            <Label htmlFor="copy-title" required>
              Tiêu đề
            </Label>
            <Input
              id="copy-title"
              value={draft.title}
              required
              maxLength={500}
              onChange={(event) =>
                setDraft((current) => ({ ...current, title: event.target.value }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="copy-description">Mô tả</Label>
            <Textarea
              id="copy-description"
              value={draft.description}
              maxLength={2000}
              onChange={(event) =>
                setDraft((current) => ({ ...current, description: event.target.value }))
              }
            />
          </div>

          {draft.tables.length > 0 ? (
            draft.tables.map((table, tableIndex) => (
              <fieldset key={table.id} className="space-y-3 rounded-lg border p-3">
                <legend className="px-1 text-sm font-semibold">
                  {table.title || `Bảng ${tableIndex + 1}`} — cấu trúc
                </legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {table.columns.map((column, columnIndex) => (
                    <div key={column.id} className="space-y-1">
                      <Label htmlFor={`copy-column-${tableIndex}-${columnIndex}`}>
                        Tên cột {columnIndex + 1}
                      </Label>
                      <Input
                        id={`copy-column-${tableIndex}-${columnIndex}`}
                        value={column.label}
                        maxLength={500}
                        onChange={(event) =>
                          updateTable(tableIndex, (current) => ({
                            ...current,
                            columns: current.columns.map((item, index) =>
                              index === columnIndex
                                ? { ...item, label: event.target.value }
                                : item,
                            ),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
                <div className="space-y-2">
                  {table.rows.map((row, rowIndex) => (
                    <div key={row.id} className="flex items-end gap-2">
                      <div className="min-w-0 flex-1 space-y-1">
                        <Label htmlFor={`copy-row-${tableIndex}-${rowIndex}`}>
                          Tên dòng {rowIndex + 1}
                        </Label>
                        <Input
                          id={`copy-row-${tableIndex}-${rowIndex}`}
                          value={row.label}
                          maxLength={500}
                          onChange={(event) =>
                            updateTable(tableIndex, (current) => ({
                              ...current,
                              rows: current.rows.map((item, index) =>
                                index === rowIndex
                                  ? { ...item, label: event.target.value }
                                  : item,
                              ),
                            }))
                          }
                        />
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          updateTable(tableIndex, (current) => ({
                            ...current,
                            rows: current.rows.filter((_item, index) => index !== rowIndex),
                          }))
                        }
                      >
                        Xoá dòng
                      </Button>
                    </div>
                  ))}
                  <Button
                    type="button"
                    size="sm"
                    variant="tinted"
                    onClick={() =>
                      updateTable(tableIndex, (current) => ({
                        ...current,
                        rows: [
                          ...current.rows,
                          {
                            id: `row-${current.rows.length + 1}-${Date.now()}`,
                            label: `Dòng ${current.rows.length + 1}`,
                          },
                        ],
                      }))
                    }
                  >
                    Thêm dòng
                  </Button>
                </div>
              </fieldset>
            ))
          ) : (
            <fieldset className="space-y-2 rounded-lg border p-3">
              <legend className="px-1 text-sm font-semibold">Cấu trúc trường</legend>
              {draft.fields.map((field, index) => (
                <div key={field.id} className="flex items-end gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <Label htmlFor={`copy-field-${index}`}>Tên trường {index + 1}</Label>
                    <Input
                      id={`copy-field-${index}`}
                      value={field.label}
                      maxLength={500}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          fields: current.fields.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, label: event.target.value }
                              : item,
                          ),
                        }))
                      }
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setDraft((current) => ({
                        ...current,
                        fields: current.fields.filter((_item, itemIndex) => itemIndex !== index),
                      }))
                    }
                  >
                    Xoá trường
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                size="sm"
                variant="tinted"
                onClick={() =>
                  setDraft((current) => ({
                    ...current,
                    fields: [
                      ...current.fields,
                      {
                        id: `field-${current.fields.length + 1}-${Date.now()}`,
                        label: `Trường ${current.fields.length + 1}`,
                        type: 'textarea',
                      },
                    ],
                  }))
                }
              >
                Thêm trường
              </Button>
            </fieldset>
          )}

          {error && (
            <p role="alert" className="text-sm text-rose-700">
              Không thể lưu bản sao. Vui lòng thử lại.
            </p>
          )}
          {isSuccess && (
            <p role="status" className="text-sm text-emerald-700">
              Đã lưu bản sao vào thư viện cá nhân.
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Huỷ
            </Button>
            <Button type="submit" disabled={isPending || !draft.title.trim()}>
              {isPending ? 'Đang lưu…' : 'Lưu bản sao'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
