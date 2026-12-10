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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

/**
 * Chuẩn hoá layout về danh sách bảng.
 *
 * Backend lưu layout chuẩn `{ type: 'table', tables: [...] }` (xem
 * `worksheetLayout.ts`). Dữ liệu cũ chỉ có `columns`/`rows` phẳng được đọc như
 * một bảng duy nhất, giữ nguyên hành vi cũ; `cells` không có nghĩa là tài liệu
 * cũ không nói ô nào chứa field nào.
 */
function normalizeTables(layout) {
  if (!layout || layout.type !== 'table') return []
  if (Array.isArray(layout.tables) && layout.tables.length) return layout.tables
  if (!Array.isArray(layout.columns) || !layout.columns.length) return []
  return [
    {
      id: 'table-1',
      title: '',
      columns: layout.columns,
      rows: (layout.rows || []).map((row, index) => ({
        id: row.id || `row-${index + 1}`,
        label: row.label || '',
        cells: null,
      })),
    },
  ]
}

export function WorksheetForm({ snapshot, answers, onChange, readOnly = false }) {
  if (!snapshot?.fields?.length) return null

  const fields = snapshot.fields
  const fieldById = new Map(fields.map((field) => [field.id, field]))
  const tables = normalizeTables(snapshot.layout)
  const renderField = (field, id = `worksheet-field-${field.id}`) => (
    <Field
      key={id}
      id={id}
      field={field}
      value={answers?.[field.id] ?? ''}
      onChange={(value) => onChange(field.id, value)}
      readOnly={readOnly}
    />
  )

  if (!tables.length) return <div className="space-y-5">{fields.map((field) => renderField(field))}</div>

  const rendered = new Set()
  const tableSections = tables.map((table) => {
    const columns = Array.isArray(table.columns) ? table.columns : []
    const rows = Array.isArray(table.rows) && table.rows.length ? table.rows : []
    // Bảng không có dòng: vẫn phải có ô nhập cho từng cột, nếu không field
    // biến mất khỏi form (backend cho phép `rows: []`).
    const displayRows = rows.length
      ? rows
      : [{ id: 'response', label: '', cells: columns.map((column) => column.id) }]
    const labelledRows = rows.some((row) => Boolean(row.label))
    return (
      <section
        key={table.id}
        aria-label={table.title || `Bảng ${table.id}`}
        className="min-w-0 space-y-2"
      >
        {table.title && <h4 className="font-semibold text-slate-900">{table.title}</h4>}
        <Table containerClassName="rounded-md border border-slate-200">
          <TableHeader>
            <TableRow>
              {labelledRows && (
                <TableHead scope="col" className="w-40">
                  Bước
                </TableHead>
              )}
              {columns.map((column) => (
                <TableHead key={column.id} scope="col">
                  {column.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayRows.map((row, rowIndex) => {
              const cells = Array.isArray(row.cells) ? row.cells : null
              return (
                <TableRow key={row.id}>
                  {labelledRows && (
                    <TableHead scope="row" className="w-40 align-top font-medium">
                      {row.label}
                    </TableHead>
                  )}
                  {columns.map((column, columnIndex) => {
                    // Dữ liệu cũ không có `cells`: chỉ vẽ field ở dòng đầu để
                    // mỗi field vẫn có đúng một ô nhập, các dòng sau là nhãn bước.
                    const candidate = cells
                      ? cells[columnIndex]
                      : rowIndex === 0
                        ? column.id
                        : null
                    const fieldId =
                      candidate && !rendered.has(candidate) ? candidate : null
                    const field = fieldId ? fieldById.get(fieldId) : null
                    if (field) rendered.add(field.id)
                    return (
                      <TableCell key={`${row.id}-${column.id}`} className="min-w-48 align-top">
                        {field ? (
                          renderField(field, `worksheet-field-${table.id}-${row.id}-${field.id}`)
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </TableCell>
                    )
                  })}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </section>
    )
  })

  // Field thuộc một cột của bảng do bảng sở hữu (kể cả khi ô cụ thể là null) —
  // không vẽ lại ở phần bổ sung, nếu không cùng một field có 2 ô nhập.
  const tableColumnIds = new Set(
    tables.flatMap((table) => (table.columns || []).map((column) => column.id)),
  )
  const extraFields = fields.filter(
    (field) => !rendered.has(field.id) && !tableColumnIds.has(field.id),
  )
  return (
    <div className="min-w-0 space-y-5">
      {tableSections}
      {extraFields.length > 0 && (
        <section aria-label="Các mục bổ sung" className="space-y-4">
          {extraFields.map((field) => renderField(field))}
        </section>
      )}
    </div>
  )
}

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
          onChange={(event) => onChange(event.target.value)}
          className="min-h-24"
        />
      ) : field.type === 'select' || field.type === 'radio' ? (
        <Select value={value} onValueChange={onChange} required={field.required === true}>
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
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  )
}
