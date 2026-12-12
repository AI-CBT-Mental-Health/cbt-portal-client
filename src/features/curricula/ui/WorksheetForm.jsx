import { useMemo } from 'react'

import { withoutBookPages } from '../domain/bookDisplay'
import { normalizeWorksheetTables } from '../domain/worksheetCell'

import { WorksheetTable } from './WorksheetTable'

import {
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@/components/ui'

/**
 * @file Bảng worksheet của giáo trình — dạng lưới điền được.
 *
 * `cells[i]` của mỗi dòng là một trong ba dạng:
 *  - id field (chuỗi) → ô nhập,
 *  - `{ text }` → chữ in sẵn của sách, không nhập,
 *  - `null` → ô trống.
 *
 * Component chỉ **hiển thị** cấu trúc nhận từ `snapshot.layout`; phần tương
 * tác của lưới (chọn nhiều ô, kéo giãn cột/dòng, kéo ô đè sang ô khác) nằm ở
 * `WorksheetTable`. Khi truyền `structure`, mỗi bảng tự mở công cụ sửa cấu
 * trúc **ngay trên bảng** (kiểu bảng tính): nhãn cột sửa tại chỗ, nút xoá cột
 * trong ô tiêu đề, nút xoá dòng ở cuối dòng, "Thêm cột"/"Thêm dòng" nằm trong
 * chính hàng tiêu đề / chân bảng.
 *
 * @typedef {object} WorksheetStructureHandlers
 * @property {(tableId: string) => void} addRow
 * @property {(tableId: string) => void} addColumn
 * @property {(tableId: string, rowId: string) => void} removeRow
 * @property {(tableId: string, columnId: string) => void} removeColumn
 * @property {(tableId: string, columnId: string, label: string) => void} renameColumn
 * @property {(tableId: string, rowId: string, label: string) => void} renameRow
 * @property {(tableId: string, rowId: string, columnIndex: number, text: string) => void} setCellContent
 * @property {(tableId: string, rowId: string, columnIndex: number, patch: object) => void} setCellStyle
 * @property {(tableId: string, cells: object[], patch: object) => void} setCellsStyle
 * @property {(tableId: string, cells: object[]) => void} clearCellsContent
 * @property {(tableId: string, cells: object[]) => void} clearCellsStyle
 * @property {(tableId: string, columnId: string, width: number) => void} setColumnWidth
 * @property {(tableId: string, rowId: string, height: number) => void} setRowHeight
 * @property {Set<string>} [tableIds] — chỉ những bảng này mới sửa cấu trúc được;
 *   bỏ trống thì mọi bảng đều sửa được.
 *
 * @param {boolean} [props.inputsReadOnly] — ô trả lời hiển thị tĩnh nhưng
 *   **cấu trúc bảng vẫn sửa được**; dùng cho bản xem trước lúc soạn bài, nơi
 *   không có state để lưu câu trả lời.
 */

/**
 * Field hiển thị: nhãn, gợi ý in trong ô và lựa chọn đều không mang dấu trang
 * sách.
 *
 * Snapshot lưu trong DB có thể còn `(tr.158)` trong `label`/`placeholder`/
 * `options`; chuẩn hoá ở biên này để mọi chỗ render (form, xem lại bài, chấm
 * bài) đều sạch, kể cả dữ liệu cũ.
 */
function withCleanText(field) {
  if (!field || typeof field !== 'object') return field
  const label = typeof field.label === 'string' ? withoutBookPages(field.label) : field.label
  const placeholder =
    typeof field.placeholder === 'string' ? withoutBookPages(field.placeholder) : field.placeholder
  const options = Array.isArray(field.options)
    ? field.options.map((option) =>
        typeof option === 'string' ? withoutBookPages(option) : option,
      )
    : field.options
  const optionsChanged =
    Array.isArray(options) && options.some((option, index) => option !== (field.options || [])[index])
  const unchanged =
    label === field.label && placeholder === field.placeholder && !optionsChanged
  return unchanged ? field : { ...field, label, placeholder, options }
}

export function WorksheetForm({
  snapshot,
  answers,
  onChange,
  readOnly = false,
  structure = null,
  inputsReadOnly = false,
}) {
  const fields = useMemo(
    () => (snapshot?.fields ?? []).map((field) => withCleanText(field)),
    [snapshot?.fields],
  )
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
        (Array.isArray(row.cells) ? row.cells : [])
          .map((cell) => (typeof cell === 'string' ? cell : null))
          .filter(Boolean),
      )
    }),
  )

  const tableSections = tables.map((table) => {
    const tableLabel = table.title || `Bảng ${table.id}`
    // Từng bảng tự quyết định có mở công cụ sửa cấu trúc hay không (bảng chữ
    // in sẵn của sách không có ô nhập → không cho thêm/xoá dòng–cột).
    const editable = structureEnabled && (!structure.tableIds || structure.tableIds.has(table.id))
    // Nội dung và định dạng của ô thì sửa được ở **mọi** bảng: bảng in sẵn của
    // sách vẫn có chữ tham vấn viên muốn đổi (nhãn, câu hỏi), chỉ là không thêm
    // hay xoá dòng–cột để khỏi phá hình in.
    const cellEditable = structureEnabled

    return (
      <WorksheetTable
        key={table.id}
        table={table}
        snapshot={snapshot}
        fieldById={fieldById}
        answers={answers}
        onChange={onChange}
        inputsLocked={inputsLocked}
        editable={editable}
        cellEditable={cellEditable}
        structure={structureEnabled ? structure : null}
        tableLabel={tableLabel}
      />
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
