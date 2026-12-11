import { Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'

import {
  cellFieldId,
  cellStyleAt,
  cellText,
  normalizeWorksheetTables,
} from '../domain/worksheetCell'
import { cellStyleToCss } from '../domain/worksheetCellStyle'
import { MAX_TABLE_COLUMNS, MAX_TABLE_ROWS } from '../domain/worksheetStructure'

import { CellFormatToolbar } from './CellFormatToolbar'

import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@/components/ui'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

/**
 * Ô nhập nằm **bên trong** ô của bảng — không nhãn phía trên, không gợi ý lặp
 * lại: bảng phải đọc như tờ bài tập in trên giấy, mỗi ô là một ô điền. Nhãn
 * của ô chuyển thành `aria-label` để trình đọc màn hình vẫn đọc đúng tên ô.
 */
const CELL_CONTROL_CLASS =
  'min-h-10 w-full rounded-none border-0 bg-transparent px-2 py-1.5 text-sm shadow-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600'
const CELL_TEXTAREA_CLASS = `${CELL_CONTROL_CLASS} min-h-16 resize-y`
/** Ô sửa nhãn cột/dòng — gọn, không viền, nằm ngay trong ô tiêu đề của bảng. */
const STRUCTURE_INPUT_CLASS =
  'h-8 min-w-24 border-0 bg-transparent px-1.5 text-xs font-semibold text-slate-700 shadow-none hover:bg-white/70 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600'

/**
 * @file Bảng worksheet của giáo trình — dạng lưới điền được.
 *
 * `cells[i]` của mỗi dòng là một trong ba dạng:
 *  - id field (chuỗi) → ô nhập,
 *  - `{ text }` → chữ in sẵn của sách, không nhập,
 *  - `null` → ô trống.
 *
 * Component chỉ **hiển thị** cấu trúc nhận từ `snapshot.layout`. Khi truyền
 * `structure`, bảng tự mở công cụ sửa cấu trúc **ngay trên bảng** (kiểu bảng
 * tính): nhãn cột sửa tại chỗ, nút xoá cột trong ô tiêu đề, nút xoá dòng ở
 * cuối dòng, và "Thêm cột"/"Thêm dòng" nằm trong chính hàng tiêu đề / chân
 * bảng. Không còn panel nút rời bên dưới bảng.
 *
 * @typedef {object} WorksheetStructureHandlers
 * @property {(tableId: string) => void} addRow
 * @property {(tableId: string) => void} addColumn
 * @property {(tableId: string, rowId: string) => void} removeRow
 * @property {(tableId: string, columnId: string) => void} removeColumn
 * @property {(tableId: string, columnId: string, label: string) => void} renameColumn
 * @property {(tableId: string, rowId: string, label: string) => void} renameRow
 * @property {Set<string>} [tableIds] — chỉ những bảng này mới sửa được; bỏ
 *   trống thì mọi bảng đều sửa được.
 *
 * @param {boolean} [props.inputsReadOnly] — ô trả lời hiển thị tĩnh nhưng
 *   **cấu trúc bảng vẫn sửa được**; dùng cho bản xem trước lúc soạn bài, nơi
 *   không có state để lưu câu trả lời.
 */

export function WorksheetForm({
  snapshot,
  answers,
  onChange,
  readOnly = false,
  structure = null,
  inputsReadOnly = false,
}) {
  const [activeCell, setActiveCell] = useState(null)
  const fields = snapshot?.fields
  const fieldById = useMemo(
    () => new Map((fields ?? []).map((field) => [field.id, field])),
    [fields],
  )
  const tables = useMemo(() => normalizeWorksheetTables(snapshot?.layout), [snapshot?.layout])

  if (!fields?.length) return null

  // Sửa cấu trúc chỉ có nghĩa khi có handler và không ở chế độ chỉ xem.
  const structureEnabled = Boolean(structure) && !readOnly
  // Ô trả lời tĩnh khi chỉ xem, hoặc khi đây là bản xem trước lúc soạn bài
  // (không có state để lưu câu trả lời nên không nhận gõ).
  const inputsLocked = readOnly || inputsReadOnly

  const renderField = (field, id) => (
    <Field
      key={id}
      id={id}
      field={field}
      value={answers?.[field.id] ?? ''}
      onChange={onChange}
      readOnly={inputsLocked}
    />
  )

  if (!tables.length) {
    return (
      <div className="min-w-0 space-y-5">
        {fields.map((field) => renderField(field, `worksheet-field-${field.id}`))}
      </div>
    )
  }

  const rendered = new Set(
    tables.flatMap((table) => {
      const rows = table.rows.length
        ? table.rows
        : [{ id: 'response', label: '', cells: table.columns.map((column) => column.id) }]
      return rows.flatMap((row) =>
        (Array.isArray(row.cells) ? row.cells : []).map(cellFieldId).filter(Boolean),
      )
    }),
  )

  const tableSections = tables.map((table) => {
    const columns = table.columns
    // Bảng không có dòng: vẫn phải có ô nhập cho từng cột, nếu không field
    // biến mất khỏi form (backend cho phép `rows: []`).
    const rows = table.rows.length
      ? table.rows
      : [{ id: 'response', label: '', cells: columns.map((column) => column.id) }]
    // Nhãn nằm ở cột đầu (bảng thời gian, bảng bước của sách) → in thẳng nhãn
    // vào ô đầu; ngược lại nhãn là một cột riêng bên trái.
    const inlineRowLabels =
      table.rows.length > 0 && table.rows.every((row) => row.cells?.[0] == null)
    const labelledRows = !inlineRowLabels && rows.some((row) => Boolean(row.label))
    const tableLabel = table.title || `Bảng ${table.id}`
    // Từng bảng tự quyết định có mở công cụ sửa hay không (bảng chữ in sẵn của
    // sách không có ô nhập → không cho thêm/xoá dòng–cột).
    const editable = structureEnabled && (!structure.tableIds || structure.tableIds.has(table.id))
    // Nội dung và định dạng của ô thì sửa được ở **mọi** bảng: bảng in sẵn của
    // sách vẫn có chữ tham vấn viên muốn đổi (nhãn, câu hỏi), chỉ là không thêm
    // hay xoá dòng–cột để khỏi phá hình in.
    const cellEditable = structureEnabled
    const hasHeader = labelledRows || columns.some((column) => column.label) || editable

    return (
      <section
        key={table.id}
        aria-label={table.title || `Bảng ${table.id}`}
        className="min-w-0 space-y-2"
      >
        {table.title && (
          <h4 className="whitespace-normal text-sm font-semibold text-slate-900">{table.title}</h4>
        )}
        {structureEnabled && activeCell?.tableId === table.id && (
          <CellFormatToolbar
            style={cellStyleAt(snapshot, activeCell)}
            cellLabel={`${describeCell(activeCell, columns, rows)} của ${tableLabel}`}
            onChange={(patch) =>
              structure.setCellStyle(table.id, activeCell.rowId, activeCell.columnIndex, patch)
            }
          />
        )}
        <Table
          aria-label={`Bảng xem trước: ${table.title || snapshot.title}`}
          containerClassName="rounded-md border border-slate-200"
          className="border-collapse [&_td]:border [&_td]:border-slate-200 [&_th]:border [&_th]:border-slate-200"
        >
          {hasHeader && (
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {labelledRows && (
                  <TableHead scope="col" className="w-32 bg-slate-50/70 text-xs">
                    Mục
                  </TableHead>
                )}
                {columns.map((column, columnIndex) => (
                  <TableHead
                    key={column.id || `column-${columnIndex}`}
                    scope="col"
                    className="bg-slate-50/70 align-bottom text-xs leading-snug"
                  >
                    {editable ? (
                      <div className="flex items-center gap-1">
                        <Input
                          aria-label={`Tên cột ${columnIndex + 1} của ${tableLabel}`}
                          value={column.label ?? ''}
                          maxLength={100}
                          className={STRUCTURE_INPUT_CLASS}
                          onChange={(event) =>
                            structure.renameColumn(table.id, column.id, event.target.value)
                          }
                        />
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          aria-label={`Xoá cột ${columnIndex + 1} của ${tableLabel}`}
                          disabled={columns.length <= 1}
                          onClick={() => structure.removeColumn(table.id, column.id)}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    ) : (
                      column.label || <span className="sr-only">Cột {columnIndex + 1}</span>
                    )}
                  </TableHead>
                ))}
                {editable && (
                  <TableHead scope="col" className="w-12 bg-slate-50/70 p-1">
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Thêm cột vào ${tableLabel}`}
                      title="Thêm cột"
                      disabled={columns.length >= MAX_TABLE_COLUMNS}
                      onClick={() => structure.addColumn(table.id)}
                    >
                      <Plus size={16} />
                    </Button>
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
          )}
          <TableBody>
            {rows.map((row, rowIndex) => (
              <TableRow key={row.id} className="hover:bg-transparent">
                {labelledRows && (
                  <TableHead
                    scope="row"
                    className="w-32 bg-slate-50/40 align-top text-xs font-medium text-slate-700"
                  >
                    {editable && table.rows.length > 0 ? (
                      <Input
                        aria-label={`Nhãn dòng ${rowIndex + 1} của ${tableLabel}`}
                        value={row.label ?? ''}
                        maxLength={100}
                        className={STRUCTURE_INPUT_CLASS}
                        onChange={(event) =>
                          structure.renameRow(table.id, row.id, event.target.value)
                        }
                      />
                    ) : (
                      row.label
                    )}
                  </TableHead>
                )}
                {columns.map((column, columnIndex) => {
                  if (inlineRowLabels && columnIndex === 0) {
                    return (
                      <TableHead
                        key={`${row.id}-label`}
                        scope="row"
                        className="min-w-24 bg-slate-50/40 align-top text-xs font-medium text-slate-700"
                      >
                        {editable && table.rows.length > 0 ? (
                          <Input
                            aria-label={`Nhãn dòng ${rowIndex + 1} của ${tableLabel}`}
                            value={row.label ?? ''}
                            maxLength={100}
                            className={STRUCTURE_INPUT_CLASS}
                            onChange={(event) =>
                              structure.renameRow(table.id, row.id, event.target.value)
                            }
                          />
                        ) : (
                          row.label
                        )}
                      </TableHead>
                    )
                  }
                  const cell = Array.isArray(row.cells) ? (row.cells[columnIndex] ?? null) : null
                  const columnLabel = column.label || `Cột ${columnIndex + 1}`
                  const cellCoords = {
                    tableId: table.id,
                    rowId: row.id,
                    columnIndex,
                  }
                  const style = cellStyleAt(snapshot, cellCoords)
                  const fieldId = cellFieldId(cell)
                  const field = fieldId ? fieldById.get(fieldId) : null
                  const text = cellText(cell)
                  const isActive =
                    activeCell?.tableId === table.id &&
                    activeCell?.rowId === row.id &&
                    activeCell?.columnIndex === columnIndex
                  // Chế độ soạn bài: mỗi ô là **một** ô gõ được nội dung của
                  // chính bài tập (câu hỏi in trong ô hoặc chữ của sách) —
                  // không phải ô trả lời. Ô trả lời của bệnh nhân hiện ở chế
                  // độ làm bài, nên không có hai ô nhập chồng nhau.
                  if (cellEditable) {
                    return (
                      <TableCell
                        key={`${row.id}-${column.id || columnIndex}`}
                        className="p-0 align-top"
                        style={cellStyleToCss(style)}
                      >
                        <CellContentEditor
                          value={field ? (field.placeholder ?? '') : (text ?? '')}
                          ariaLabel={`Nội dung ô ${columnLabel} của ${tableLabel}`}
                          active={isActive}
                          onFocus={() => setActiveCell(cellCoords)}
                          onChange={(next) =>
                            structure.setCellContent(table.id, row.id, columnIndex, next)
                          }
                        />
                      </TableCell>
                    )
                  }
                  if (text) {
                    return (
                      <TableCell
                        key={`${row.id}-${column.id || columnIndex}`}
                        className="align-top text-xs leading-snug text-slate-600"
                        style={cellStyleToCss(style)}
                      >
                        {text}
                      </TableCell>
                    )
                  }
                  return (
                    <TableCell
                      key={`${row.id}-${column.id || columnIndex}`}
                      className="p-0 align-top"
                      style={cellStyleToCss(style)}
                    >
                      {field ? (
                        <CellInput
                          field={field}
                          id={`worksheet-field-${table.id}-${row.id}-${field.id}`}
                          value={answers?.[field.id] ?? ''}
                          onChange={onChange}
                          readOnly={inputsLocked}
                        />
                      ) : (
                        <span className="block min-h-10" />
                      )}
                    </TableCell>
                  )
                })}
                {editable && (
                  <TableCell className="w-12 p-1 align-top">
                    {table.rows.length > 0 && (
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`Xoá dòng ${rowIndex + 1} của ${tableLabel}`}
                        title="Xoá dòng"
                        disabled={table.rows.length <= 1}
                        onClick={() => structure.removeRow(table.id, row.id)}
                      >
                        <Trash2 size={14} />
                      </Button>
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
          {editable && (
            <TableFooter>
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columns.length + (labelledRows ? 1 : 0) + 1} className="p-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="w-full justify-start text-xs font-semibold text-brand-700 hover:bg-brand-50"
                    aria-label={`Thêm dòng vào ${tableLabel}`}
                    disabled={table.rows.length >= MAX_TABLE_ROWS}
                    onClick={() => structure.addRow(table.id)}
                  >
                    <Plus size={14} /> Thêm dòng
                  </Button>
                </TableCell>
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </section>
    )
  })

  // Field chưa được vẽ trong ô nào (VD ô nhập đứng ngoài bảng của sách như
  // "Hành vi", "Vấn đề cụ thể") render ở phần bổ sung; field trong bảng đã
  // có đúng một ô nhập nên không vẽ lại.
  const extraFields = fields.filter((field) => !rendered.has(field.id))
  return (
    <div className="min-w-0 space-y-6">
      {tableSections}
      {extraFields.length > 0 && (
        <section aria-label="Các mục bổ sung" className="space-y-4">
          <h4 className="text-sm font-semibold text-slate-900">Các mục ngoài bảng</h4>
          {extraFields.map((field) => renderField(field, `worksheet-field-${field.id}`))}
        </section>
      )}
    </div>
  )
}

/**
 * Ô gõ nội dung của bài tập — kiểu "bấm vào ô và gõ" của Excel.
 *
 * Dùng `textarea` tự giãn để câu hỏi dài của giáo trình xuống dòng được mà
 * không cắt chữ, và để nội dung nhiều dòng vẫn đọc đúng. Không viền, nền
 * trong suốt: ô trông như một ô của tờ giấy, không như một form field.
 *
 * `active` chỉ để cha biết ô nào đang chọn (thanh định dạng hiện cho ô đó);
 * không đổi giao diện của chính ô.
 */
function CellContentEditor({ value, ariaLabel, active, onFocus, onChange }) {
  return (
    <textarea
      aria-label={ariaLabel}
      value={value ?? ''}
      rows={1}
      maxLength={500}
      placeholder="Nhập nội dung…"
      onFocus={onFocus}
      onChange={(event) => onChange(event.target.value)}
      className={[
        'block w-full resize-y border-0 bg-transparent px-2 py-1.5 text-sm leading-snug shadow-none',
        'placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset',
        active ? 'ring-2 ring-inset ring-brand-600' : 'focus-visible:ring-brand-600',
      ].join(' ')}
      style={{ minHeight: '2.5rem' }}
    />
  )
}

/**
 * Mô tả ô đang chọn cho nhãn truy cập — "cột 2 của Bảng…" đọc được bằng tai,
 * không phải id kỹ thuật của dòng.
 */
function describeCell(cell, columns, rows) {
  const rowIndex = rows.findIndex((row) => row.id === cell.rowId)
  const columnLabel = columns[cell.columnIndex]?.label || `Cột ${cell.columnIndex + 1}`
  const rowLabel = rowIndex >= 0 ? `dòng ${rowIndex + 1}` : 'dòng trả lời'
  return `${columnLabel}, ${rowLabel}`
}

/** Ô nhập gọn bên trong một ô của bảng. */
function CellInput({ field, id, value, onChange, readOnly }) {
  if (readOnly) {
    return (
      <span
        className="block min-h-10 whitespace-pre-wrap break-words px-2 py-1.5 text-sm text-slate-700"
        aria-label={field.label}
      >
        {value === '' || value == null ? <span className="text-slate-400">—</span> : value}
      </span>
    )
  }
  if (field.type === 'select' || field.type === 'radio') {
    return (
      <Select value={value} onValueChange={(next) => onChange(field.id, next)}>
        <SelectTrigger
          id={id}
          aria-label={field.label}
          aria-required={field.required === true}
          className={`${CELL_CONTROL_CLASS} border-0 px-2`}
        >
          <SelectValue placeholder="— Chọn —" />
        </SelectTrigger>
        <SelectContent>
          {(field.options || []).map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )
  }
  if (field.type === 'textarea') {
    return (
      <Textarea
        id={id}
        aria-label={field.label}
        aria-required={field.required === true}
        value={value}
        maxLength={20000}
        placeholder={field.placeholder}
        onChange={(event) => onChange(field.id, event.target.value)}
        className={CELL_TEXTAREA_CLASS}
      />
    )
  }
  return (
    <Input
      id={id}
      type={field.type === 'number' ? 'number' : 'text'}
      aria-label={field.label}
      aria-required={field.required === true}
      value={value}
      min={field.min}
      max={field.max}
      maxLength={field.type === 'number' ? undefined : 20000}
      placeholder={field.placeholder}
      onChange={(event) => onChange(field.id, event.target.value)}
      className={CELL_CONTROL_CLASS}
    />
  )
}

/** Ô nhập độc lập (ngoài bảng) — có nhãn phía trên như form thường. */
function Field({ id, field, value, onChange, readOnly }) {
  const hint =
    field.min != null || field.max != null
      ? `Khoảng ${field.min ?? '−∞'} – ${field.max ?? '∞'}`
      : null
  const displayValue = value === '' || value == null ? '— Không có nội dung —' : value

  return (
    <div className="min-w-40 space-y-1.5">
      <Label htmlFor={id} className="block whitespace-normal text-sm font-medium">
        {field.label}
        {field.required && (
          <span className="ml-1 text-rose-600" aria-hidden="true">
            *
          </span>
        )}
      </Label>
      {readOnly ? (
        <p
          id={id}
          className="min-h-10 whitespace-pre-wrap break-words rounded border border-slate-200 bg-slate-50 p-2 text-sm text-slate-700"
        >
          {displayValue}
        </p>
      ) : field.type === 'textarea' ? (
        <Textarea
          id={id}
          value={value}
          required={field.required === true}
          aria-required={field.required === true}
          maxLength={20000}
          placeholder={field.placeholder}
          onChange={(event) => onChange(field.id, event.target.value)}
          className="min-h-24"
        />
      ) : field.type === 'select' || field.type === 'radio' ? (
        <Select value={value} onValueChange={(next) => onChange(field.id, next)}>
          <SelectTrigger id={id} aria-label={field.label} aria-required={field.required === true}>
            <SelectValue placeholder="— Chọn —" />
          </SelectTrigger>
          <SelectContent>
            {(field.options || []).map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <Input
          id={id}
          type={field.type === 'number' ? 'number' : 'text'}
          value={value}
          required={field.required === true}
          aria-required={field.required === true}
          min={field.min}
          max={field.max}
          maxLength={field.type === 'number' ? undefined : 20000}
          placeholder={field.placeholder}
          onChange={(event) => onChange(field.id, event.target.value)}
        />
      )}
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  )
}
